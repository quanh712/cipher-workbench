"""Keep unhandled HTTP exceptions out of the public ASGI server's logs."""

from starlette.requests import Request
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.errors.handlers import unexpected_exception_handler


class PublicErrorBoundary:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        started = False

        async def track_start(message: Message) -> None:
            nonlocal started
            if message["type"] == "http.response.start":
                started = True
            await send(message)

        try:
            await self.app(scope, receive, track_start)
        except Exception as exc:
            # Starlette normally re-raises even after sending a custom 500.
            # Log only sanitized frames here, before that outer handler runs.
            response = await unexpected_exception_handler(Request(scope), exc)
            if started:
                # Abort a partial stream without sending a second response or
                # forwarding the original exception message to Uvicorn.
                raise RuntimeError("Public HTTP response interrupted") from None
            await response(scope, receive, send)
