"""Application assembly for the cipher API service."""

import asyncio
import contextlib
import logging
import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import config
from app.api.frontend import register_frontend
from app.api.history_profile import HistoryProfileMiddleware
from app.api.history_recorder import OperationHistoryRecorder
from app.api.public_errors import PublicErrorBoundary
from app.api.public_guard import PublicResourceGuard
from app.api.request_size_guard import MultipartCompletionGuard, RequestSizeGuard
from app.api.routes_additional_file import playfair_file_router, vigenere_file_router
from app.api.routes_additional_text import playfair_router, vigenere_router
from app.api.routes_affine_file import router as affine_file_router
from app.api.routes_affine_text import router as affine_text_router
from app.api.routes_columnar_file import router as columnar_file_router
from app.api.routes_columnar_text import router as columnar_text_router
from app.api.routes_des import router as des_router
from app.api.routes_des_file import router as des_file_router
from app.api.routes_dh import router as dh_router
from app.api.routes_file import router as file_router
from app.api.routes_health import router as health_router
from app.api.routes_hill import router as hill_router
from app.api.routes_history import router as history_router
from app.api.routes_rsa import router as rsa_router
from app.api.routes_rsa_signatures import router as rsa_signatures_router
from app.api.routes_text import router as text_router
from app.api.security_headers import SecurityHeaders
from app.db.engine import create_database
from app.errors.handlers import register_exception_handlers
from app.history.retention import purge_periodically

PUBLIC_MODE = os.environ.get("PUBLIC_MODE", "").lower() in {"true", "1"}

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    if PUBLIC_MODE:
        app.state.db = None
        yield
        return
    config.history_cookie_secure()  # Fail fast on a bad cookie-security setting.
    url = config.database_url()
    config.history_profile_signing_key(database_enabled=url is not None)
    if config.history_api_enabled():
        logger.warning(
            "HISTORY_API_ENABLED is on: history is protected by an anonymous browser-profile "
            "bearer cookie; people sharing that browser profile share its records."
        )
    app.state.db = create_database(url) if url else None
    purge_task = (
        asyncio.create_task(purge_periodically(app.state.db, config.HISTORY_RETENTION_SECONDS))
        if app.state.db is not None
        else None
    )
    try:
        yield
    finally:
        if purge_task is not None:
            purge_task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await purge_task
        if app.state.db is not None:
            await app.state.db.engine.dispose()


# Public deployments expose only the workbench, without interactive API docs.
app = FastAPI(
    lifespan=lifespan,
    docs_url=None if PUBLIC_MODE else "/docs",
    redoc_url=None if PUBLIC_MODE else "/redoc",
    openapi_url=None if PUBLIC_MODE else "/openapi.json",
)
app.state.public_mode = PUBLIC_MODE
app.add_middleware(RequestSizeGuard, max_bytes=config.MAX_REQUEST_BYTES)
app.add_middleware(MultipartCompletionGuard)
# Outside the guards, so requests rejected by them are recorded too.
if not PUBLIC_MODE:
    app.add_middleware(OperationHistoryRecorder)
    app.add_middleware(HistoryProfileMiddleware)
else:
    app.add_middleware(PublicResourceGuard)
    app.add_middleware(PublicErrorBoundary)
cors_origins = config.cors_allow_origins()
if cors_origins:
    # Outermost, so guard rejections such as 413 still carry CORS headers.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(cors_origins),
        allow_methods=["GET", "POST", "DELETE"],
        allow_headers=["Content-Type"],
        allow_credentials=True,
        expose_headers=["Content-Disposition"],
    )
app.add_middleware(SecurityHeaders)
register_exception_handlers(app)
app.include_router(health_router)
if not PUBLIC_MODE:
    app.include_router(history_router)
app.include_router(rsa_router)
app.include_router(rsa_signatures_router)
app.include_router(dh_router)
app.include_router(hill_router)
app.include_router(des_router)
app.include_router(des_file_router)
app.include_router(text_router)
app.include_router(file_router)
app.include_router(vigenere_router)
app.include_router(playfair_router)
app.include_router(affine_text_router)
app.include_router(affine_file_router)
app.include_router(columnar_text_router)
app.include_router(columnar_file_router)
app.include_router(vigenere_file_router)
app.include_router(playfair_file_router)


@app.get("/api/release", include_in_schema=False)
async def release() -> dict[str, str]:
    return {"revision": os.environ.get("GIT_SHA", "development")}


static_dir = os.environ.get("STATIC_DIR", "").strip()
if static_dir:
    register_frontend(app, static_dir)
