// Thin pg helper for generation status updates.
// Same role as the Python worker's db.py — keep them in sync.
import pg from "pg";
import { config } from "./config";

const asyncpgToPlain = (dsn: string): string =>
  dsn.startsWith("postgresql+asyncpg://")
    ? dsn.replace("postgresql+asyncpg://", "postgresql://")
    : dsn;

const client = (): pg.Client =>
  new pg.Client({ connectionString: asyncpgToPlain(config.databaseUrl) });

export async function markRendering(generationId: string): Promise<void> {
  const c = client();
  await c.connect();
  try {
    await c.query(
      `UPDATE generations
          SET status = 'rendering',
              error_message = NULL,
              updated_at = NOW()
        WHERE id = $1`,
      [generationId],
    );
  } finally {
    await c.end();
  }
}

export async function markDone(
  generationId: string,
  quality: "preview" | "final",
  url: string,
  gifUrl?: string | null,
): Promise<void> {
  const urlCol = quality === "preview" ? "preview_url" : "final_url";
  const gifCol = quality === "preview" ? "preview_gif_url" : "final_gif_url";
  const c = client();
  await c.connect();
  try {
    if (gifUrl) {
      await c.query(
        `UPDATE generations
            SET ${urlCol} = $1,
                ${gifCol} = $2,
                status = 'done',
                error_message = NULL,
                updated_at = NOW()
          WHERE id = $3`,
        [url, gifUrl, generationId],
      );
    } else {
      await c.query(
        `UPDATE generations
            SET ${urlCol} = $1,
                status = 'done',
                error_message = NULL,
                updated_at = NOW()
          WHERE id = $2`,
        [url, generationId],
      );
    }
  } finally {
    await c.end();
  }
}

export async function markFailed(
  generationId: string,
  errorMessage: string,
): Promise<void> {
  const c = client();
  await c.connect();
  try {
    await c.query(
      `UPDATE generations
          SET status = 'failed',
              error_message = $1,
              updated_at = NOW()
        WHERE id = $2`,
      [errorMessage.slice(0, 4000), generationId],
    );
  } finally {
    await c.end();
  }
}
