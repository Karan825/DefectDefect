"""
InferenceEngine — loads a checkpoint once and serves predictions.
Thread-safe, designed to be kept alive in an app singleton.
"""
from __future__ import annotations

import time
from pathlib import Path
from typing import Optional

import torch
import torch.nn.functional as F
from PIL import Image

from app.ml.models.classifier import DefectClassifier
from app.ml.training.transforms import get_val_transforms
from loguru import logger


class InferenceEngine:
    """
    Wraps a DefectClassifier for fast, repeated inference.

    Usage:
        engine = InferenceEngine()
        engine.load(checkpoint_path)
        result = engine.predict(image_bytes)
    """

    def __init__(self) -> None:
        self._model: Optional[DefectClassifier] = None
        self._class_names: list[str] = []
        self._transform = None
        self._device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self._loaded_path: Optional[str] = None

    @property
    def is_loaded(self) -> bool:
        return self._model is not None

    @property
    def class_names(self) -> list[str]:
        return self._class_names

    def load(self, checkpoint_path: str) -> None:
        """Load or reload a model checkpoint."""
        if not Path(checkpoint_path).exists():
            raise FileNotFoundError(f"Checkpoint not found: {checkpoint_path}")

        logger.info(f"Loading model from {checkpoint_path}")
        self._model, metadata = DefectClassifier.load_checkpoint(
            checkpoint_path, device=str(self._device)
        )
        self._model.to(self._device)
        self._model.eval()
        self._class_names = metadata["class_names"]
        self._loaded_path = checkpoint_path

        ckpt = torch.load(checkpoint_path, map_location=self._device)
        image_size = ckpt.get("image_size", 224)
        self._transform = get_val_transforms(image_size)

        logger.info(
            f"Model loaded: {metadata['backbone_name']} | "
            f"{metadata['num_classes']} classes | "
            f"Device: {self._device}"
        )

    def predict(self, image_bytes: bytes) -> dict:
        """
        Run inference on raw image bytes.

        Returns:
            {
                "predicted_class": str,
                "confidence": float,      # 0-1
                "all_probabilities": {class_name: prob, ...},
                "inference_time_ms": float,
            }
        """
        if not self.is_loaded:
            raise RuntimeError("No model loaded. Activate a model first.")

        import io
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")

        tensor = self._transform(image).unsqueeze(0).to(self._device)  # (1, C, H, W)

        start = time.perf_counter()
        with torch.no_grad():
            logits = self._model(tensor)
            probs = F.softmax(logits, dim=1).squeeze(0).cpu().tolist()
        elapsed_ms = (time.perf_counter() - start) * 1000

        pred_idx = int(torch.argmax(torch.tensor(probs)))
        confidence = probs[pred_idx]
        all_probs = {
            cls: round(float(p), 6)
            for cls, p in zip(self._class_names, probs)
        }

        return {
            "predicted_class": self._class_names[pred_idx],
            "confidence": round(confidence, 6),
            "all_probabilities": all_probs,
            "inference_time_ms": round(elapsed_ms, 2),
        }


# ── Singleton instance managed by the FastAPI lifespan ──────────────────────
_engine_instance: Optional[InferenceEngine] = None


def get_inference_engine() -> InferenceEngine:
    """FastAPI dependency: returns the shared InferenceEngine instance."""
    global _engine_instance
    if _engine_instance is None:
        _engine_instance = InferenceEngine()
    return _engine_instance
