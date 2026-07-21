"""
Storage abstraction layer.
Swap LocalStorageBackend → S3StorageBackend without touching any other code.
"""
from __future__ import annotations

import os
import shutil
import uuid
from pathlib import Path
from typing import Protocol, runtime_checkable

from app.core.config import settings
from loguru import logger


@runtime_checkable
class StorageBackend(Protocol):
    def save_image(self, data: bytes, dataset_id: int, class_name: str, filename: str) -> str:
        """Persist image bytes; return relative path."""
        ...

    def get_absolute_path(self, relative_path: str) -> str:
        """Resolve a stored relative path to an absolute filesystem path."""
        ...

    def delete_image(self, relative_path: str) -> None:
        """Delete a stored image."""
        ...

    def get_image_url(self, relative_path: str) -> str:
        """Return the URL / URI that serves the image."""
        ...

    def save_model(self, data: bytes, model_id: int, filename: str) -> str:
        """Persist model checkpoint bytes; return relative path."""
        ...

    def delete_model(self, relative_path: str) -> None:
        """Delete a model checkpoint."""
        ...

    def extract_zip(self, zip_data: bytes, dataset_id: int, class_name: str) -> list[str]:
        """Extract a zip of images; return list of relative paths."""
        ...


class LocalStorageBackend:
    """Stores files on the local filesystem under `STORAGE_LOCAL_PATH`."""

    ALLOWED_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp", ".tiff"}

    def __init__(self) -> None:
        self.root = Path(settings.STORAGE_LOCAL_PATH).resolve()
        self.datasets_dir = self.root / "datasets"
        self.models_dir = self.root / "models"
        self.datasets_dir.mkdir(parents=True, exist_ok=True)
        self.models_dir.mkdir(parents=True, exist_ok=True)

    def _class_dir(self, dataset_id: int, class_name: str) -> Path:
        safe = class_name.replace(" ", "_").lower()
        return self.datasets_dir / str(dataset_id) / safe

    def save_image(self, data: bytes, dataset_id: int, class_name: str, filename: str) -> str:
        ext = Path(filename).suffix.lower()
        if ext not in self.ALLOWED_IMAGE_EXTS:
            raise ValueError(f"Unsupported image format: {ext}")
        target_dir = self._class_dir(dataset_id, class_name)
        target_dir.mkdir(parents=True, exist_ok=True)
        unique_name = f"{uuid.uuid4().hex}{ext}"
        target = target_dir / unique_name
        target.write_bytes(data)
        return str(target.relative_to(self.root))

    def get_absolute_path(self, relative_path: str) -> str:
        return str(self.root / relative_path)

    def delete_image(self, relative_path: str) -> None:
        path = self.root / relative_path
        if path.exists():
            path.unlink()
            logger.debug(f"Deleted image: {path}")

    def get_image_url(self, relative_path: str) -> str:
        # Served by FastAPI static-files mount at /storage
        return f"/storage/{relative_path.replace(os.sep, '/')}"

    def save_model(self, data: bytes, model_id: int, filename: str) -> str:
        target_dir = self.models_dir / str(model_id)
        target_dir.mkdir(parents=True, exist_ok=True)
        target = target_dir / filename
        target.write_bytes(data)
        return str(target.relative_to(self.root))

    def delete_model(self, relative_path: str) -> None:
        path = self.root / relative_path
        if path.exists():
            path.unlink()

    def extract_zip(self, zip_data: bytes, dataset_id: int, class_name: str) -> list[str]:
        import io
        import zipfile

        target_dir = self._class_dir(dataset_id, class_name)
        target_dir.mkdir(parents=True, exist_ok=True)
        saved: list[str] = []

        with zipfile.ZipFile(io.BytesIO(zip_data)) as zf:
            for member in zf.infolist():
                if member.is_dir():
                    continue
                ext = Path(member.filename).suffix.lower()
                if ext not in self.ALLOWED_IMAGE_EXTS:
                    continue
                unique_name = f"{uuid.uuid4().hex}{ext}"
                target = target_dir / unique_name
                target.write_bytes(zf.read(member))
                saved.append(str(target.relative_to(self.root)))

        logger.info(f"Extracted {len(saved)} images from ZIP into dataset {dataset_id}/{class_name}")
        return saved

    def get_class_image_paths(self, dataset_id: int, class_name: str) -> list[str]:
        """Return all absolute image paths for a class (used by ML pipeline)."""
        d = self._class_dir(dataset_id, class_name)
        if not d.exists():
            return []
        return [str(p) for p in d.iterdir() if p.suffix.lower() in self.ALLOWED_IMAGE_EXTS]


def get_storage() -> LocalStorageBackend:
    """Dependency-injectable factory. Swap implementation here for S3."""
    return LocalStorageBackend()
