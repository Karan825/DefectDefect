"""
SQLAlchemy ORM models — all tables in one file for easy cross-referencing.
Split into separate files only if the module grows beyond ~300 lines.
"""
from __future__ import annotations

import enum
from datetime import datetime
from typing import Optional

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


# ──────────────────────────────────────────────────────────────────────────────
# Enumerations
# ──────────────────────────────────────────────────────────────────────────────

class TrainingStatus(str, enum.Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class BackboneType(str, enum.Enum):
    EFFICIENTNET = "efficientnet_b0"
    CONVNEXT = "convnext_tiny"
    VIT = "vit_base_patch16_224"
    SWIN = "swin_tiny_patch4_window7_224"


class OptimizerType(str, enum.Enum):
    ADAMW = "adamw"
    ADAM = "adam"
    SGD = "sgd"


# ──────────────────────────────────────────────────────────────────────────────
# Dataset models
# ──────────────────────────────────────────────────────────────────────────────

class Dataset(Base):
    __tablename__ = "datasets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # Relationships
    classes: Mapped[list["DatasetClass"]] = relationship(
        "DatasetClass", back_populates="dataset", cascade="all, delete-orphan"
    )
    training_jobs: Mapped[list["TrainingJob"]] = relationship(
        "TrainingJob", back_populates="dataset"
    )

    @property
    def num_classes(self) -> int:
        return len(self.classes)

    @property
    def total_images(self) -> int:
        return sum(c.image_count for c in self.classes)


class DatasetClass(Base):
    __tablename__ = "dataset_classes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    dataset_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    dataset: Mapped["Dataset"] = relationship("Dataset", back_populates="classes")
    images: Mapped[list["ClassImage"]] = relationship(
        "ClassImage", back_populates="dataset_class", cascade="all, delete-orphan"
    )

    @property
    def image_count(self) -> int:
        return len(self.images)


class ClassImage(Base):
    __tablename__ = "class_images"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    class_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("dataset_classes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    filename: Mapped[str] = mapped_column(String(512), nullable=False)
    storage_path: Mapped[str] = mapped_column(String(1024), nullable=False)
    file_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)  # bytes
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    dataset_class: Mapped["DatasetClass"] = relationship(
        "DatasetClass", back_populates="images"
    )


# ──────────────────────────────────────────────────────────────────────────────
# Training & Model models
# ──────────────────────────────────────────────────────────────────────────────

class TrainingJob(Base):
    __tablename__ = "training_jobs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    dataset_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("datasets.id"), nullable=False, index=True
    )
    model_name: Mapped[str] = mapped_column(String(255), nullable=False)
    backbone: Mapped[str] = mapped_column(
        String(100), nullable=False, default=BackboneType.EFFICIENTNET
    )
    optimizer: Mapped[str] = mapped_column(
        String(50), nullable=False, default=OptimizerType.ADAMW
    )

    # Hyperparameters
    epochs: Mapped[int] = mapped_column(Integer, default=20)
    batch_size: Mapped[int] = mapped_column(Integer, default=32)
    learning_rate: Mapped[float] = mapped_column(Float, default=1e-3)
    image_size: Mapped[int] = mapped_column(Integer, default=224)
    val_split: Mapped[float] = mapped_column(Float, default=0.2)
    early_stopping_patience: Mapped[int] = mapped_column(Integer, default=5)
    unfreeze_backbone: Mapped[bool] = mapped_column(Boolean, default=False)

    # Status
    status: Mapped[str] = mapped_column(
        String(50), default=TrainingStatus.PENDING, nullable=False
    )
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    celery_task_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Results (populated after training)
    best_val_accuracy: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    training_history: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    # {"epochs": [...], "train_loss": [...], "val_loss": [...], "val_acc": [...]}

    # Relationships
    dataset: Mapped["Dataset"] = relationship("Dataset", back_populates="training_jobs")
    trained_model: Mapped[Optional["TrainedModel"]] = relationship(
        "TrainedModel", back_populates="training_job", uselist=False
    )


class TrainedModel(Base):
    __tablename__ = "trained_models"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    training_job_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("training_jobs.id"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    backbone: Mapped[str] = mapped_column(String(100), nullable=False)
    dataset_name: Mapped[str] = mapped_column(String(255), nullable=False)
    num_classes: Mapped[int] = mapped_column(Integer, nullable=False)
    class_names: Mapped[list[str]] = mapped_column(JSON, nullable=False)  # ordered list

    # File paths
    checkpoint_path: Mapped[Optional[str]] = mapped_column(String(1024), nullable=True)

    # Metrics
    best_accuracy: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    precision: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    recall: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    f1_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    confusion_matrix: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)

    is_active: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    training_job: Mapped["TrainingJob"] = relationship(
        "TrainingJob", back_populates="trained_model"
    )
    predictions: Mapped[list["PredictionRecord"]] = relationship(
        "PredictionRecord", back_populates="model"
    )


# ──────────────────────────────────────────────────────────────────────────────
# Prediction model
# ──────────────────────────────────────────────────────────────────────────────

class PredictionRecord(Base):
    __tablename__ = "prediction_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    model_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("trained_models.id"), nullable=False, index=True
    )
    operator_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    image_path: Mapped[str] = mapped_column(String(1024), nullable=False)
    original_filename: Mapped[str] = mapped_column(String(512), nullable=False)

    predicted_class: Mapped[str] = mapped_column(String(255), nullable=False)
    confidence: Mapped[float] = mapped_column(Float, nullable=False)
    all_probabilities: Mapped[dict] = mapped_column(JSON, nullable=False)  # {class_name: prob}
    inference_time_ms: Mapped[float] = mapped_column(Float, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    model: Mapped["TrainedModel"] = relationship("TrainedModel", back_populates="predictions")
