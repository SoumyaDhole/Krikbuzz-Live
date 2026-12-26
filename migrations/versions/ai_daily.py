"""Maintain UTC totals inside the transaction that changes the usage ledger."""

from alembic import op

revision = "ai_daily"
down_revision = "alerts"


def upgrade():
    op.execute("lock table usage_log in share row exclusive mode")
    op.execute(
        "alter table usage_log add column request_id bigint generated always as identity unique"
    )
    op.execute("""alter table usage_log add column charged double precision generated always as
        (coalesce(neurons, input*.001542 + output*.010158)) stored""")
    op.execute("""create table ai_daily(
        day date primary key,
        total double precision not null,
        interactive double precision not null)""")
    op.execute("""insert into ai_daily
        select (at at time zone 'UTC')::date, sum(charged),
        coalesce(sum(charged) filter(where kind!='ball'),0)
        from usage_log group by 1""")
    op.execute("""create function roll_ai_usage() returns trigger language plpgsql as $$
        declare
            charge double precision;
        begin
            if tg_op='INSERT' then
                charge:=new.charged;
            else
                charge:=new.charged-old.charged;
            end if;
            insert into ai_daily values(
                (new.at at time zone 'UTC')::date, charge,
                case when new.kind='ball' then 0 else charge end)
            on conflict(day) do update set total=ai_daily.total+excluded.total,
                interactive=ai_daily.interactive+excluded.interactive;
            return null;
        end; $$""")
    op.execute("""create trigger roll_daily after insert or update of neurons,input,output
        on usage_log for each row execute function roll_ai_usage()""")
