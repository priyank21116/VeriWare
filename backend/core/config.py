from pydantic_settings import BaseSettings
import os

class Settings(BaseSettings):
    SECRET_KEY: str = "warehouse-secret-key-change-in-prod-2024"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480  # 8 hours
    DATABASE_URL: str = "sqlite+aiosqlite:///./warehouse.db"
    UPLOAD_DIR: str = "./uploads"
    MAX_CSV_CHUNK: int = 10_000  # rows per chunk for bulk insert

    class Config:
        env_file = ".env"

settings = Settings()
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
