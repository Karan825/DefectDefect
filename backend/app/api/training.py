from __future__ import annotations
from fastapi import APIRouter, Depends
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.storage import get_storage, LocalStorageBackend
from app.services.model_service import TrainingService, ModelService
from app.schemas.training import TrainingConfig, TrainingJobOut, TrainingProgress
from app.schemas.model import ModelOut, ModelListItem, ModelRename

router = APIRouter(tags=["Training & Models"])


def _training_svc(
    db: AsyncSession = Depends(get_db),
    storage: LocalStorageBackend = Depends(get_storage),
):
    return TrainingService(db, storage)


def _model_svc(
    db: AsyncSession = Depends(get_db),
    storage: LocalStorageBackend = Depends(get_storage),
):
    return ModelService(db, storage)


# ── Training ──────────────────────────────────────────────────────────────────

@router.post("/train", response_model=TrainingJobOut, status_code=202, tags=["Training"])
async def start_training(config: TrainingConfig, svc: TrainingService = Depends(_training_svc)):
    job = await svc.start_training(config)
    return job


@router.get("/training/jobs", response_model=list[TrainingJobOut], tags=["Training"])
async def list_training_jobs(svc: TrainingService = Depends(_training_svc)):
    return await svc.list_jobs()


@router.get("/training/status/{job_id}", response_model=TrainingProgress, tags=["Training"])
async def get_training_status(job_id: int, svc: TrainingService = Depends(_training_svc)):
    return await svc.get_status(job_id)


# ── Models ────────────────────────────────────────────────────────────────────

@router.get("/models", response_model=list[ModelListItem], tags=["Models"])
async def list_models(svc: ModelService = Depends(_model_svc)):
    return await svc.list_models()


@router.get("/models/{model_id}", response_model=ModelOut, tags=["Models"])
async def get_model(model_id: int, svc: ModelService = Depends(_model_svc)):
    return await svc.get_model(model_id)


@router.post("/models/{model_id}/activate", response_model=ModelOut, tags=["Models"])
async def activate_model(model_id: int, svc: ModelService = Depends(_model_svc)):
    return await svc.activate_model(model_id)


@router.patch("/models/{model_id}", response_model=ModelOut, tags=["Models"])
async def rename_model(model_id: int, body: ModelRename, svc: ModelService = Depends(_model_svc)):
    return await svc.rename_model(model_id, body.name)


@router.delete("/models/{model_id}", status_code=204, tags=["Models"])
async def delete_model(model_id: int, svc: ModelService = Depends(_model_svc)):
    await svc.delete_model(model_id)


@router.get("/models/{model_id}/download", tags=["Models"])
async def download_model(model_id: int, svc: ModelService = Depends(_model_svc)):
    path = await svc.get_checkpoint_path(model_id)
    model = await svc.get_model(model_id)
    return FileResponse(
        path=path,
        filename=f"{model.name.replace(' ', '_')}_checkpoint.pt",
        media_type="application/octet-stream",
    )
