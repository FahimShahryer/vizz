// Worker entrypoint — bundles the Remotion compositions, then loops
// on Redis Streams handling render jobs.
import fs from "node:fs";
import path from "node:path";

import Redis from "ioredis";

import { config } from "./config";
import { StreamConsumer } from "./consumer";
import { markDone, markFailed, markRendering } from "./db";
import { GROUP_REMOTION, RenderJob, STREAM_RENDER } from "./queue";
import { mp4ToGif } from "./gif";
import { renderSceneIR } from "./render";
import { uploadGif, uploadRender } from "./storage";

// Shared redis ref for publishing render-lifecycle events.
let redisRef: Redis | null = null;

async function publishEvent(
  generationId: string,
  kind: string,
  data: Record<string, unknown>,
): Promise<void> {
  if (!redisRef) return;
  const payload = JSON.stringify({
    kind,
    ts: new Date().toISOString(),
    data,
  });
  try {
    await redisRef.publish(`vizz:events:${generationId}`, payload);
  } catch (err) {
    console.warn(`publishEvent failed gen=${generationId} kind=${kind}:`, err);
  }
}

async function handleJob(job: RenderJob): Promise<void> {
  if (job.engine !== "remotion") {
    console.info(`skip non-remotion job (engine=${job.engine})`);
    return;
  }
  if (job.dry_run) {
    console.info(
      `dry-run: would render gen=${job.generation_id} quality=${job.quality} scenes=${job.scene_ir.scenes.length}`,
    );
    return;
  }

  await markRendering(job.generation_id);
  await publishEvent(job.generation_id, "render_started", {
    engine: "remotion",
    quality: job.quality,
  });
  try {
    const mp4Path = await renderSceneIR(job.scene_ir, job.quality);
    const url = await uploadRender(mp4Path, job.generation_id, job.quality);

    // Best-effort GIF: if conversion fails we still consider the render
    // successful with just the MP4.
    let gifUrl: string | null = null;
    try {
      const gifPath = await mp4ToGif(mp4Path, job.quality);
      gifUrl = await uploadGif(gifPath, job.generation_id, job.quality);
      try {
        fs.unlinkSync(gifPath);
        fs.rmdirSync(path.dirname(gifPath));
      } catch {
        /* ignore */
      }
    } catch (err) {
      console.warn(
        `gif conversion failed gen=${job.generation_id} (continuing with mp4 only):`,
        err,
      );
    }

    await markDone(job.generation_id, job.quality, url, gifUrl);
    await publishEvent(job.generation_id, "render_done", {
      engine: "remotion",
      quality: job.quality,
      url,
      gif_url: gifUrl,
    });
    try {
      fs.unlinkSync(mp4Path);
      fs.rmdirSync(path.dirname(mp4Path));
    } catch {
      /* ignore */
    }
    console.info(`render+upload done gen=${job.generation_id} url=${url} gif=${gifUrl}`);
  } catch (err) {
    const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    console.error(`render failed gen=${job.generation_id}:`, err);
    await markFailed(job.generation_id, msg);
    await publishEvent(job.generation_id, "render_failed", {
      engine: "remotion",
      error: msg,
    });
    throw err;
  }
}

async function main(): Promise<void> {
  const redis = new Redis(config.redisUrl, { maxRetriesPerRequest: null });
  redisRef = redis;
  const consumer = new StreamConsumer(
    redis, STREAM_RENDER, GROUP_REMOTION, config.consumerName,
  );

  const shutdown = (signal: NodeJS.Signals): void => {
    console.info(`worker: ${signal} received, shutting down`);
    redis.quit().catch(() => undefined);
    setTimeout(() => process.exit(0), 1500).unref();
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  try {
    await consumer.run(handleJob);
  } finally {
    await redis.quit().catch(() => undefined);
    console.info("worker: closed");
  }
}

void main();
