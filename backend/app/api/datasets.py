from __future__ import annotations
from typing import Optional, List
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.storage import get_storage, LocalStorageBackend
from app.services.dataset_service import DatasetService
from app.schemas.dataset import (
    DatasetCreate,
    DatasetUpdate,
    DatasetOut,
    DatasetListItem,
    ClassCreate,
    ClassRename,
    ClassOut,
    ImageOut,
    UploadResult,
)

router = APIRouter(prefix="/datasets", tags=["Datasets"])


def _svc(db: AsyncSession = Depends(get_db), storage: LocalStorageBackend = Depends(get_storage)):
    return DatasetService(db, storage)


# ── Dataset CRUD ─────────────────────────────────────────────────────────────

@router.post("", response_model=DatasetOut, status_code=201)
async def create_dataset(body: DatasetCreate, svc: DatasetService = Depends(_svc)):
    ds = await svc.create_dataset(body.name, body.description)
    return ds


@router.get("", response_model=list[DatasetListItem])
async def list_datasets(svc: DatasetService = Depends(_svc)):
    return await svc.list_datasets()


@router.get("/{dataset_id}", response_model=DatasetOut)
async def get_dataset(dataset_id: int, svc: DatasetService = Depends(_svc)):
    return await svc.get_dataset(dataset_id)


@router.patch("/{dataset_id}", response_model=DatasetOut)
async def update_dataset(dataset_id: int, body: DatasetUpdate, svc: DatasetService = Depends(_svc)):
    kwargs = body.model_dump(exclude_none=True)
    return await svc.update_dataset(dataset_id, **kwargs)


@router.delete("/{dataset_id}", status_code=204)
async def delete_dataset(dataset_id: int, svc: DatasetService = Depends(_svc)):
    await svc.delete_dataset(dataset_id)


# ── Class CRUD ────────────────────────────────────────────────────────────────

@router.post("/{dataset_id}/classes", response_model=ClassOut, status_code=201)
async def create_class(dataset_id: int, body: ClassCreate, svc: DatasetService = Depends(_svc)):
    return await svc.create_class(dataset_id, body.name)


@router.patch("/classes/{class_id}", response_model=ClassOut)
async def rename_class(class_id: int, body: ClassRename, svc: DatasetService = Depends(_svc)):
    return await svc.rename_class(class_id, body.name)


@router.delete("/classes/{class_id}", status_code=204)
async def delete_class(class_id: int, svc: DatasetService = Depends(_svc)):
    await svc.delete_class(class_id)


# ── Image Upload ──────────────────────────────────────────────────────────────

@router.post("/classes/{class_id}/images", response_model=UploadResult)
async def upload_images(
    class_id: int,
    files: List[UploadFile] = File(...),
    svc: DatasetService = Depends(_svc),
):
    file_tuples = [(f.filename or "image.jpg", await f.read()) for f in files]
    return await svc.upload_images(class_id, file_tuples)


@router.post("/classes/{class_id}/images/zip", response_model=UploadResult)
async def upload_zip(
    class_id: int,
    file: UploadFile = File(...),
    svc: DatasetService = Depends(_svc),
):
    zip_data = await file.read()
    return await svc.upload_zip(class_id, zip_data)


@router.delete("/images/{image_id}", status_code=204)
async def delete_image(image_id: int, svc: DatasetService = Depends(_svc)):
    await svc.delete_image(image_id)
