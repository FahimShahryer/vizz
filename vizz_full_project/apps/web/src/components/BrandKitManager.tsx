"use client";

import { useEffect, useState } from "react";
import {
  type BrandKit,
  createBrandKit,
  deleteBrandKit,
  listBrandKits,
} from "@/lib/api";

const DEFAULT_NEW_KIT = {
  name: "",
  colors: {
    primary: "#0F1116",
    accent: "#7C7BFF",
    background: "#0a0a0c",
    foreground: "#EDEDEF",
  },
  fonts: { heading: "Inter Tight", body: "Inter" },
};

export function BrandKitManager() {
  const [kits, setKits] = useState<BrandKit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState(DEFAULT_NEW_KIT);
  const [submitting, setSubmitting] = useState(false);

  async function refresh() {
    try {
      const data = await listBrandKits();
      setKits(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.name.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await createBrandKit({
        name: draft.name.trim(),
        colors: draft.colors,
        fonts: draft.fonts,
      });
      setDraft(DEFAULT_NEW_KIT);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function onDelete(id: string) {
    if (!confirm("Delete this brand kit?")) return;
    try {
      await deleteBrandKit(id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-8">
      {/* List */}
      <div>
        <h2 className="font-display text-xl font-semibold mb-4">
          Your kits
        </h2>
        {loading && <div className="text-sm text-fg-muted">Loading…</div>}
        {!loading && kits.length === 0 && (
          <div className="rounded-lg border border-line bg-bg-elevated p-6 text-sm text-fg-muted">
            No kits yet. Create one on the right and we'll apply it to
            your next generation.
          </div>
        )}
        <ul className="space-y-3">
          {kits.map((k) => (
            <li
              key={k.id}
              className="rounded-lg border border-line bg-bg-elevated p-4 animate-fade-up"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-medium">{k.name}</div>
                  <div className="text-xs text-fg-faint mt-1">
                    Heading: {k.fonts.heading} · Body: {k.fonts.body}
                  </div>
                </div>
                <button
                  onClick={() => onDelete(k.id)}
                  className="text-xs text-fg-faint hover:text-red-300 transition"
                  aria-label="Delete"
                >
                  Delete
                </button>
              </div>
              <div className="mt-3 flex gap-2">
                {(["primary", "accent", "background", "foreground"] as const).map(
                  (key) => (
                    <div key={key} className="flex flex-col items-center gap-1">
                      <div
                        className="h-10 w-10 rounded-md border border-line"
                        style={{ background: k.colors[key] }}
                        title={`${key}: ${k.colors[key]}`}
                      />
                      <code className="text-[10px] text-fg-faint">
                        {k.colors[key]}
                      </code>
                    </div>
                  ),
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Create form */}
      <div>
        <h2 className="font-display text-xl font-semibold mb-4">
          New kit
        </h2>
        <form
          onSubmit={onCreate}
          className="rounded-lg border border-line bg-bg-elevated p-5 space-y-4"
        >
          <label className="block">
            <span className="text-sm text-fg-muted">Name</span>
            <input
              type="text"
              value={draft.name}
              onChange={(e) =>
                setDraft({ ...draft, name: e.target.value })
              }
              placeholder="e.g. Sunrise Studio"
              className="mt-1 w-full rounded-md border border-line bg-bg-deep px-3 py-2 text-sm text-fg placeholder:text-fg-faint focus:outline-none focus:border-accent focus:ring-4 focus:ring-accent/15"
              maxLength={120}
              required
            />
          </label>

          <div>
            <span className="text-sm text-fg-muted">Colors</span>
            <div className="mt-2 grid grid-cols-2 gap-3">
              {(
                [
                  ["primary", "Primary"],
                  ["accent", "Accent"],
                  ["background", "Background"],
                  ["foreground", "Foreground"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-xs">
                  <input
                    type="color"
                    value={draft.colors[key]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        colors: { ...draft.colors, [key]: e.target.value },
                      })
                    }
                    className="h-8 w-8 rounded cursor-pointer border-0 bg-transparent"
                  />
                  <div className="flex-1">
                    <div className="text-fg-muted">{label}</div>
                    <code className="text-fg-faint">
                      {draft.colors[key]}
                    </code>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-fg-muted">Heading font</span>
              <input
                type="text"
                value={draft.fonts.heading}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    fonts: { ...draft.fonts, heading: e.target.value },
                  })
                }
                className="mt-1 w-full rounded-md border border-line bg-bg-deep px-3 py-2 text-sm text-fg focus:outline-none focus:border-accent"
              />
            </label>
            <label className="block">
              <span className="text-xs text-fg-muted">Body font</span>
              <input
                type="text"
                value={draft.fonts.body}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    fonts: { ...draft.fonts, body: e.target.value },
                  })
                }
                className="mt-1 w-full rounded-md border border-line bg-bg-deep px-3 py-2 text-sm text-fg focus:outline-none focus:border-accent"
              />
            </label>
          </div>

          {error && (
            <div className="rounded-md border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={!draft.name.trim() || submitting}
            className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-bg-deep transition hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {submitting ? "Saving…" : "Save kit"}
          </button>
        </form>
      </div>
    </div>
  );
}
