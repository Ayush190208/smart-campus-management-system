
import os
from dotenv import load_dotenv

from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base

# Load environment variables from the .env file
load_dotenv()

# Read the database connection URL
DATABASE_URL = os.getenv("DATABASE_URL")

# Check whether the connection URL exists
if not DATABASE_URL:
    raise ValueError("DATABASE_URL is missing. Check your .env file.")

# Create the SQLAlchemy database engine
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True
)

# Create a database session factory
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# Base class for all database models
Base = declarative_base()


# Function to test the database connection
def test_database_connection():
    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1"))
        print("Database connection successful:", result.scalar())

# Dependency for database sessions
def get_db():

    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()
