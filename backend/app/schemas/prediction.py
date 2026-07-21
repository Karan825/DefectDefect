from __future__ import annotations
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class PredictionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    model_id: int
    operator_name: Optional[str]
    original_filename: str
    image_url: Optional[str] = None
    predicted_class: str
    confidence: float
    all_probabilities: dict[str, float]
    inference_time_ms: float
    created_at: datetime


class PredictionResponse(BaseModel):
    """Immediate response from /predict endpoint."""
    predicted_class: str
    confidence: float
    all_probabilities: dict[str, float]
    inference_time_ms: float
    record_id: int
    image_url: str


class HistoryFilter(BaseModel):
    search: Optional[str] = None
    operator: Optional[str] = None
    limit: int = 50
    offset: int = 0
