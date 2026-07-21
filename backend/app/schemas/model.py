from __future__ import annotations
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class ModelRename(BaseModel):
    name: str


class ModelOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    backbone: str
    dataset_name: str
    num_classes: int
    class_names: list[str]
    is_active: bool
    best_accuracy: Optional[float]
    precision: Optional[float]
    recall: Optional[float]
    f1_score: Optional[float]
    confusion_matrix: Optional[list]
    created_at: datetime
    checkpoint_path: Optional[str]


class ModelListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    backbone: str
    dataset_name: str
    num_classes: int
    is_active: bool
    best_accuracy: Optional[float]
    created_at: datetime
