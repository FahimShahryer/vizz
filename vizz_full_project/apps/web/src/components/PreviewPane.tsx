"use client";

import { useEffect, useState } from "react";
import {
  exportFinal,
  generationStreamUrl,
  getGeneration,
  undoGeneration,
} from "@/lib/api";
import { ChatPanel, type ChatTurn } from "./ChatPanel";

type Status = "planning" | "rendering" | "done" | "failed" | "pending" | string;

interface Props {
  generationId: string;
  projectId: string;
  initialStatus: Status;
  initialUrl: string | null;
  initialFinalUrl: string | null;
  initialPreviewGifUrl: string | null;
  initialFinalGifUrl: string | null;
  initialAspect: string | null;
  engine: string;
  initialHistoryDepth: number;
}

interface SSEEvent {
  kind: string;
  ts: string;
  data: Record<string, unknown>;
}

const ASPECT_BY_NAME: Record<string, string> = {
  "16:9": "aspect-video",
  "9:16": "aspect-[9/16]",
  "1:1": "aspect-square",
  "4:5": "aspect-[4/5]",
};

export function PreviewPane({
  generationId,
  projectId,
  initialStatus,
  initialUrl,
  initialFinalUrl,
  initialPreviewGifUrl,
  initialFinalGifUrl,
  initialAspect,
  engine,
  initialHistoryDepth,
}: Props) {
  const isDiagram = engine === "mermaid";
  const [historyDepth, setHistoryDepth] = useState(initialHistoryDepth);
  const [undoing, setUndoing] = useState(false);
  const [previewGifUrl, setPreviewGifUrl] = useState<string | null>(initialPreviewGifUrl);
  const [finalGifUrl, setFinalGifUrl] = useState<string | null>(initialFinalGifUrl);
  const [status, setStatus] = useState<Status>(initialStatus);
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialUrl);
  const [finalUrl, setFinalUrl] = useState<string | null>(initialFinalUrl);
  const [events, setEvents] = useState<SSEEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Bump whenever we POST a refine or export so the SSE effect re-subscribes.
  const [refineEpoch, setRefineEpoch] = useState(0);
  const [exporting, setExporting] = useState(false);

  // Subscribe to SSE for the current render lifecycle.
  useEffect(() => {
    // Only short-circuit on terminal states when no export is in-flight.
    if (!exporting && (status === "done" || status === "failed")) return;
    const es = new EventSource(generationStreamUrl(generationId));

    es.onmessage = (ev) => {
      try {
        const evt = JSON.parse(ev.data) as SSEEvent;
        setEvents((prev) => [...prev, evt]);
        if (evt.kind === "render_done") {
          const url = (evt.data?.url as string | undefined) ?? null;
          const gifUrl = (evt.data?.gif_url as string | undefined) ?? null;
          const quality = (evt.data?.quality as string | undefined) ?? "preview";
          if (url) {
            const busted = url + `?v=${Date.now()}`;
            if (quality === "final") {
              setFinalUrl(busted);
              if (gifUrl) setFinalGifUrl(gifUrl + `?v=${Date.now()}`);
              setExporting(false);
            } else {
              setPreviewUrl(busted);
              if (gifUrl) setPreviewGifUrl(gifUrl + `?v=${Date.now()}`);
            }
          }
          setStatus("done");
          es.close();
        } else if (evt.kind === "render_failed") {
          setStatus("failed");
          setError((evt.data?.error as string) ?? "Render failed.");
          setExporting(false);
          es.close();
        } else if (evt.kind === "render_started") {
          setStatus("rendering");
        }
      } catch {
        /* keep alive */
      }
    };

    es.onerror = () => {
      /* browser auto-retries */
    };

    // Safety-net poll for the race where the worker finishes before SSE
    // connects.
    const poll = setInterval(async () => {
      try {
        const row = await getGeneration(generationId);
        if (row.status === "done" && row.preview_url) {
          setPreviewUrl(row.preview_url + `?v=${Date.now()}`);
          setStatus("done");
          es.close();
          clearInterval(poll);
        } else if (row.status === "failed") {
          setStatus("failed");
          setError(row.error_message ?? "Render failed.");
          es.close();
          clearInterval(poll);
        }
      } catch {
        /* keep trying */
      }
    }, 4000);

    return () => {
      es.close();
      clearInterval(poll);
    };
  }, [generationId, status, refineEpoch, exporting]);

  const aspectCls = ASPECT_BY_NAME[initialAspect ?? "16:9"] ?? "aspect-video";
  const rendering = status === "rendering" || status === "planning";
  const initialTurns: ChatTurn[] = [];

  function onRefined() {
    setStatus("rendering");
    setError(null);
    setRefineEpoch((e) => e + 1);
    setHistoryDepth((d) => d + 1);
  }

  async function onUndo() {
    if (undoing || historyDepth === 0) return;
    setUndoing(true);
    setError(null);
    try {
      const row = await undoGeneration(generationId);
      setHistoryDepth(row.history_depth);
      setStatus("rendering");
      setRefineEpoch((e) => e + 1); // re-subscribe SSE for the re-render
    } catch (err) {
      setError(err instanceof Error ? err.message : "Undo failed.");
    } finally {
      setUndoing(false);
    }
  }

  async function onExportFinal() {
    if (exporting) return;
    setExporting(true);
    setError(null);
    setRefineEpoch((e) => e + 1); // re-subscribe SSE
    try {
      await exportFinal(generationId);
    } catch (err) {
      setExporting(false);
      setError(err instanceof Error ? err.message : "Export failed.");
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-8">
      <div>
        <div
          className={`relative w-full ${aspectCls} max-h-[70vh] overflow-hidden rounded-lg border border-line bg-bg-elevated shadow-elevated`}
        >
          {previewUrl ? (
            isDiagram ? (
              <img
                key={previewUrl}
                src={previewUrl}
                alt="Diagram"
                className="absolute inset-0 h-full w-full object-contain bg-bg-deep"
              />
            ) : (
              <video
                key={previewUrl}
                src={previewUrl}
                controls
                autoPlay
                loop
                playsInline
                className="absolute inset-0 h-full w-full object-contain bg-bg-deep"
              />
            )
          ) : (
            <PlaceholderPlanning status={status} />
          )}
          {rendering && previewUrl && (
            <div className="absolute top-3 right-3 inline-flex items-center gap-2 rounded-full border border-accent/40 bg-bg-deep/80 backdrop-blur px-3 py-1 text-xs text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent animate-glow" />
              Re-rendering
            </div>
          )}
        </div>

        {previewUrl && (
          <div className="mt-4 space-y-3 animate-fade-up">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="text-sm text-fg-muted">
                  {rendering ? "Updated preview coming." : "Preview ready."}
                </div>
                {historyDepth > 0 && (
                  <button
                    onClick={onUndo}
                    disabled={undoing || rendering}
                    className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-0.5 text-xs text-fg-muted hover:text-fg hover:border-line-strong transition disabled:opacity-40 disabled:cursor-not-allowed"
                    title={`Undo last change (${historyDepth} step${historyDepth === 1 ? "" : "s"} available)`}
                  >
                    {undoing ? "Undoing…" : `↶ Undo (${historyDepth})`}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={previewUrl}
                  download
                  className="text-sm font-medium text-accent hover:text-accent-hover"
                >
                  {isDiagram ? "Download PNG" : "Download MP4"} ↓
                </a>
                {!isDiagram && previewGifUrl && (
                  <a
                    href={previewGifUrl}
                    download
                    className="text-sm font-medium text-accent hover:text-accent-hover"
                  >
                    GIF ↓
                  </a>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-line bg-bg-elevated px-4 py-3">
              <div>
                <div className="text-sm font-medium text-fg">
                  Final quality
                </div>
                <div className="text-xs text-fg-faint">
                  {isDiagram
                    ? "2× resolution PNG (3200×2400 or larger)."
                    : "1080p video at 30 fps."}
                </div>
              </div>
              {finalUrl ? (
                <div className="flex items-center gap-2">
                  <a
                    href={finalUrl}
                    download
                    className="inline-flex items-center gap-2 rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-bg-deep hover:bg-accent-hover transition"
                  >
                    MP4 ↓
                  </a>
                  {!isDiagram && finalGifUrl && (
                    <a
                      href={finalGifUrl}
                      download
                      className="inline-flex items-center gap-2 rounded-md border border-accent/40 px-3 py-1.5 text-xs font-medium text-accent hover:border-accent hover:bg-accent/5 transition"
                    >
                      GIF ↓
                    </a>
                  )}
                </div>
              ) : exporting ? (
                <div className="inline-flex items-center gap-2 rounded-md border border-accent/40 px-3 py-1.5 text-xs text-accent">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent animate-glow" />
                  Rendering…
                </div>
              ) : (
                <button
                  onClick={onExportFinal}
                  className="inline-flex items-center gap-2 rounded-md border border-accent/40 px-3 py-1.5 text-xs font-medium text-accent hover:border-accent hover:bg-accent/5 transition"
                >
                  Export
                </button>
              )}
            </div>
          </div>
        )}
        {status === "failed" && (
          <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/5 px-4 py-3 text-sm text-red-300">
            {error ?? "Render failed."}
          </div>
        )}
        <ActivityList events={events} />
      </div>

      <aside>
        <ChatPanel
          projectId={projectId}
          initialTurns={initialTurns}
          onRefined={onRefined}
          rendering={rendering}
          engine={engine}
        />
      </aside>
    </div>
  );
}


function PlaceholderPlanning({ status }: { status: Status }) {
  const message =
    status === "planning"
      ? "Planning your scenes…"
      : status === "rendering"
      ? "Rendering — about 20 seconds."
      : "Waking up…";
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="text-center">
        <div className="relative mx-auto h-16 w-16">
          <div className="absolute inset-0 rounded-full border border-accent/40 animate-glow" />
          <div className="absolute inset-2 rounded-full border border-accent/70" />
          <div className="absolute inset-5 rounded-full bg-accent/80 animate-glow" />
        </div>
        <div className="mt-6 text-fg font-medium">{message}</div>
        <div className="mt-1 text-sm text-fg-muted">Don't close this tab.</div>
      </div>
    </div>
  );
}

function ActivityList({ events }: { events: SSEEvent[] }) {
  if (events.length === 0) return null;
  return (
    <div className="mt-6 rounded-lg border border-line bg-bg-elevated p-4">
      <div className="text-xs uppercase tracking-[0.18em] text-fg-muted mb-2">
        Activity
      </div>
      <ul className="space-y-1 text-sm text-fg">
        {events.slice(-6).map((e, i) => (
          <li key={i} className="text-fg-muted">
            <span className="text-fg-faint">·</span> <EventLabel evt={e} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function EventLabel({ evt }: { evt: SSEEvent }) {
  switch (evt.kind) {
    case "tool_call": {
      const tool = (evt.data?.tool as string) ?? "tool";
      return (
        <>
          Calling <code className="text-accent">{tool}</code>
        </>
      );
    }
    case "tool_result": {
      const tool = (evt.data?.tool as string) ?? "tool";
      return (
        <>
          <code className="text-accent">{tool}</code> ok
        </>
      );
    }
    case "render_started":
      return <>Rendering started ({evt.data?.engine as string})</>;
    case "render_done":
      return <>Render done ✓</>;
    case "render_failed":
      return <>Render failed ✗</>;
    default:
      return <>{evt.kind}</>;
  }
}
