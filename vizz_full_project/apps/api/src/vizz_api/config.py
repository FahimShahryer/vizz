"""Application settings loaded from environment variables.

Uses pydantic-settings so values are validated at startup and typed.
Env vars are populated by docker-compose from the project's .env file.
"""

from __future__ import annotations

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=None,
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # LLM
    openai_api_key: str
    vizz_llm_model: str = "gpt-5.4"
    vizz_llm_model_mini: str = "gpt-5.4-mini"

    # Database
    database_url: str

    # Redis
    redis_url: str

    # CORS — comma-separated list in env; parsed to list[str] below
    cors_origins: str = "http://localhost:3000,http://localhost"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    # API port (informational; binding is done by the container CMD)
    api_port: int = 8000

    # S3 / MinIO — used by future steps but read here so /health can validate config
    s3_endpoint_url: str = Field(default="http://minio:9000")
    s3_region: str = Field(default="us-east-1")
    s3_access_key: str = Field(default="vizz")
    s3_secret_key: str = Field(default="vizz")
    minio_renders_bucket: str = Field(default="vizz-renders")
    minio_assets_bucket: str = Field(default="vizz-assets")

    # Dev-only routes (/dev/*). Disabled in production by env override.
    vizz_enable_dev: bool = True


settings = Settings()  # type: ignore[call-arg]
