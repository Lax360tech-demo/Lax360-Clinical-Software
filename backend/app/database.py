from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy.pool import NullPool
from .config import DATABASE_URL


def normalize_database_url(url: str) -> str:
    """Normalize Supabase/Postgres URLs to use psycopg v3 driver."""
    if not url:
        return url
    if url.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://"):]
    elif url.startswith("postgresql://") and "+psycopg" not in url and "+psycopg2" not in url:
        url = "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


NORMALIZED_URL = normalize_database_url(DATABASE_URL)
IS_SQLITE = NORMALIZED_URL.startswith("sqlite")
IS_POOLER = ":6543" in NORMALIZED_URL or "pooler.supabase.com" in NORMALIZED_URL

engine_kwargs = {"future": True}

if IS_SQLITE:
    engine_kwargs["connect_args"] = {"check_same_thread": False}
else:
    connect_args = {}
    if "supabase.co" in NORMALIZED_URL or "supabase.com" in NORMALIZED_URL:
        if "sslmode=" not in NORMALIZED_URL:
            connect_args["sslmode"] = "require"
    if IS_POOLER:
        # Supavisor transaction pooler works best with NullPool and no prepared statements
        engine_kwargs["poolclass"] = NullPool
        connect_args["prepare_threshold"] = None
    else:
        engine_kwargs["pool_pre_ping"] = True
    if connect_args:
        engine_kwargs["connect_args"] = connect_args

engine = create_engine(NORMALIZED_URL, **engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
