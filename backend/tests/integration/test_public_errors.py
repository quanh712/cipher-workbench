import traceback

import pytest
from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from fastapi.testclient import TestClient

from app.api.public_errors import PublicErrorBoundary
from app.api.security_headers import SecurityHeaders
from app.errors.handlers import register_exception_handlers


def test_public_errors_do_not_escape_to_server_or_log_raw_urls(caplog):
    app = FastAPI()
    app.add_middleware(PublicErrorBoundary)
    app.add_middleware(SecurityHeaders)
    register_exception_handlers(app)

    @app.get("/api/{item}")
    async def crash(item: str):
        raise ValueError("private input " + item)

    # TestClient propagates any exceptions escaping the ASGI app by default.
    with TestClient(app) as client:
        response = client.get("/api/private-path?key=private-query")
        assert response.status_code == 500
        assert response.json()["success"] is False
        assert response.headers["cache-control"] == "no-store"
        assert "private" not in response.text + caplog.text
        assert "ValueError" in caplog.text
        assert "path=/api/{item}" in caplog.text


def test_interrupted_stream_only_propagates_safe_error(caplog):
    app = FastAPI()
    app.add_middleware(PublicErrorBoundary)
    register_exception_handlers(app)

    async def chunks():
        yield b"partial"
        raise ValueError("sensitive detail")

    @app.get("/api/download")
    async def download():
        return StreamingResponse(chunks())

    with TestClient(app) as client, pytest.raises(RuntimeError, match="interrupted") as error:
        client.get("/api/download")
    assert "sensitive detail" not in "".join(traceback.format_exception(error.value)) + caplog.text
