from __future__ import annotations
from typing import Optional, Sequence
from sqlalchemy import select, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import PredictionRecord


class PredictionRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def create(self, **kwargs) -> PredictionRecord:
        record = PredictionRecord(**kwargs)
        self.db.add(record)
        await self.db.flush()
        await self.db.refresh(record)
        return record

    async def list_all(
        self,
        search: Optional[str] = None,
        operator: Optional[str] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> Sequence[PredictionRecord]:
        stmt = select(PredictionRecord).order_by(PredictionRecord.created_at.desc())
        if search:
            stmt = stmt.where(
                or_(
                    PredictionRecord.predicted_class.ilike(f"%{search}%"),
                    PredictionRecord.original_filename.ilike(f"%{search}%"),
                    PredictionRecord.operator_name.ilike(f"%{search}%"),
                )
            )
        if operator:
            stmt = stmt.where(PredictionRecord.operator_name.ilike(f"%{operator}%"))
        stmt = stmt.limit(limit).offset(offset)
        result = await self.db.execute(stmt)
        return result.scalars().all()

    async def count(self) -> int:
        from sqlalchemy import func
        result = await self.db.execute(select(func.count()).select_from(PredictionRecord))
        return result.scalar_one()

    async def get(self, record_id: int) -> Optional[PredictionRecord]:
        result = await self.db.execute(
            select(PredictionRecord).where(PredictionRecord.id == record_id)
        )
        return result.scalar_one_or_none()
