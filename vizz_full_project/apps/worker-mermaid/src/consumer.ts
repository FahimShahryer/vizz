// Same Redis Streams consumer pattern as worker-remotion / worker-manim.
import type { Redis } from "ioredis";
import { RenderJob } from "./queue";

type Handler = (job: RenderJob) => Promise<void>;

export class StreamConsumer {
  constructor(
    private redis: Redis,
    private stream: string,
    private group: string,
    private consumerName: string,
    private blockMs = 5000,
    private batch = 1,
  ) {}

  async ensureGroup(): Promise<void> {
    try {
      await this.redis.xgroup(
        "CREATE", this.stream, this.group, "$", "MKSTREAM",
      );
      console.info(`queue: created group=${this.group} on stream=${this.stream}`);
    } catch (err) {
      const msg = (err as Error).message;
      if (msg.includes("BUSYGROUP")) {
        console.info(`queue: group=${this.group} already exists on ${this.stream}`);
      } else {
        throw err;
      }
    }
  }

  async run(handler: Handler): Promise<void> {
    await this.ensureGroup();
    console.info(
      `consumer: starting loop name=${this.consumerName} group=${this.group}`,
    );
    while (true) {
      let resp: [string, [string, string[]][]][] | null | undefined;
      try {
        resp = (await this.redis.xreadgroup(
          "GROUP", this.group, this.consumerName,
          "COUNT", this.batch,
          "BLOCK", this.blockMs,
          "STREAMS", this.stream, ">",
        )) as typeof resp;
      } catch (err) {
        const msg = (err as Error).message;
        if (msg.toLowerCase().includes("connection is closed")) {
          console.info("consumer: redis closed, exiting loop");
          return;
        }
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }
      if (!resp) continue;
      for (const [, items] of resp) {
        for (const [msgId, fields] of items) {
          const idx = fields.indexOf("payload");
          if (idx === -1 || idx + 1 >= fields.length) {
            await this.redis.xack(this.stream, this.group, msgId);
            continue;
          }
          const payload = fields[idx + 1] as string;
          let job: RenderJob;
          try {
            job = RenderJob.parse(JSON.parse(payload));
          } catch (err) {
            console.error(`consumer: invalid envelope msg=${msgId}:`, err);
            await this.redis.xack(this.stream, this.group, msgId);
            continue;
          }
          try {
            await handler(job);
            await this.redis.xack(this.stream, this.group, msgId);
            console.info(`consumer: handled+ack msg=${msgId} job=${job.job_id}`);
          } catch (err) {
            console.error(
              `consumer: handler failed msg=${msgId} job=${job.job_id}:`, err,
            );
          }
        }
      }
    }
  }
}
