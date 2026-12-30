"""One-shot migration helper: copy existing SQLite data into the configured PostgreSQL database."""
import hashlib
import sqlite3
from pathlib import Path
from sqlalchemy import text
from sqlalchemy.orm import Session
from .main import (
    ROOT,
    DATA,
    engine,
    DB_URL,
    Institution,
    FacilityID,
    User,
    Mobile,
    LoginSession,
    Challenge,
    Slot,
    Appointment,
    Record,
    Grant,
    Item,
    Audit,
    Rate,
    Inquiry,
    GENESIS_HASH,
)


TABLE_ORDER = [
    ("institutions", Institution),
    ("facility_ids", FacilityID),
    ("users", User),
    ("mobile_logins", Mobile),
    ("sessions", LoginSession),
    ("challenges", Challenge),
    ("slots", Slot),
    ("appointments", Appointment),
    ("records", Record),
    ("grants", Grant),
    ("items", Item),
    ("audit", Audit),
    ("rates", Rate),
    ("inquiries", Inquiry),
]


def _audit_hash(prev: str, row: dict) -> str:
    raw = "|".join(
        str(x)
        for x in (
            prev,
            row.get("created"),
            row.get("actor"),
            row.get("action"),
            row.get("subject"),
            row.get("outcome"),
        )
    )
    return hashlib.sha256(raw.encode()).hexdigest()


def migrate(sqlite_path: Path | None = None):
    sqlite_path = sqlite_path or (DATA / "medshield.db")
    if not DB_URL.startswith("postgresql"):
        raise SystemExit(f"DATABASE_URL must point to PostgreSQL, got: {DB_URL[:30]}...")
    if not sqlite_path.exists():
        print(f"No SQLite database found at {sqlite_path}; nothing to migrate.")
        return

    src = sqlite3.connect(str(sqlite_path))
    src.row_factory = sqlite3.Row
    existing_tables = {
        r[0]
        for r in src.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
    }

    with Session(engine) as s:
        if s.execute(text("SELECT COUNT(*) FROM users")).scalar() > 0:
            print("PostgreSQL already has user rows; skipping copy to avoid duplicates.")
            return

        total = 0
        for table_name, model in TABLE_ORDER:
            if table_name not in existing_tables:
                continue
            rows = [dict(r) for r in src.execute(f'SELECT * FROM "{table_name}"').fetchall()]
            if not rows:
                continue
            valid_cols = {c.name for c in model.__table__.columns}
            prev_hash = GENESIS_HASH
            for row in rows:
                clean = {k: v for k, v in row.items() if k in valid_cols}
                if table_name == "audit" and not clean.get("hash"):
                    clean["prev_hash"] = prev_hash
                    clean["hash"] = _audit_hash(prev_hash, clean)
                    prev_hash = clean["hash"]
                s.execute(model.__table__.insert().values(**clean))
                total += 1
            print(f"Migrated {len(rows)} rows into {table_name}")

        s.commit()

        # Advance PostgreSQL sequences so future inserts never collide with migrated IDs.
        for table_name, model in TABLE_ORDER:
            if "id" in model.__table__.columns and model.__table__.columns["id"].type.python_type is int:
                s.execute(
                    text(
                        f"""
                        SELECT setval(
                            pg_get_serial_sequence('{table_name}', 'id'),
                            COALESCE((SELECT MAX(id) FROM {table_name}), 1),
                            (SELECT COUNT(*) > 0 FROM {table_name})
                        )
                        """
                    )
                )
        s.commit()
        print(f"Migration complete ({total} total rows copied to PostgreSQL).")
    src.close()


if __name__ == "__main__":
    migrate()
