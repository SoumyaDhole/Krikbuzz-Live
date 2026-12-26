from pathlib import Path
from alembic import op

revision = "initial"
down_revision = None


def upgrade():
    for sql in (
        (Path(__file__).resolve().parents[2] / "schema.sql").read_text().split(";")
    ):
        if sql.strip():
            op.execute(sql)
