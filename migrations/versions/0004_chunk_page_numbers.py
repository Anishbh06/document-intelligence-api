"""Store the PDF page range of every chunk, so citations can say which page"""
from alembic import op

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # IF NOT EXISTS: app startup also runs create_all, which may have made the columns.
    op.execute("ALTER TABLE document_chunks ADD COLUMN IF NOT EXISTS page_start INTEGER")
    op.execute("ALTER TABLE document_chunks ADD COLUMN IF NOT EXISTS page_end INTEGER")


def downgrade() -> None:
    op.drop_column("document_chunks", "page_end")
    op.drop_column("document_chunks", "page_start")
