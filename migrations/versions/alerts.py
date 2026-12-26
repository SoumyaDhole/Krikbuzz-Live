from alembic import op

revision = "alerts"
down_revision = "usage"


def upgrade():
    op.execute("""create table wicket_alerts(
        endpoint text primary key,
        fan int not null references fans,
        keys jsonb not null,
        expires timestamptz not null)""")
    op.execute("create index fan_alerts on wicket_alerts(fan)")
