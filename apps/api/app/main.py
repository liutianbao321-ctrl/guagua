from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from app.api.routes import router
from app.core.config import get_settings
from app.db.base import Base
from app.db.session import engine
from app.services.object_storage import get_object_storage


settings = get_settings()
Base.metadata.create_all(bind=engine)


def ensure_session_columns() -> None:
    inspector = inspect(engine)
    session_columns = {column["name"] for column in inspector.get_columns("sessions")}
    statements: list[str] = []
    if "mode" not in session_columns:
        statements.append("ALTER TABLE sessions ADD COLUMN mode VARCHAR(32) DEFAULT 'general'")
    if "intake" not in session_columns:
        statements.append("ALTER TABLE sessions ADD COLUMN intake JSON")
    if "attachment_ids" not in session_columns:
        statements.append("ALTER TABLE sessions ADD COLUMN attachment_ids JSON")
    if "observation" not in session_columns:
        statements.append("ALTER TABLE sessions ADD COLUMN observation JSON")
    if not statements:
        session_statements: list[str] = []
    else:
        session_statements = statements
    attachment_tables = set(inspector.get_table_names())
    if "attachments" not in attachment_tables:
        Base.metadata.tables["attachments"].create(bind=engine)
    with engine.begin() as conn:
        for statement in session_statements:
            conn.execute(text(statement))


ensure_session_columns()

app = FastAPI(title=settings.app_name)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(router, prefix="/api")


@app.get("/health")
def health() -> dict[str, str]:
    storage = get_object_storage()
    return {
        "status": "ok" if storage.healthcheck() else "degraded",
        "database": engine.url.get_backend_name(),
        "object_storage": storage.backend,
    }
