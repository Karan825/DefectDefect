from __future__ import annotations
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, field_validator


# ── Request models ──────────────────────────────────────────────────────────

class DatasetCreate(BaseModel):
    name: str
    description: Optional[str] = None


class DatasetUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None


class ClassCreate(BaseModel):
    name: str


class ClassRename(BaseModel):
    name: str


# ── Response models ─────────────────────────────────────────────────────────

class ImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    filename: str
    storage_path: str
    file_size: Optional[int]
    uploaded_at: datetime
    url: Optional[str] = None  # populated by service


class ClassOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    image_count: int
    created_at: datetime
    images: list[ImageOut] = []


class DatasetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: Optional[str]
    num_classes: int
    total_images: int
    created_at: datetime
    updated_at: datetime
    classes: list[ClassOut] = []


class DatasetListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: Optional[str]
    num_classes: int
    total_images: int
    created_at: datetime
    updated_at: datetime


class UploadResult(BaseModel):
    uploaded: int
    failed: int
    paths: list[str]
