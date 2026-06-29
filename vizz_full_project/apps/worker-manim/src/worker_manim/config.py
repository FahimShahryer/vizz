"""Worker config from environment variables."""

from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(case_sensitive=False, extra="ignore")

    redis_url: str
    database_url: str

    # MinIO / S3 — used by the upload step
    s3_endpoint_url: str = "http://minio:9000"
    s3_access_key: str = "vizz"
    s3_secret_key: str = "vizz"
    s3_region: str = "us-east-1"
    minio_renders_bucket: str = "vizz-renders"
    s3_public_url: str = "http://localhost:9000"

    # Consumer identity — unique per replica; set via env in compose.
    worker_consumer_name: str = "worker-manim-1"


settings = Settings()  # type: ignore[call-arg]
