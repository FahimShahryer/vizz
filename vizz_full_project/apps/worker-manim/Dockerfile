# ──────────────────────────────────────────────────────────────
# Vizz Manim Worker — real renderer.
#
# Base image (manimcommunity/manim) lacks ffmpeg and ships only a
# minimal TeX. We install both, plus our Python deps, then drop in
# the worker source.
# ──────────────────────────────────────────────────────────────

FROM manimcommunity/manim:stable

USER root

# ffmpeg for video encoding (manim outputs frames + invokes ffmpeg)
# + a richer TeX so most math/text rendering works out of the box
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
        ffmpeg \
        texlive-latex-extra \
        texlive-fonts-extra \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Worker deps. manim itself is already installed in the base image,
# so we only add what we add on top.
COPY pyproject.toml /app/pyproject.toml
RUN pip install --no-cache-dir \
        "redis[hiredis]>=5.2.0" \
        "pydantic>=2.10.0" \
        "pydantic-settings>=2.7.0" \
        "boto3>=1.36.0" \
        "asyncpg>=0.30.0"

# Source
COPY src /app/src

ENV PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app/src

# Run as the manimuser baked into the base image (non-root)
USER manimuser

CMD ["python", "-m", "worker_manim.main"]
