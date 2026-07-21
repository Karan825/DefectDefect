from __future__ import annotations
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.storage import get_storage, LocalStorageBackend
from app.services.prediction_service import PredictionService
from app.schemas.prediction import PredictionResponse, PredictionOut

router = APIRouter(tags=["Predictions"])


def _svc(
    db: AsyncSession = Depends(get_db),
    storage: LocalStorageBackend = Depends(get_storage),
):
    return PredictionService(db, storage)


@router.post("/predict", response_model=PredictionResponse)
async def predict(
    file: UploadFile = File(...),
    operator_name: Optional[str] = Form(None),
    svc: PredictionService = Depends(_svc),
):
    image_bytes = await file.read()
    result = await svc.predict(
        image_bytes=image_bytes,
        filename=file.filename or "upload.jpg",
        operator_name=operator_name,
    )
    return result


@router.get("/history", response_model=list[PredictionOut])
async def get_history(
    search: Optional[str] = None,
    operator: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    svc: PredictionService = Depends(_svc),
):
    records = await svc.list_history(
        search=search, operator=operator, limit=limit, offset=offset
    )
    storage = get_storage()
    out = []
    for r in records:
        item = PredictionOut.model_validate(r)
        item.image_url = storage.get_image_url(r.image_path)
        out.append(item)
    return out


@router.get("/history/stats")
async def history_stats(svc: PredictionService = Depends(_svc)):
    return await svc.get_stats()
