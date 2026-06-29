// Mirror of vizz_api/queue/models.py — keep in lockstep.
import { z } from "zod";
import { SceneIRv1 } from "../remotion/types";

export const STREAM_RENDER = "vizz:render";
export const GROUP_REMOTION = "vizz-workers-remotion";
export const PROTOCOL_VERSION = 1;

export const RenderQuality = z.enum(["preview", "final"]);
export type RenderQuality = z.infer<typeof RenderQuality>;

export const RenderJob = z.object({
  protocol_version: z.literal(1),
  job_id: z.string().uuid(),
  generation_id: z.string().uuid(),
  project_id: z.string().uuid(),
  engine: z.enum(["remotion", "manim", "mermaid"]),
  quality: RenderQuality,
  scene_ir: SceneIRv1,
  scene_ir_version: z.number().int(),
  enqueued_at: z.string(),
  dry_run: z.boolean().default(false),
});
export type RenderJob = z.infer<typeof RenderJob>;
