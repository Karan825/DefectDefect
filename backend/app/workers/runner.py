"""
Thread-based background job runner.
Provides the same interface as a Celery task queue but requires no external broker.
Swap to Celery by replacing this module's JobRunner with a Celery task.
"""
from __future__ import annotations

import threading
from datetime import datetime, timezone
from typing import Optional

from loguru import logger


# ── In-memory progress store ─────────────────────────────────────────────────
# Replace with Redis HSET for multi-worker deployments

class _ProgressStore:
    """Thread-safe in-memory store for training progress."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._data: dict[int, dict] = {}

    def update(self, job_id: int, **kwargs) -> None:
        with self._lock:
            if job_id not in self._data:
                self._data[job_id] = {}
            self._data[job_id].update(kwargs)
            self._data[job_id]["updated_at"] = datetime.now(timezone.utc).isoformat()

    def get(self, job_id: int) -> Optional[dict]:
        with self._lock:
            return self._data.get(job_id)

    def delete(self, job_id: int) -> None:
        with self._lock:
            self._data.pop(job_id, None)


progress_store = _ProgressStore()


# ── Background runner ─────────────────────────────────────────────────────────

def run_training_job(job_id: int, config_dict: dict, class_to_paths: dict[str, list[str]]) -> None:
    """
    Entrypoint for training in a background thread.
    This function runs synchronously in the thread; wrap in Celery task for distributed workers.
    """
    from app.ml.training.trainer import ModelTrainer, TrainingConfig as MLConfig
    from app.core.database import AsyncSessionLocal
    from app.db.models import TrainingStatus, TrainedModel
    from app.repositories.model_repo import ModelRepository
    import asyncio

    progress_store.update(
        job_id,
        status="running",
        current_epoch=0,
        total_epochs=config_dict.get("epochs", 20),
        train_loss=None,
        val_loss=None,
        val_accuracy=None,
        progress_pct=0.0,
        message="Initialising training …",
    )

    def progress_callback(epoch, total, tl, vl, va, msg):
        pct = round((epoch / total) * 100, 1)
        progress_store.update(
            job_id,
            current_epoch=epoch,
            total_epochs=total,
            train_loss=round(tl, 4),
            val_loss=round(vl, 4),
            val_accuracy=round(va, 4),
            progress_pct=pct,
            message=msg,
        )

    async def _finalize(result=None, error: str = None):
        async with AsyncSessionLocal() as db:
            repo = ModelRepository(db)
            job = await repo.get_job(job_id)
            if not job:
                return

            if error:
                job.status = TrainingStatus.FAILED
                job.error_message = error
                job.completed_at = datetime.now(timezone.utc)
                await db.commit()
                return

            # Create TrainedModel record
            trained_model = await repo.create_model(
                training_job_id=job_id,
                name=job.model_name,
                backbone=job.backbone,
                dataset_name=job.dataset.name if job.dataset else "Unknown",
                num_classes=len(result.class_names),
                class_names=result.class_names,
                checkpoint_path=result.checkpoint_path,
                best_accuracy=result.best_accuracy,
                precision=result.precision,
                recall=result.recall,
                f1_score=result.f1,
                confusion_matrix=result.confusion_matrix,
                is_active=False,
            )

            job.status = TrainingStatus.COMPLETED
            job.completed_at = datetime.now(timezone.utc)
            job.best_val_accuracy = result.best_accuracy
            job.training_history = result.history
            await db.commit()

            logger.info(f"Job {job_id} completed. Model ID={trained_model.id}")

    try:
        ml_config = MLConfig(**{
            k: v for k, v in config_dict.items()
            if k in MLConfig.__dataclass_fields__
        })
        trainer = ModelTrainer(
            config=ml_config,
            class_to_paths=class_to_paths,
            model_id=job_id,
            progress_callback=progress_callback,
        )
        result = trainer.train()

        import asyncio
        asyncio.run(_finalize(result=result))

        progress_store.update(
            job_id,
            status="completed",
            progress_pct=100.0,
            val_accuracy=round(result.best_accuracy, 4),
            message="Training complete!",
        )

    except Exception as exc:
        logger.exception(f"Training job {job_id} failed: {exc}")
        progress_store.update(
            job_id,
            status="failed",
            message=str(exc),
        )
        import asyncio
        asyncio.run(_finalize(error=str(exc)))


def submit_training_job(
    job_id: int,
    config_dict: dict,
    class_to_paths: dict[str, list[str]],
) -> threading.Thread:
    """Launch training in a daemon thread. Returns the thread (for testing)."""
    thread = threading.Thread(
        target=run_training_job,
        args=(job_id, config_dict, class_to_paths),
        name=f"training-job-{job_id}",
        daemon=True,
    )
    thread.start()
    logger.info(f"Training job {job_id} started in thread {thread.name}")
    return thread
