"""Add v2 features: audit hash chain, consent scoping, lockout, verification notes, integrity tracking.
Revision ID: 0003
Revises: 0002
"""
from alembic import op
import sqlalchemy as sa

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table("users") as b:
        b.add_column(sa.Column("failed_logins", sa.Integer(), nullable=False, server_default="0"))
        b.add_column(sa.Column("locked_until", sa.Integer(), nullable=False, server_default="0"))
        b.add_column(sa.Column("status_note", sa.String(length=300), nullable=False, server_default=""))

    with op.batch_alter_table("audit") as b:
        b.add_column(sa.Column("prev_hash", sa.String(length=64), nullable=False, server_default=""))
        b.add_column(sa.Column("hash", sa.String(length=64), nullable=False, server_default=""))

    with op.batch_alter_table("grants") as b:
        b.add_column(sa.Column("document_ids", sa.Text(), nullable=False, server_default="[]"))
        b.add_column(sa.Column("categories", sa.Text(), nullable=False, server_default="[]"))
        b.add_column(sa.Column("report_title", sa.String(length=200), nullable=False, server_default=""))
        b.add_column(sa.Column("initiated_by", sa.String(length=20), nullable=False, server_default="provider"))

    with op.batch_alter_table("records") as b:
        b.add_column(sa.Column("integrity_ok", sa.Integer(), nullable=False, server_default="1"))
        b.add_column(sa.Column("last_verified_at", sa.Integer(), nullable=False, server_default="0"))

    with op.batch_alter_table("appointments") as b:
        b.add_column(sa.Column("note", sa.String(length=300), nullable=False, server_default=""))


def downgrade():
    with op.batch_alter_table("appointments") as b:
        b.drop_column("note")
    with op.batch_alter_table("records") as b:
        b.drop_column("last_verified_at")
        b.drop_column("integrity_ok")
    with op.batch_alter_table("grants") as b:
        b.drop_column("initiated_by")
        b.drop_column("report_title")
        b.drop_column("categories")
        b.drop_column("document_ids")
    with op.batch_alter_table("audit") as b:
        b.drop_column("hash")
        b.drop_column("prev_hash")
    with op.batch_alter_table("users") as b:
        b.drop_column("status_note")
        b.drop_column("locked_until")
        b.drop_column("failed_logins")
