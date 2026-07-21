from __future__ import annotations
from typing import Optional, Sequence
from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.models import Dataset, DatasetClass, ClassImage


class DatasetRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    # ── Dataset CRUD ────────────────────────────────────────────────────────

    async def create(self, name: str, description: Optional[str] = None) -> Dataset:
        obj = Dataset(name=name, description=description)
        self.db.add(obj)
        await self.db.flush()
        await self.db.refresh(obj)
        return obj

    async def get_by_id(self, dataset_id: int, load_classes: bool = False) -> Optional[Dataset]:
        stmt = select(Dataset).where(Dataset.id == dataset_id)
        if load_classes:
            stmt = stmt.options(
                selectinload(Dataset.classes).selectinload(DatasetClass.images)
            )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def list_all(self) -> Sequence[Dataset]:
        stmt = select(Dataset).options(
            selectinload(Dataset.classes).selectinload(DatasetClass.images)
        ).order_by(Dataset.created_at.desc())
        result = await self.db.execute(stmt)
        return result.scalars().all()

    async def update(self, dataset: Dataset, **kwargs) -> Dataset:
        for k, v in kwargs.items():
            setattr(dataset, k, v)
        await self.db.flush()
        await self.db.refresh(dataset)
        return dataset

    async def delete(self, dataset_id: int) -> None:
        await self.db.execute(delete(Dataset).where(Dataset.id == dataset_id))

    # ── Class CRUD ──────────────────────────────────────────────────────────

    async def create_class(self, dataset_id: int, name: str) -> DatasetClass:
        obj = DatasetClass(dataset_id=dataset_id, name=name)
        self.db.add(obj)
        await self.db.flush()
        await self.db.refresh(obj)
        return obj

    async def get_class(self, class_id: int) -> Optional[DatasetClass]:
        stmt = select(DatasetClass).where(DatasetClass.id == class_id).options(
            selectinload(DatasetClass.images)
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_class_by_name(self, dataset_id: int, name: str) -> Optional[DatasetClass]:
        stmt = select(DatasetClass).where(
            DatasetClass.dataset_id == dataset_id,
            DatasetClass.name == name,
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def rename_class(self, class_obj: DatasetClass, new_name: str) -> DatasetClass:
        class_obj.name = new_name
        await self.db.flush()
        return class_obj

    async def delete_class(self, class_id: int) -> None:
        await self.db.execute(delete(DatasetClass).where(DatasetClass.id == class_id))

    # ── Image CRUD ──────────────────────────────────────────────────────────

    async def add_image(
        self,
        class_id: int,
        filename: str,
        storage_path: str,
        file_size: Optional[int] = None,
    ) -> ClassImage:
        obj = ClassImage(
            class_id=class_id,
            filename=filename,
            storage_path=storage_path,
            file_size=file_size,
        )
        self.db.add(obj)
        await self.db.flush()
        await self.db.refresh(obj)
        return obj

    async def get_image(self, image_id: int) -> Optional[ClassImage]:
        result = await self.db.execute(
            select(ClassImage).where(ClassImage.id == image_id)
        )
        return result.scalar_one_or_none()

    async def delete_image(self, image_id: int) -> Optional[str]:
        """Delete image record; return storage_path for file deletion."""
        image = await self.get_image(image_id)
        if image:
            path = image.storage_path
            await self.db.execute(delete(ClassImage).where(ClassImage.id == image_id))
            return path
        return None

    async def get_class_images(self, class_id: int) -> Sequence[ClassImage]:
        result = await self.db.execute(
            select(ClassImage).where(ClassImage.class_id == class_id)
        )
        return result.scalars().all()
