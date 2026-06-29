import fs from "node:fs";
import path from "node:path";

import Redis from "ioredis";

import { config } from "./config";
import { StreamConsumer } from "./consumer";
import { markDone, markFailed, markRendering } from "./db";
import { GROUP_MERMAID, MermaidIRv1, RenderJob, STREAM_RENDER } from "./queue";
import { renderMermaid } from "./render";
import { uploadDiagram } from "./storage";

let redisRef: Redis | null = null;

async function publishEvent(
  generationId: string,
  kind: string,
  data: Record<string, unknown>,
): Promise<void> {
  if (!redisRef) return;
  const payload = JSON.stringify({
    kind, ts: new Date().toISOString(), data,
  });
  try {
    await redisRef.publish(`vizz:events:${generationId}`, payload);
  } catch (err) {
    console.warn(`publishEvent failed gen=${generationId}:`, err);
  }
}

async function handleJob(job: RenderJob): Promise<void> {
  if (job.engine !== "mermaid") {
    console.info(`skip non-mermaid job (engine=${job.engine})`);
    return;
  }
  if (job.dry_run) {
    console.info(
      `dry-run: would render mermaid gen=${job.generation_id} quality=${job.quality}`,
    );
    return;
  }

  // Validate the IR specifically as Mermaid
  let ir: MermaidIRv1;
  try {
    ir = MermaidIRv1.parse(job.scene_ir);
  } catch (err) {
    const msg = `Invalid Mermaid IR: ${(err as Error).message}`;
    console.error(msg);
    await markFailed(job.generation_id, msg);
    await publishEvent(job.generation_id, "render_failed", {
      engine: "mermaid", error: msg,
    });
    return; // ack — bad IR isn't retryable
  }

  await markRendering(job.generation_id);
  await publishEvent(job.generation_id, "render_started", {
    engine: "mermaid", quality: job.quality,
  });
  try {
    const pngPath = await renderMermaid(ir, job.quality);
    const url = await uploadDiagram(pngPath, job.generation_id, job.quality);
    await markDone(job.generation_id, job.quality, url);
    await publishEvent(job.generation_id, "render_done", {
      engine: "mermaid", quality: job.quality, url,
    });
    try {
      fs.unlinkSync(pngPath);
      fs.rmdirSync(path.dirname(pngPath));
    } catch {
      /* ignore */
    }
    console.info(`render+upload done gen=${job.generation_id} url=${url}`);
  } catch (err) {
    const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    console.error(`render failed gen=${job.generation_id}:`, err);
    await markFailed(job.generation_id, msg);
    await publishEvent(job.generation_id, "render_failed", {
      engine: "mermaid", error: msg,
    });
    throw err;
  }
}

async function main(): Promise<void> {
  const redis = new Redis(config.redisUrl, { maxRetriesPerRequest: null });
  redisRef = redis;
  const consumer = new StreamConsumer(
    redis, STREAM_RENDER, GROUP_MERMAID, config.consumerName,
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
  }
}

void main();
