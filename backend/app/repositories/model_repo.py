from __future__ import annotations
from typing import Optional, Sequence
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import TrainedModel, TrainingJob


class ModelRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def create_job(self, **kwargs) -> TrainingJob:
        job = TrainingJob(**kwargs)
        self.db.add(job)
        await self.db.flush()
        await self.db.refresh(job)
        return job

    async def get_job(self, job_id: int) -> Optional[TrainingJob]:
        result = await self.db.execute(
            select(TrainingJob).where(TrainingJob.id == job_id)
        )
        return result.scalar_one_or_none()

    async def update_job(self, job: TrainingJob, **kwargs) -> TrainingJob:
        for k, v in kwargs.items():
            setattr(job, k, v)
        await self.db.flush()
        return job

    async def list_jobs(self) -> Sequence[TrainingJob]:
        result = await self.db.execute(
            select(TrainingJob).order_by(TrainingJob.created_at.desc())
        )
        return result.scalars().all()

    async def create_model(self, **kwargs) -> TrainedModel:
        model = TrainedModel(**kwargs)
        self.db.add(model)
        await self.db.flush()
        await self.db.refresh(model)
        return model

    async def get_model(self, model_id: int) -> Optional[TrainedModel]:
        result = await self.db.execute(
            select(TrainedModel).where(TrainedModel.id == model_id)
        )
        return result.scalar_one_or_none()

    async def list_models(self) -> Sequence[TrainedModel]:
        result = await self.db.execute(
            select(TrainedModel).order_by(TrainedModel.created_at.desc())
        )
        return result.scalars().all()

    async def get_active_model(self) -> Optional[TrainedModel]:
        result = await self.db.execute(
            select(TrainedModel).where(TrainedModel.is_active == True)
        )
        return result.scalar_one_or_none()

    async def activate_model(self, model_id: int) -> TrainedModel:
        """Deactivate all models, then activate the given one."""
        await self.db.execute(
            update(TrainedModel).values(is_active=False)
        )
        result = await self.db.execute(
            select(TrainedModel).where(TrainedModel.id == model_id)
        )
        model = result.scalar_one()
        model.is_active = True
        await self.db.flush()
        return model

    async def rename_model(self, model: TrainedModel, name: str) -> TrainedModel:
        model.name = name
        await self.db.flush()
        return model

    async def delete_model(self, model_id: int) -> Optional[str]:
        model = await self.get_model(model_id)
        if model:
            path = model.checkpoint_path
            await self.db.delete(model)
            await self.db.flush()
            return path
        return None
