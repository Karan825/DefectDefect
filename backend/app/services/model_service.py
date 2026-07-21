from __future__ import annotations
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional, Sequence

from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from app.repositories.model_repo import ModelRepository
from app.repositories.dataset_repo import DatasetRepository
from app.core.storage import LocalStorageBackend
from app.db.models import TrainingJob, TrainedModel, TrainingStatus
from app.schemas.training import TrainingConfig, TrainingProgress
from app.workers.runner import submit_training_job, progress_store
from loguru import logger


class TrainingService:
    def __init__(self, db: AsyncSession, storage: LocalStorageBackend) -> None:
        self.model_repo = ModelRepository(db)
        self.dataset_repo = DatasetRepository(db)
        self.storage = storage
        self.db = db

    async def start_training(self, config: TrainingConfig) -> TrainingJob:
        # Validate dataset
        dataset = await self.dataset_repo.get_by_id(config.dataset_id, load_classes=True)
        if not dataset:
            raise HTTPException(status_code=404, detail="Dataset not found")
        if not dataset.classes:
            raise HTTPException(status_code=400, detail="Dataset has no classes")
        if dataset.total_images == 0:
            raise HTTPException(status_code=400, detail="Dataset has no images")

        # Build class→paths mapping
        class_to_paths: dict[str, list[str]] = {}
        for cls in dataset.classes:
            paths = [
                self.storage.get_absolute_path(img.storage_path)
                for img in cls.images
            ]
            if paths:
                class_to_paths[cls.name] = paths

        # Create DB record
        job = await self.model_repo.create_job(
            dataset_id=config.dataset_id,
            model_name=config.model_name,
            backbone=config.backbone.value,
            optimizer=config.optimizer.value,
            epochs=config.epochs,
            batch_size=config.batch_size,
            learning_rate=config.learning_rate,
            image_size=config.image_size,
            val_split=config.val_split,
            early_stopping_patience=config.early_stopping_patience,
            unfreeze_backbone=config.unfreeze_backbone,
            status=TrainingStatus.RUNNING,
            started_at=datetime.now(timezone.utc),
        )
        await self.db.commit()

        # Build config dict for runner
        config_dict = {
            "backbone": config.backbone.value,
            "optimizer": config.optimizer.value,
            "epochs": config.epochs,
            "batch_size": config.batch_size,
            "learning_rate": config.learning_rate,
            "image_size": config.image_size,
            "val_split": config.val_split,
            "early_stopping_patience": config.early_stopping_patience,
            "unfreeze_backbone": config.unfreeze_backbone,
            "checkpoint_dir": str(Path(self.storage.root) / "models"),
        }

        submit_training_job(job.id, config_dict, class_to_paths)
        logger.info(f"Submitted training job {job.id} for dataset {config.dataset_id}")
        return job

    async def get_status(self, job_id: int) -> TrainingProgress:
        job = await self.model_repo.get_job(job_id)
        if not job:
            raise HTTPException(status_code=404, detail="Training job not found")

        prog = progress_store.get(job_id) or {}

        return TrainingProgress(
            job_id=job_id,
            status=prog.get("status", job.status),
            current_epoch=prog.get("current_epoch", 0),
            total_epochs=prog.get("total_epochs", job.epochs),
            train_loss=prog.get("train_loss"),
            val_loss=prog.get("val_loss"),
            val_accuracy=prog.get("val_accuracy"),
            progress_pct=prog.get("progress_pct", 0.0),
            message=prog.get("message", ""),
            history=job.training_history,
        )

    async def list_jobs(self) -> Sequence[TrainingJob]:
        return await self.model_repo.list_jobs()


class ModelService:
    def __init__(self, db: AsyncSession, storage: LocalStorageBackend) -> None:
        self.repo = ModelRepository(db)
        self.storage = storage

    async def list_models(self) -> Sequence[TrainedModel]:
        return await self.repo.list_models()

    async def get_model(self, model_id: int) -> TrainedModel:
        model = await self.repo.get_model(model_id)
        if not model:
            raise HTTPException(status_code=404, detail="Model not found")
        return model

    async def activate_model(self, model_id: int) -> TrainedModel:
        model = await self.get_model(model_id)
        activated = await self.repo.activate_model(model_id)
        # Reload inference engine
        from app.ml.inference.engine import get_inference_engine
        engine = get_inference_engine()
        if model.checkpoint_path:
            abs_path = self.storage.get_absolute_path(model.checkpoint_path)
            if Path(abs_path).exists():
                engine.load(abs_path)
            else:
                # checkpoint_path may already be absolute
                if Path(model.checkpoint_path).exists():
                    engine.load(model.checkpoint_path)
        return activated

    async def rename_model(self, model_id: int, name: str) -> TrainedModel:
        model = await self.get_model(model_id)
        return await self.repo.rename_model(model, name)

    async def delete_model(self, model_id: int) -> None:
        model = await self.get_model(model_id)
        if model.is_active:
            from app.ml.inference.engine import get_inference_engine
            engine = get_inference_engine()
            engine._model = None
        checkpoint_path = await self.repo.delete_model(model_id)
        if checkpoint_path:
            self.storage.delete_model(checkpoint_path)

    async def get_checkpoint_path(self, model_id: int) -> str:
        model = await self.get_model(model_id)
        if not model.checkpoint_path:
            raise HTTPException(status_code=404, detail="No checkpoint found")
        abs_path = self.storage.get_absolute_path(model.checkpoint_path)
        if not Path(abs_path).exists():
            abs_path = model.checkpoint_path
        if not Path(abs_path).exists():
            raise HTTPException(status_code=404, detail="Checkpoint file not found on disk")
        return abs_path
