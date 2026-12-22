from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def _default_sqlite_url() -> str:
    api_root = Path(__file__).resolve().parents[2]
    return f"sqlite:///{(api_root / 'studio_dev.db').as_posix()}"


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=(".env", "../../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "AI Product Advertising Studio"
    app_env: str = "development"
    debug: bool = False
    api_prefix: str = "/api/v1"

    # Default to PostgreSQL in production via DATABASE_URL env var.
    # For local zero-dependency dev/testing, falls back to SQLite file.
    database_url: str = _default_sqlite_url()

    jwt_secret_key: str = "dev-only-insecure-secret-change-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440
    auth_required: bool = False
    allow_self_registration: bool = True

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    ffmpeg_path: str = ""
    media_storage_dir: str = "./storage"

    # Optional future-phase provider keys (never hardcoded)
    ai_image_provider: str = ""
    ai_video_provider: str = ""
    ai_voice_provider: str = ""
    ai_music_provider: str = ""
    comfyui_base_url: str = ""
    ollama_base_url: str = ""
    openai_api_key: str = ""
    replicate_api_token: str = ""
    elevenlabs_api_key: str = ""

    youtube_client_id: str = ""
    instagram_app_id: str = ""
    facebook_app_id: str = ""

    @field_validator("database_url", mode="before")
    @classmethod
    def _empty_db_url_fallback(cls, value: str | None) -> str:
        if not value or not str(value).strip():
            return _default_sqlite_url()
        return str(value).strip()

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_sqlite(self) -> bool:
        return self.database_url.startswith("sqlite")

    @property
    def database_dialect(self) -> str:
        if self.database_url.startswith("postgresql"):
            return "postgresql"
        if self.database_url.startswith("sqlite"):
            return "sqlite"
        return self.database_url.split(":", 1)[0]

    def validate_security_for_runtime(self) -> None:
        """Fail fast if production or strict-auth mode uses a placeholder/weak JWT secret."""
        weak_defaults = {
            "",
            "dev-only-insecure-secret-change-in-production",
            "CHANGE_ME_TO_A_LONG_RANDOM_SECRET",
        }
        is_prod = self.app_env.lower() == "production"
        if is_prod and (self.jwt_secret_key in weak_defaults or len(self.jwt_secret_key) < 32):
            raise ValueError(
                "JWT_SECRET_KEY must be set to a strong random value (32+ chars) in production."
            )
        if self.auth_required and self.jwt_secret_key in weak_defaults and is_prod:
            raise ValueError("AUTH_REQUIRED=true requires a secure JWT_SECRET_KEY.")


@lru_cache
def get_settings() -> Settings:
    return Settings()
