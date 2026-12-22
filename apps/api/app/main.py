from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.core.config import get_settings
from app.core.database import Base, engine
from app.models import (  # noqa: F401
    AppSettings,
    AuditLog,
    BrandAsset,
    BrandProduct,
    BrandPromotionBrief,
    BrandPromotionRevision,
    Campaign,
    GrowthReelConcept,
    Project,
    User,
)
from app.routers import (
    assets,
    audit,
    auth,
    brand_promotion,
    campaigns,
    dashboard,
    growth_reels,
    health,
    projects,
    settings as settings_router,
)

logger = logging.getLogger("ad_studio_api")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    cfg = get_settings()
    cfg.validate_security_for_runtime()
    # Ensure schema exists for local SQLite dev; production deployments use Alembic migrations.
    if cfg.is_sqlite:
        Base.metadata.create_all(bind=engine)
    yield


def create_app() -> FastAPI:
    cfg = get_settings()
    app = FastAPI(
        title=cfg.app_name,
        version="0.1.0",
        description="Backend API for AI Product Advertising Studio",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(_request: Request, exc: RequestValidationError):
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            content={
                "detail": "Validation failed.",
                "errors": jsonable_encoder(exc.errors()),
            },
        )

    @app.exception_handler(IntegrityError)
    async def integrity_exception_handler(_request: Request, exc: IntegrityError):
        logger.warning("Database integrity error: %s", exc)
        return JSONResponse(
            status_code=status.HTTP_409_CONFLICT,
            content={"detail": "Operation violates a database constraint."},
        )

    @app.exception_handler(SQLAlchemyError)
    async def sqlalchemy_exception_handler(_request: Request, exc: SQLAlchemyError):
        logger.exception("Database error: %s", exc)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "A database error occurred."},
        )

    prefix = cfg.api_prefix
    app.include_router(health.router, prefix=prefix)
    app.include_router(auth.router, prefix=prefix)
    app.include_router(dashboard.router, prefix=prefix)
    app.include_router(projects.router, prefix=prefix)
    app.include_router(campaigns.router, prefix=prefix)
    app.include_router(growth_reels.router, prefix=prefix)
    app.include_router(brand_promotion.router, prefix=prefix)
    app.include_router(assets.router, prefix=prefix)
    app.include_router(audit.router, prefix=prefix)
    app.include_router(settings_router.router, prefix=prefix)

    @app.get("/", tags=["root"])
    def root():
        return {
            "name": cfg.app_name,
            "version": "0.1.0",
            "docs": "/docs",
            "health": f"{prefix}/health",
        }

    return app


app = create_app()
