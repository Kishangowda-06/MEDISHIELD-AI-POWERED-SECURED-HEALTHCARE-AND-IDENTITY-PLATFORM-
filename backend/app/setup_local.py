"""Start the development server with browser-only onboarding (SQLite or PostgreSQL)."""

import asyncio
import secrets
import webbrowser
import uvicorn
from sqlalchemy import select
from sqlalchemy.orm import Session
from . import main as m


class DesktopServer(uvicorn.Server):
    async def startup(self, sockets=None):
        await super().startup(sockets=sockets)
        if self.should_exit:
            return
        with Session(m.engine) as db:
            first = not db.scalar(select(m.User.id).where(m.User.role == "security_admin"))
        url = "http://127.0.0.1:8000/"
        if first:
            m.setup_key = secrets.token_urlsafe(32)
            url += "#setup=" + m.setup_key
        await asyncio.to_thread(webbrowser.open, url)


if __name__ == "__main__":
    if m.PROD:
        raise SystemExit("Browser setup is restricted to local development.")
    m.local_mode = True
    DesktopServer(
        uvicorn.Config(m.app, host="127.0.0.1", port=8000, proxy_headers=False, access_log=False)
    ).run()
