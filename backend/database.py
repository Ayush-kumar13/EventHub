import os
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv


# =====================================
# Load Environment Variables
# =====================================

ENV_FILE = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=ENV_FILE)

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError(
        f"DATABASE_URL is not set. Add it to {ENV_FILE} or the process environment."
    )


# =====================================
# Database Engine
# =====================================

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True
)


# =====================================
# Database Session
# =====================================

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)


# =====================================
# Base Class for Models
# =====================================

Base = declarative_base()


# =====================================
# Database Dependency
# =====================================

def get_db():
    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()
