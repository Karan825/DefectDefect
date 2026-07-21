"""
ModelTrainer — full training loop with:
  - Mixed-precision (AMP)
  - Early stopping
  - Best-checkpoint saving
  - Live progress callbacks (for WebSocket / SSE streaming)
  - Confusion matrix + sklearn metrics at end
"""
from __future__ import annotations

import os
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable, Optional

import torch
import torch.nn as nn
from torch.cuda.amp import GradScaler, autocast
from torch.optim import AdamW, Adam, SGD
from torch.optim.lr_scheduler import CosineAnnealingLR
from torch.utils.data import DataLoader, random_split
from sklearn.metrics import (
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    accuracy_score,
)
import numpy as np
from loguru import logger

from app.ml.models.classifier import DefectClassifier
from app.ml.datasets.defect_dataset import DefectDataset
from app.ml.training.transforms import get_train_transforms, get_val_transforms


@dataclass
class TrainingConfig:
    backbone: str = "efficientnet_b0"
    optimizer: str = "adamw"
    epochs: int = 20
    batch_size: int = 32
    learning_rate: float = 1e-3
    image_size: int = 224
    val_split: float = 0.2
    early_stopping_patience: int = 5
    unfreeze_backbone: bool = False
    num_workers: int = 0  # 0 = main thread (Windows-safe)
    checkpoint_dir: str = "./storage/models"


@dataclass
class EpochMetrics:
    epoch: int
    train_loss: float
    val_loss: float
    val_accuracy: float


@dataclass
class TrainingResult:
    best_accuracy: float
    precision: float
    recall: float
    f1: float
    confusion_matrix: list[list[int]]
    history: dict
    checkpoint_path: str
    class_names: list[str]


ProgressCallback = Callable[[int, int, float, float, float, str], None]


class ModelTrainer:
    """
    Encapsulates the full training loop.
    Call .train() from a background thread / Celery task.
    """

    def __init__(
        self,
        config: TrainingConfig,
        class_to_paths: dict[str, list[str]],
        model_id: int,
        progress_callback: Optional[ProgressCallback] = None,
    ) -> None:
        self.config = config
        self.class_to_paths = class_to_paths
        self.model_id = model_id
        self.progress_callback = progress_callback
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        logger.info(f"Trainer using device: {self.device}")

    def _build_datasets(self) -> tuple[DefectDataset, DefectDataset]:
        train_tf = get_train_transforms(self.config.image_size)
        val_tf = get_val_transforms(self.config.image_size)

        full_dataset = DefectDataset.from_directory_map(
            class_to_paths=self.class_to_paths,
            transform=None,  # transforms applied per-split below
        )

        n_val = max(1, int(len(full_dataset) * self.config.val_split))
        n_train = len(full_dataset) - n_val

        generator = torch.Generator().manual_seed(42)
        train_subset, val_subset = random_split(
            full_dataset, [n_train, n_val], generator=generator
        )

        # Wrap in new datasets to apply different transforms
        train_ds = DefectDataset(
            samples=[full_dataset.samples[i] for i in train_subset.indices],
            class_names=full_dataset.class_names,
            transform=train_tf,
        )
        val_ds = DefectDataset(
            samples=[full_dataset.samples[i] for i in val_subset.indices],
            class_names=full_dataset.class_names,
            transform=val_tf,
        )
        return train_ds, val_ds

    def _build_optimizer(self, model: DefectClassifier):
        opt = self.config.optimizer.lower()
        params = filter(lambda p: p.requires_grad, model.parameters())
        if opt == "adamw":
            return AdamW(params, lr=self.config.learning_rate, weight_decay=1e-4)
        elif opt == "adam":
            return Adam(params, lr=self.config.learning_rate)
        elif opt == "sgd":
            return SGD(params, lr=self.config.learning_rate, momentum=0.9, weight_decay=1e-4)
        raise ValueError(f"Unknown optimizer: {opt}")

    def _report(self, epoch: int, total: int, tl: float, vl: float, va: float, msg: str):
        if self.progress_callback:
            try:
                self.progress_callback(epoch, total, tl, vl, va, msg)
            except Exception:
                pass

    def train(self) -> TrainingResult:
        cfg = self.config
        logger.info(f"Building datasets for model_id={self.model_id} …")
        train_ds, val_ds = self._build_datasets()
        class_names = train_ds.class_names
        num_classes = len(class_names)

        logger.info(f"Train: {len(train_ds)} | Val: {len(val_ds)} | Classes: {class_names}")

        train_loader = DataLoader(
            train_ds,
            batch_size=cfg.batch_size,
            shuffle=True,
            num_workers=cfg.num_workers,
            pin_memory=self.device.type == "cuda",
        )
        val_loader = DataLoader(
            val_ds,
            batch_size=cfg.batch_size,
            shuffle=False,
            num_workers=cfg.num_workers,
        )

        # Build model
        model = DefectClassifier.from_backbone(
            backbone_name=cfg.backbone,
            num_classes=num_classes,
            pretrained=True,
        )
        model.freeze_backbone()  # Start with frozen backbone
        model.to(self.device)

        optimizer = self._build_optimizer(model)
        scheduler = CosineAnnealingLR(optimizer, T_max=cfg.epochs, eta_min=1e-6)
        criterion = nn.CrossEntropyLoss()
        scaler = GradScaler(enabled=self.device.type == "cuda")

        best_val_acc = 0.0
        best_epoch = 0
        patience_counter = 0

        ckpt_dir = Path(cfg.checkpoint_dir) / str(self.model_id)
        ckpt_dir.mkdir(parents=True, exist_ok=True)
        best_ckpt_path = str(ckpt_dir / "best_model.pt")

        history = {"epochs": [], "train_loss": [], "val_loss": [], "val_acc": []}

        for epoch in range(1, cfg.epochs + 1):
            # ── Unfreeze backbone at epoch midpoint if requested ─────────────
            if cfg.unfreeze_backbone and epoch == cfg.epochs // 2 + 1:
                model.unfreeze_backbone()
                optimizer = self._build_optimizer(model)
                scheduler = CosineAnnealingLR(
                    optimizer, T_max=cfg.epochs - epoch, eta_min=1e-7
                )
                logger.info(f"Backbone unfrozen at epoch {epoch}")

            # ── Training pass ────────────────────────────────────────────────
            model.train()
            running_loss = 0.0
            for batch_images, batch_labels in train_loader:
                batch_images = batch_images.to(self.device)
                batch_labels = batch_labels.to(self.device)
                optimizer.zero_grad(set_to_none=True)
                with autocast(enabled=self.device.type == "cuda"):
                    outputs = model(batch_images)
                    loss = criterion(outputs, batch_labels)
                scaler.scale(loss).backward()
                scaler.step(optimizer)
                scaler.update()
                running_loss += loss.item()

            train_loss = running_loss / max(len(train_loader), 1)

            # ── Validation pass ──────────────────────────────────────────────
            model.eval()
            val_loss_total = 0.0
            all_preds: list[int] = []
            all_labels: list[int] = []

            with torch.no_grad():
                for batch_images, batch_labels in val_loader:
                    batch_images = batch_images.to(self.device)
                    batch_labels = batch_labels.to(self.device)
                    with autocast(enabled=self.device.type == "cuda"):
                        outputs = model(batch_images)
                        loss = criterion(outputs, batch_labels)
                    val_loss_total += loss.item()
                    preds = torch.argmax(outputs, dim=1).cpu().tolist()
                    all_preds.extend(preds)
                    all_labels.extend(batch_labels.cpu().tolist())

            val_loss = val_loss_total / max(len(val_loader), 1)
            val_acc = accuracy_score(all_labels, all_preds)

            scheduler.step()

            history["epochs"].append(epoch)
            history["train_loss"].append(round(train_loss, 4))
            history["val_loss"].append(round(val_loss, 4))
            history["val_acc"].append(round(val_acc, 4))

            logger.info(
                f"Epoch {epoch}/{cfg.epochs} | "
                f"Train Loss: {train_loss:.4f} | "
                f"Val Loss: {val_loss:.4f} | "
                f"Val Acc: {val_acc:.4f}"
            )

            self._report(epoch, cfg.epochs, train_loss, val_loss, val_acc, "training")

            # ── Checkpoint on improvement ────────────────────────────────────
            if val_acc > best_val_acc:
                best_val_acc = val_acc
                best_epoch = epoch
                patience_counter = 0
                torch.save(
                    {
                        "epoch": epoch,
                        "backbone_name": cfg.backbone,
                        "num_classes": num_classes,
                        "class_names": class_names,
                        "model_state_dict": model.state_dict(),
                        "optimizer_state_dict": optimizer.state_dict(),
                        "best_accuracy": best_val_acc,
                        "history": history,
                    },
                    best_ckpt_path,
                )
            else:
                patience_counter += 1
                if patience_counter >= cfg.early_stopping_patience:
                    logger.info(f"Early stopping at epoch {epoch} (patience={cfg.early_stopping_patience})")
                    self._report(epoch, cfg.epochs, train_loss, val_loss, val_acc, "early_stopped")
                    break

        # ── Final evaluation metrics ─────────────────────────────────────────
        logger.info(f"Training complete. Best val acc: {best_val_acc:.4f} at epoch {best_epoch}")
        self._report(cfg.epochs, cfg.epochs, 0, 0, best_val_acc, "completed")

        # Reload best model for final eval
        if os.path.exists(best_ckpt_path):
            ckpt = torch.load(best_ckpt_path, map_location=self.device)
            model.load_state_dict(ckpt["model_state_dict"])

        model.eval()
        final_preds: list[int] = []
        final_labels: list[int] = []
        with torch.no_grad():
            for batch_images, batch_labels in val_loader:
                batch_images = batch_images.to(self.device)
                outputs = model(batch_images)
                preds = torch.argmax(outputs, dim=1).cpu().tolist()
                final_preds.extend(preds)
                final_labels.extend(batch_labels.tolist())

        avg = "weighted"
        precision = float(precision_score(final_labels, final_preds, average=avg, zero_division=0))
        recall = float(recall_score(final_labels, final_preds, average=avg, zero_division=0))
        f1 = float(f1_score(final_labels, final_preds, average=avg, zero_division=0))
        cm = confusion_matrix(final_labels, final_preds, labels=list(range(num_classes)))

        return TrainingResult(
            best_accuracy=best_val_acc,
            precision=precision,
            recall=recall,
            f1=f1,
            confusion_matrix=cm.tolist(),
            history=history,
            checkpoint_path=best_ckpt_path,
            class_names=class_names,
        )
