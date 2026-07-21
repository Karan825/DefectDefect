from __future__ import annotations
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field
from app.db.models import BackboneType, OptimizerType, TrainingStatus


# ── Request models ──────────────────────────────────────────────────────────

class TrainingConfig(BaseModel):
    dataset_id: int
    model_name: str
    backbone: BackboneType = BackboneType.EFFICIENTNET
    optimizer: OptimizerType = OptimizerType.ADAMW
    epochs: int = Field(default=20, ge=1, le=300)
    batch_size: int = Field(default=32, ge=1, le=256)
    learning_rate: float = Field(default=1e-3, gt=0)
    image_size: int = Field(default=224, ge=32, le=512)
    val_split: float = Field(default=0.2, ge=0.05, le=0.5)
    early_stopping_patience: int = Field(default=5, ge=1)
    unfreeze_backbone: bool = False


# ── Response models ─────────────────────────────────────────────────────────

class TrainingJobOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    dataset_id: int
    model_name: str
    backbone: str
    optimizer: str
    epochs: int
    batch_size: int
    learning_rate: float
    image_size: int
    val_split: float
    status: str
    error_message: Optional[str]
    created_at: datetime
    started_at: Optional[datetime]
    completed_at: Optional[datetime]
    best_val_accuracy: Optional[float]


class TrainingProgress(BaseModel):
    job_id: int
    status: str
    current_epoch: int
    total_epochs: int
    train_loss: Optional[float]
    val_loss: Optional[float]
    val_accuracy: Optional[float]
    progress_pct: float
    message: str
    history: Optional[dict] = None  # full history for charting
