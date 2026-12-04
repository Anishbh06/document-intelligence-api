"""Drop the column-level UNIQUE on documents.content_hash

0002 only dropped the unique index. The UNIQUE written inline in the CREATE TABLE
made a separate constraint (documents_content_hash_key), so a second user uploading
the same PDF still hit a duplicate key error.
"""
from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_content_hash_key")


def downgrade() -> None:
    pass
