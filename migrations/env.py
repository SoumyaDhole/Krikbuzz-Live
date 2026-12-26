import os
from alembic import context
from sqlalchemy import create_engine

url = os.getenv("DATABASE_URL", "postgresql:///krikbuzz").replace(
    "postgresql://", "postgresql+psycopg://"
)
with create_engine(url).begin() as db:
    context.configure(connection=db)
    context.run_migrations()
