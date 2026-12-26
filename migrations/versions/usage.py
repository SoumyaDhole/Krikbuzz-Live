from alembic import op

revision = "usage"
down_revision = "initial"


def upgrade():
    op.execute("alter table usage_log add column neurons double precision")
    op.execute("create index recent_chat on messages(fan,created)")
    op.execute(
        "create index completed_innings on balls(match,seq desc) where data->>'end'='true'"
    )
