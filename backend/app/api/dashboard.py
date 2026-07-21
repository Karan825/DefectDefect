"""
Dashboard stats endpoint — aggregates counts for the frontend dashboard.
"""
from __future__ import annotations
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.db.models import Dataset, TrainedModel, PredictionRecord, TrainingJob, TrainingStatus

router = APIRouter(tags=["Dashboard"])


@router.get("/dashboard/stats")
async def get_dashboard_stats(db: AsyncSession = Depends(get_db)):
    datasets_count = (await db.execute(select(func.count()).select_from(Dataset))).scalar_one()
    models_count = (await db.execute(select(func.count()).select_from(TrainedModel))).scalar_one()
    predictions_count = (await db.execute(select(func.count()).select_from(PredictionRecord))).scalar_one()

    # Latest active model accuracy
    active = (await db.execute(
        select(TrainedModel).where(TrainedModel.is_active == True)
    )).scalar_one_or_none()
    latest_accuracy = active.best_accuracy if active else None

    # Running jobs
    running_jobs = (await db.execute(
        select(func.count()).select_from(TrainingJob).where(
            TrainingJob.status == TrainingStatus.RUNNING
        )
    )).scalar_one()

    # Recent jobs
    recent_jobs_result = await db.execute(
        select(TrainingJob).order_by(TrainingJob.created_at.desc()).limit(5)
    )
    recent_jobs = recent_jobs_result.scalars().all()

    return {
        "datasets_count": datasets_count,
        "models_count": models_count,
        "predictions_count": predictions_count,
        "latest_accuracy": latest_accuracy,
        "running_jobs": running_jobs,
        "recent_jobs": [
            {
                "id": j.id,
                "model_name": j.model_name,
                "status": j.status,
                "backbone": j.backbone,
                "created_at": j.created_at.isoformat(),
                "best_val_accuracy": j.best_val_accuracy,
            }
            for j in recent_jobs
        ],
    }
