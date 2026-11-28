from logging.config import fileConfig

from sqlalchemy import engine_from_config
from sqlalchemy import pool

from alembic import context

import os
import sys
from pathlib import Path

from dotenv import load_dotenv

# =====================================
# Add Backend Folder to Python Path
# =====================================

BACKEND_DIR = Path(__file__).resolve().parent.parent

sys.path.append(str(BACKEND_DIR))


# =====================================
# Load Environment Variables
# =====================================

ENV_FILE = BACKEND_DIR / ".env"

load_dotenv(dotenv_path=ENV_FILE)

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is not set in .env file")


# =====================================
# Import Database Base and Models
# =====================================

from database import Base

import models


# =====================================
# Alembic Configuration
# =====================================

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Use SQLAlchemy models metadata
target_metadata = Base.metadata

# Use DATABASE_URL from .env
config.set_main_option(
    "sqlalchemy.url",
    DATABASE_URL.replace("%", "%%")
)


# =====================================
# Offline Migration
# =====================================

def run_migrations_offline() -> None:

    url = DATABASE_URL

    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True
    )

    with context.begin_transaction():
        context.run_migrations()


# =====================================
# Online Migration
# =====================================

def run_migrations_online() -> None:

    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:

        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True
        )

        with context.begin_transaction():
            context.run_migrations()


# =====================================
# Run Migrations
# =====================================

if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()