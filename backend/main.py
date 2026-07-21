"""
FastAPI application factory.
"""
from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from loguru import logger

from app.core.config import settings
from app.core.database import init_db
from app.api.datasets import router as datasets_router
from app.api.training import router as training_router
from app.api.predict import router as predict_router
from app.api.dashboard import router as dashboard_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup / shutdown events."""
    logger.info(f"Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    await init_db()

    # Auto-load active model if one exists
    try:
        from app.core.database import AsyncSessionLocal
        from app.repositories.model_repo import ModelRepository
        from app.ml.inference.engine import get_inference_engine
        from app.core.storage import get_storage

        async with AsyncSessionLocal() as db:
            repo = ModelRepository(db)
            active = await repo.get_active_model()
            if active and active.checkpoint_path:
                storage = get_storage()
                ckpt = active.checkpoint_path
                if not Path(ckpt).exists():
                    ckpt = storage.get_absolute_path(active.checkpoint_path)
                if Path(ckpt).exists():
                    engine = get_inference_engine()
                    engine.load(ckpt)
                    logger.info(f"Auto-loaded active model: {active.name}")
    except Exception as exc:
        logger.warning(f"Could not auto-load active model: {exc}")

    yield
    logger.info("Shutting down.")


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description="Industrial Vision Defect Detection Platform API",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    # CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Static file serving for uploaded images
    storage_path = Path(settings.STORAGE_LOCAL_PATH).resolve()
    storage_path.mkdir(parents=True, exist_ok=True)
    app.mount("/storage", StaticFiles(directory=str(storage_path)), name="storage")

    # Routers
    prefix = "/api/v1"
    app.include_router(dashboard_router, prefix=prefix)
    app.include_router(datasets_router, prefix=prefix)
    app.include_router(training_router, prefix=prefix)
    app.include_router(predict_router, prefix=prefix)

    @app.get("/health")
    async def health():
        return {"status": "ok", "version": settings.APP_VERSION}

    return app


app = create_app()
