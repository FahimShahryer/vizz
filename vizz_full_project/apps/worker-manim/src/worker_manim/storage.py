"""MinIO / S3 upload via boto3."""

from __future__ import annotations

import logging
from pathlib import Path

import boto3
from botocore.client import Config

from worker_manim.config import settings

logger = logging.getLogger("vizz.worker.storage")


def _client() -> "boto3.client":  # type: ignore[name-defined]
    return boto3.client(
        "s3",
        endpoint_url=settings.s3_endpoint_url,
        aws_access_key_id=settings.s3_access_key,
        aws_secret_access_key=settings.s3_secret_key,
        region_name=settings.s3_region,
        config=Config(signature_version="s3v4"),
    )


def upload_render(
    *,
    local_path: Path,
    generation_id: str,
    quality: str,
) -> str:
    """Upload an MP4 to the renders bucket and return the public URL."""
    bucket = settings.minio_renders_bucket
    key = f"renders/{generation_id}/{quality}.mp4"
    client = _client()
    client.upload_file(
        Filename=str(local_path),
        Bucket=bucket,
        Key=key,
        ExtraArgs={"ContentType": "video/mp4"},
    )
    url = f"{settings.s3_public_url}/{bucket}/{key}"
    logger.info("storage: uploaded mp4 gen=%s -> %s", generation_id, url)
    return url


def upload_gif(
    *,
    local_path: Path,
    generation_id: str,
    quality: str,
) -> str:
    """Upload a GIF alongside its sibling MP4."""
    bucket = settings.minio_renders_bucket
    key = f"renders/{generation_id}/{quality}.gif"
    client = _client()
    client.upload_file(
        Filename=str(local_path),
        Bucket=bucket,
        Key=key,
        ExtraArgs={"ContentType": "image/gif"},
    )
    url = f"{settings.s3_public_url}/{bucket}/{key}"
    logger.info("storage: uploaded gif gen=%s -> %s", generation_id, url)
    return url
