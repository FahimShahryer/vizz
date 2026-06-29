// Mirror of vizz_api/scene_ir/v1.py. Keep in lockstep with the Python
// side — any change here is a protocol-version bump.

import { z } from "zod";

export const AspectRatio = z.enum(["1:1", "16:9", "9:16", "4:5"]);
export type AspectRatio = z.infer<typeof AspectRatio>;

export const TextRole = z.enum(["title", "subtitle", "body", "caption"]);
export type TextRole = z.infer<typeof TextRole>;

export const TextEnter = z.enum(["fade", "slide-up", "slide-down", "scale-in"]);
export type TextEnter = z.infer<typeof TextEnter>;

export const TextAlign = z.enum(["left", "center", "right"]);
export type TextAlign = z.infer<typeof TextAlign>;

export const ChangeDirection = z.enum(["up", "down", "flat", "none"]);
export type ChangeDirection = z.infer<typeof ChangeDirection>;

export const ListStyle = z.enum(["numbered", "bulleted", "checked"]);
export type ListStyle = z.infer<typeof ListStyle>;

// ─── block schemas ───────────────────────────────────────────

export const TextBlock = z.object({
  kind: z.literal("text"),
  text: z.string().min(1).max(400),
  role: TextRole.default("body"),
  enter: TextEnter.default("fade"),
  align: TextAlign.default("center"),
});
export type TextBlock = z.infer<typeof TextBlock>;

export const StatBlock = z.object({
  kind: z.literal("stat"),
  value: z.string().min(1).max(24),
  label: z.string().min(1).max(120),
  change: ChangeDirection.default("none"),
  enter: TextEnter.default("fade"),
});
export type StatBlock = z.infer<typeof StatBlock>;

export const ListItem = z.object({
  label: z.string().min(1).max(120),
  body: z.string().max(200).optional().nullable(),
});
export type ListItem = z.infer<typeof ListItem>;

export const ListBlock = z.object({
  kind: z.literal("list"),
  items: z.array(ListItem).min(1).max(6),
  style: ListStyle.default("numbered"),
});
export type ListBlock = z.infer<typeof ListBlock>;

export const QuoteBlock = z.object({
  kind: z.literal("quote"),
  text: z.string().min(1).max(400),
  attribution: z.string().max(120).optional().nullable(),
});
export type QuoteBlock = z.infer<typeof QuoteBlock>;

export const ComparisonColumn = z.object({
  title: z.string().min(1).max(60),
  items: z.array(z.string()).min(1).max(5),
});
export type ComparisonColumn = z.infer<typeof ComparisonColumn>;

export const ComparisonBlock = z.object({
  kind: z.literal("comparison"),
  left: ComparisonColumn,
  right: ComparisonColumn,
  verdict: z.string().max(200).optional().nullable(),
});
export type ComparisonBlock = z.infer<typeof ComparisonBlock>;

export const CodeBlock = z.object({
  kind: z.literal("code"),
  language: z.string().max(24).default("text"),
  source: z.string().min(1).max(1200),
});
export type CodeBlock = z.infer<typeof CodeBlock>;

export const Metric = z.object({
  value: z.string().min(1).max(24),
  label: z.string().min(1).max(60),
});
export type Metric = z.infer<typeof Metric>;

export const MetricRowBlock = z.object({
  kind: z.literal("metric_row"),
  metrics: z.array(Metric).min(2).max(4),
});
export type MetricRowBlock = z.infer<typeof MetricRowBlock>;

// Visual blocks — primary target is Manim, but Remotion needs to
// accept them too (the IR is engine-agnostic). Remotion falls back
// to a styled text rendering for both.

export const EquationBlock = z.object({
  kind: z.literal("equation"),
  tex: z.string().min(1).max(600),
  caption: z.string().max(200).optional().nullable(),
});
export type EquationBlock = z.infer<typeof EquationBlock>;

export const PlotPoint = z.object({
  x: z.number(),
  y: z.number(),
  label: z.string().max(60).optional().nullable(),
});
export type PlotPoint = z.infer<typeof PlotPoint>;

export const PlotBlock = z.object({
  kind: z.literal("plot"),
  title: z.string().max(120).optional().nullable(),
  x_label: z.string().max(40).default("x"),
  y_label: z.string().max(40).default("y"),
  curve: z.array(PlotPoint).min(2).max(200),
  highlights: z.array(PlotPoint).max(20).default([]),
});
export type PlotBlock = z.infer<typeof PlotBlock>;

export const ContentBlock = z.discriminatedUnion("kind", [
  TextBlock,
  StatBlock,
  ListBlock,
  QuoteBlock,
  ComparisonBlock,
  CodeBlock,
  MetricRowBlock,
  EquationBlock,
  PlotBlock,
]);
export type ContentBlock = z.infer<typeof ContentBlock>;

// ─── scene + document ────────────────────────────────────────

export const BackgroundSpec = z.object({
  kind: z.literal("solid").default("solid"),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .default("#0f1116"),
});
export type BackgroundSpec = z.infer<typeof BackgroundSpec>;

export const Scene = z.object({
  id: z.string().min(1).max(64),
  duration_sec: z.number().min(0.5).max(30),
  blocks: z.array(ContentBlock).min(1).max(4),
});
export type Scene = z.infer<typeof Scene>;

export const SceneIRv1 = z.object({
  version: z.literal(1),
  title: z.string().min(1).max(200),
  aspect_ratio: AspectRatio.default("16:9"),
  background: BackgroundSpec.default({ kind: "solid", color: "#0f1116" }),
  scenes: z.array(Scene).min(1).max(20),
});
export type SceneIRv1 = z.infer<typeof SceneIRv1>;

export type RenderQuality = "preview" | "final";

export const RESOLUTION_BY_ASPECT: Record<
  AspectRatio,
  Record<RenderQuality, { width: number; height: number }>
> = {
  "16:9": {
    preview: { width: 1280, height: 720 },
    final: { width: 1920, height: 1080 },
  },
  "9:16": {
    preview: { width: 720, height: 1280 },
    final: { width: 1080, height: 1920 },
  },
  "1:1": {
    preview: { width: 720, height: 720 },
    final: { width: 1080, height: 1080 },
  },
  "4:5": {
    preview: { width: 720, height: 900 },
    final: { width: 1080, height: 1350 },
  },
};

export const FONT_SIZE_BY_ROLE: Record<TextRole, number> = {
  title: 72,
  subtitle: 44,
  body: 32,
  caption: 24,
};

// Brand-aware design tokens shared across block components.
export const ACCENT = "#7C7BFF";
export const ACCENT_SOFT = "rgba(124, 123, 255, 0.18)";
export const FG = "#EDEDEF";
export const FG_MUTED = "#9098A6";
export const FG_FAINT = "#5D6068";
export const SURFACE = "rgba(255, 255, 255, 0.04)";
export const LINE = "rgba(255, 255, 255, 0.10)";
export const POSITIVE = "#3DD17B";
export const NEGATIVE = "#F2526A";

export const FONT_STACK = {
  display: '"Inter Tight", "Inter", system-ui, sans-serif',
  body: '"Inter", system-ui, sans-serif',
  serif: '"Playfair Display", "Georgia", serif',
  mono: '"JetBrains Mono", "SF Mono", "Menlo", monospace',
};
