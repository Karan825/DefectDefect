from __future__ import annotations
from typing import Optional, Sequence

from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from app.repositories.prediction_repo import PredictionRepository
from app.repositories.model_repo import ModelRepository
from app.core.storage import LocalStorageBackend
from app.ml.inference.engine import get_inference_engine
from app.db.models import PredictionRecord
import uuid
from pathlib import Path
from loguru import logger


class PredictionService:
    def __init__(self, db: AsyncSession, storage: LocalStorageBackend) -> None:
        self.pred_repo = PredictionRepository(db)
        self.model_repo = ModelRepository(db)
        self.storage = storage

    async def predict(
        self,
        image_bytes: bytes,
        filename: str,
        operator_name: Optional[str] = None,
    ) -> dict:
        engine = get_inference_engine()
        if not engine.is_loaded:
            # Try to auto-load the active model
            active = await self.model_repo.get_active_model()
            if not active or not active.checkpoint_path:
                raise HTTPException(
                    status_code=400,
                    detail="No active model. Please activate a model in Model Management.",
                )
            ckpt = active.checkpoint_path
            if not Path(ckpt).exists():
                ckpt = self.storage.get_absolute_path(active.checkpoint_path)
            engine.load(ckpt)

        # Run inference
        result = engine.predict(image_bytes)

        # Persist image
        active = await self.model_repo.get_active_model()
        storage_path = self.storage.save_image(
            data=image_bytes,
            dataset_id=0,  # predictions go to a shared folder
            class_name="predictions",
            filename=filename,
        )

        # Save prediction record
        record = await self.pred_repo.create(
            model_id=active.id,
            operator_name=operator_name,
            image_path=storage_path,
            original_filename=filename,
            predicted_class=result["predicted_class"],
            confidence=result["confidence"],
            all_probabilities=result["all_probabilities"],
            inference_time_ms=result["inference_time_ms"],
        )

        return {
            **result,
            "record_id": record.id,
            "image_url": self.storage.get_image_url(storage_path),
        }

    async def list_history(
        self,
        search: Optional[str] = None,
        operator: Optional[str] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> Sequence[PredictionRecord]:
        return await self.pred_repo.list_all(
            search=search, operator=operator, limit=limit, offset=offset
        )

    async def get_stats(self) -> dict:
        count = await self.pred_repo.count()
        return {"total_predictions": count}
