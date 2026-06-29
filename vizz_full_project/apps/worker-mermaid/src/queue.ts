// Mirror of vizz_api/queue/models.py + new MermaidIRv1 shape.
import { z } from "zod";

export const STREAM_RENDER = "vizz:render";
export const GROUP_MERMAID = "vizz-workers-mermaid";

export const MermaidIRv1 = z.object({
  kind: z.literal("mermaid"),
  version: z.literal(1),
  title: z.string().min(1),
  mermaid: z.string().min(8),
  theme: z.enum(["default", "dark", "forest", "neutral", "base"]),
  background: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
});
export type MermaidIRv1 = z.infer<typeof MermaidIRv1>;

export const RenderJob = z.object({
  protocol_version: z.literal(1),
  job_id: z.string().uuid(),
  generation_id: z.string().uuid(),
  project_id: z.string().uuid(),
  engine: z.enum(["remotion", "manim", "mermaid"]),
  quality: z.enum(["preview", "final"]),
  // We accept any object shape here and pick the right schema after
  // we know `engine`.
  scene_ir: z.record(z.unknown()),
  scene_ir_version: z.number().int(),
  enqueued_at: z.string(),
  dry_run: z.boolean().default(false),
});
export type RenderJob = z.infer<typeof RenderJob>;
