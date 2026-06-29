# Vizz VPS deploy guide

End-to-end steps for shipping Vizz to your VPS. Assumes you already
have:

- A VPS (Ubuntu / Debian, **≥ 8 GB RAM, ≥ 80 GB disk** — Manim + LaTeX +
  Chromium are heavy).
- A domain you control with the ability to add an `A` record.
- SSH access as a sudo-capable user.

## 1. Install Docker

```bash
ssh root@your.vps.ip
curl -fsSL https://get.docker.com | sh
usermod -aG docker $USER     # if running as non-root
```

Log out and back in so the group change takes effect.

## 2. Point DNS at the VPS

Add an **A record** for your domain (e.g. `vizz.example.com`) → VPS IP.
Wait for it to propagate (`dig vizz.example.com`).

## 3. Clone the repo

```bash
mkdir -p /opt && cd /opt
git clone <YOUR_REPO_URL> vizz
cd vizz/vizz_full_project
```

## 4. Configure production env

Copy the template and edit:

```bash
cp .env.example .env
nano .env
```

Set at minimum:

| Variable | Example |
| --- | --- |
| `OPENAI_API_KEY` | `sk-…` |
| `POSTGRES_PASSWORD` | a strong random password |
| `MINIO_ROOT_PASSWORD` | a strong random password |
| `S3_SECRET_KEY` | must match `MINIO_ROOT_PASSWORD` |
| `VIZZ_DOMAIN` | `vizz.example.com` |
| `VIZZ_PUBLIC_ORIGIN` | `https://vizz.example.com` |
| `ACME_EMAIL` | your email — Let's Encrypt uses it |
| `CORS_ORIGINS` | `https://vizz.example.com` |

Update `DATABASE_URL` so the password matches:

```
DATABASE_URL=postgresql+asyncpg://vizz:<your-password>@postgres:5432/vizz
```

## 5. First boot

```bash
# Pull base images + build app images
docker compose -f docker-compose.yml -f docker-compose.prod.yml build

# Bring up infra first so migrations have a DB
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d \
    postgres redis minio minio-init caddy

# Apply migrations + seed
docker compose -f docker-compose.yml -f docker-compose.prod.yml run --rm \
    api alembic upgrade head
docker compose -f docker-compose.yml -f docker-compose.prod.yml run --rm \
    api python -m vizz_api.scripts.seed

# Bring up everything else
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

Within a minute, `https://<your-domain>/healthz` should return
`vizz caddy ok` and the front-end should serve over real TLS.

## 6. Verify

```bash
# API + DB + Redis reachable
curl https://vizz.example.com/api/health
# {"db":"ok","redis":"ok","status":"ok"}

# Front-end serves
curl -s https://vizz.example.com/ | head -3

# Generate a tiny piece to prove the agent + worker flow
curl -X POST https://vizz.example.com/api/generations \
     -H "Content-Type: application/json" \
     -d '{"story":"In 3 scenes: try, fail, try again.","persona":"social_creator","aspect_ratio":"1:1"}'
```

Visit your domain in a browser; pick a persona; submit a story; watch
the preview render live.

## 7. Backups (cron)

```bash
sudo cp infra/scripts/backup-pg.sh /usr/local/bin/vizz-pg-backup
sudo cp infra/scripts/backup-minio.sh /usr/local/bin/vizz-minio-backup
sudo chmod +x /usr/local/bin/vizz-{pg,minio}-backup

crontab -e
# Daily DB dump at 02:00 UTC; weekly MinIO mirror Sun 03:00 UTC
0 2 * * *  cd /opt/vizz/vizz_full_project && /usr/local/bin/vizz-pg-backup
0 3 * * 0  cd /opt/vizz/vizz_full_project && /usr/local/bin/vizz-minio-backup
```

Backups go to `/opt/vizz/vizz_full_project/backups/` by default —
ship them off-box (rclone to S3 / B2 / R2 / Drive) for real safety.

## 8. Upgrades

```bash
cd /opt/vizz
git pull
cd vizz_full_project
docker compose -f docker-compose.yml -f docker-compose.prod.yml build
docker compose -f docker-compose.yml -f docker-compose.prod.yml run --rm \
    api alembic upgrade head
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

## 9. Common ops

```bash
# Tail everything
docker compose logs -f --tail=100

# Tail just the agent
docker compose logs -f api

# Open psql in the running DB
docker compose exec postgres psql -U vizz -d vizz

# Restart a single service
docker compose restart api
```

## 10. Known production checklist

- [ ] `.env` is `chmod 600` and not in git
- [ ] DNS A record points to the VPS
- [ ] First HTTPS cert provisioned (check `docker compose logs caddy`)
- [ ] DB backup cron added
- [ ] Off-box copy of backups working
- [ ] Resource limits in `docker-compose.prod.yml` match VPS spec
- [ ] `/api/dev/*` endpoints are disabled (handled by `VIZZ_ENABLE_DEV=false`
      — verify the agent still works without them)
- [ ] OpenAI key rotated after the laptop dev session that exposed it
