import { notFound } from "next/navigation";
import { Brand } from "@/components/Brand";
import { PreviewPane } from "@/components/PreviewPane";

// Server-side initial fetch hits the API through the docker-internal
// service name (`api:8000`) — the browser then takes over via SSE
// using same-origin /api/* (Caddy proxies it).
const SERVER_API_BASE = process.env.SERVER_API_BASE ?? "http://api:8000";

async function fetchInitial(id: string) {
  const resp = await fetch(`${SERVER_API_BASE}/generations/${id}`, {
    cache: "no-store",
  });
  if (resp.status === 404) return null;
  if (!resp.ok) throw new Error(`api ${resp.status}`);
  return resp.json() as Promise<{
    id: string;
    project_id: string;
    engine: string;
    status: string;
    scene_ir_version: number;
    scene_ir: Record<string, unknown> | null;
    preview_url: string | null;
    final_url: string | null;
    error_message: string | null;
  }>;
}

export default async function GenerationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const row = await fetchInitial(id);
  if (!row) return notFound();

  const aspect = (row.scene_ir?.aspect_ratio as string | undefined) ?? "16:9";
  const title = (row.scene_ir?.title as string | undefined) ?? "Untitled";
  const isMermaid = row.engine === "mermaid";

  return (
    <div className="mx-auto max-w-6xl px-6 md:px-8 py-10 md:py-14">
      <header className="flex items-center justify-between">
        <Brand size="sm" />
        <a
          href="/create"
          className="text-sm text-fg-muted hover:text-fg transition-colors duration-200"
        >
          + New generation
        </a>
      </header>

      <section className="mt-12 md:mt-14">
        <div className="text-xs uppercase tracking-[0.18em] text-accent">
          {isMermaid ? "Diagram" : "Generation"}
        </div>
        <h1 className="mt-2 font-display text-3xl md:text-4xl font-semibold tracking-tight leading-tight">
          {title}
        </h1>
        <p className="mt-2 text-sm text-fg-muted">
          Engine: <span className="text-fg">{row.engine}</span>
          {!isMermaid && (
            <>
              {" "}· Aspect: <span className="text-fg">{aspect}</span>
            </>
          )}
          {" "}· ID: <code className="text-fg-faint">{id.slice(0, 8)}</code>
        </p>
      </section>

      <section className="mt-10 md:mt-12">
        <PreviewPane
          generationId={id}
          projectId={row.project_id}
          initialStatus={row.status}
          initialUrl={row.preview_url ?? row.final_url}
          initialFinalUrl={row.final_url}
          initialPreviewGifUrl={(row as { preview_gif_url?: string | null }).preview_gif_url ?? null}
          initialFinalGifUrl={(row as { final_gif_url?: string | null }).final_gif_url ?? null}
          initialAspect={aspect}
          engine={row.engine}
          initialHistoryDepth={(row as { history_depth?: number }).history_depth ?? 0}
        />
      </section>
    </div>
  );
}
