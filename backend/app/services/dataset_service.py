from __future__ import annotations
from typing import Optional, Sequence

from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status

from app.repositories.dataset_repo import DatasetRepository
from app.core.storage import LocalStorageBackend
from app.db.models import Dataset, DatasetClass, ClassImage
from app.schemas.dataset import UploadResult
from loguru import logger


class DatasetService:
    def __init__(self, db: AsyncSession, storage: LocalStorageBackend) -> None:
        self.repo = DatasetRepository(db)
        self.storage = storage

    async def create_dataset(self, name: str, description: Optional[str]) -> Dataset:
        return await self.repo.create(name=name, description=description)

    async def list_datasets(self) -> Sequence[Dataset]:
        return await self.repo.list_all()

    async def get_dataset(self, dataset_id: int) -> Dataset:
        ds = await self.repo.get_by_id(dataset_id, load_classes=True)
        if not ds:
            raise HTTPException(status_code=404, detail="Dataset not found")
        return ds

    async def update_dataset(self, dataset_id: int, **kwargs) -> Dataset:
        ds = await self.get_dataset(dataset_id)
        return await self.repo.update(ds, **kwargs)

    async def delete_dataset(self, dataset_id: int) -> None:
        await self.get_dataset(dataset_id)
        await self.repo.delete(dataset_id)

    async def create_class(self, dataset_id: int, name: str) -> DatasetClass:
        await self.get_dataset(dataset_id)
        existing = await self.repo.get_class_by_name(dataset_id, name)
        if existing:
            raise HTTPException(status_code=409, detail=f"Class '{name}' already exists")
        return await self.repo.create_class(dataset_id=dataset_id, name=name)

    async def rename_class(self, class_id: int, new_name: str) -> DatasetClass:
        cls = await self.repo.get_class(class_id)
        if not cls:
            raise HTTPException(status_code=404, detail="Class not found")
        return await self.repo.rename_class(cls, new_name)

    async def delete_class(self, class_id: int) -> None:
        cls = await self.repo.get_class(class_id)
        if not cls:
            raise HTTPException(status_code=404, detail="Class not found")
        # Delete image files from storage
        for img in cls.images:
            self.storage.delete_image(img.storage_path)
        await self.repo.delete_class(class_id)

    async def upload_images(
        self,
        class_id: int,
        files: list[tuple[str, bytes]],  # [(filename, bytes), ...]
    ) -> UploadResult:
        cls = await self.repo.get_class(class_id)
        if not cls:
            raise HTTPException(status_code=404, detail="Class not found")

        uploaded = 0
        failed = 0
        paths: list[str] = []

        for filename, data in files:
            try:
                storage_path = self.storage.save_image(
                    data=data,
                    dataset_id=cls.dataset_id,
                    class_name=cls.name,
                    filename=filename,
                )
                await self.repo.add_image(
                    class_id=class_id,
                    filename=filename,
                    storage_path=storage_path,
                    file_size=len(data),
                )
                paths.append(storage_path)
                uploaded += 1
            except Exception as e:
                logger.warning(f"Failed to upload {filename}: {e}")
                failed += 1

        return UploadResult(uploaded=uploaded, failed=failed, paths=paths)

    async def upload_zip(self, class_id: int, zip_data: bytes) -> UploadResult:
        cls = await self.repo.get_class(class_id)
        if not cls:
            raise HTTPException(status_code=404, detail="Class not found")

        paths = self.storage.extract_zip(
            zip_data=zip_data,
            dataset_id=cls.dataset_id,
            class_name=cls.name,
        )
        for path in paths:
            await self.repo.add_image(
                class_id=class_id,
                filename=path.split("/")[-1],
                storage_path=path,
            )
        return UploadResult(uploaded=len(paths), failed=0, paths=paths)

    async def delete_image(self, image_id: int) -> None:
        path = await self.repo.delete_image(image_id)
        if path:
            self.storage.delete_image(path)
