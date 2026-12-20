from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    GEMINI_API_KEY: str
    DATABASE_URL: str
    REDIS_URL: str = "redis://localhost:6379/0"
    MAX_UPLOAD_SIZE_MB: int = 50
    RATE_LIMIT_REQUESTS: int = 60
    RATE_LIMIT_WINDOW_SECONDS: int = 60
    LOG_LEVEL: str = "INFO"
    APP_ENV: str = "development"
    SECRET_KEY: str = "changeme"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60
    # Redis cache for /query answers (fails open: if Redis is down, queries still work)
    QUERY_CACHE_ENABLED: bool = True
    QUERY_CACHE_TTL_SECONDS: int = 3600
    # Run document processing in a thread inside the API instead of a Celery
    # worker. Used for the free hosted demo, where no worker or Redis is available.
    INLINE_TASKS: bool = False

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()