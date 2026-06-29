"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  type AspectRatio,
  type BrandKit,
  createGeneration,
  listBrandKits,
} from "@/lib/api";
import {
  type PromptTemplate,
  templatesForPersona,
} from "@/lib/prompt-templates";

const ASPECTS: { value: AspectRatio; label: string; hint: string }[] = [
  { value: "16:9", label: "Wide", hint: "16:9 · YouTube, slides" },
  { value: "9:16", label: "Vertical", hint: "9:16 · Reels, Shorts, TikTok" },
  { value: "1:1", label: "Square", hint: "1:1 · Instagram, LinkedIn feed" },
  { value: "4:5", label: "Portrait", hint: "4:5 · Posts, newsletters" },
];

const PERSONA_LABEL: Record<string, string> = {
  teacher: "Teach an idea",
  social_creator: "Post on social",
  founder: "Show my product",
  marketer: "Launch a campaign",
  diagram_only: "Make a diagram",
  other: "Something else",
};

export function StoryForm() {
  const router = useRouter();
  const params = useSearchParams();
  const persona = params.get("persona") ?? "other";

  const [story, setStory] = useState("");
  const [aspect, setAspect] = useState<AspectRatio>("16:9");
  const [brandKitId, setBrandKitId] = useState<string>("");
  const [brandKits, setBrandKits] = useState<BrandKit[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const minLen = 10;
  const ready = story.trim().length >= minLen && !submitting;

  useEffect(() => {
    void listBrandKits()
      .then(setBrandKits)
      .catch(() => setBrandKits([]));
  }, []);

  const templates = templatesForPersona(persona);

  function applyTemplate(t: PromptTemplate) {
    setStory(t.story);
    setAspect(t.aspect_ratio);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setSubmitting(true);
    setError(null);
    try {
      const resp = await createGeneration({
        story: story.trim(),
        persona,
        aspect_ratio: aspect,
        brand_kit_id: brandKitId || undefined,
      });
      router.push(`/g/${resp.generation_id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-8">
      <div className="animate-fade-up">
        <div className="text-xs uppercase tracking-[0.18em] text-accent">
          Persona
        </div>
        <div className="mt-1 font-display text-2xl font-semibold">
          {PERSONA_LABEL[persona] ?? "Something else"}
        </div>
      </div>

      <div className="animate-fade-up" style={{ animationDelay: "40ms" }}>
        <div className="text-sm text-fg-muted mb-3">
          Start from a template — click to fill the story below, tweak as you like
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {templates.map((t, i) => (
            <button
              key={t.id}
              type="button"
              onClick={() => applyTemplate(t)}
              className="group text-left rounded-lg border border-line bg-bg-elevated p-4 transition-all duration-200 ease-out-expo hover:border-accent/40 hover:-translate-y-0.5 hover:bg-[#11131a] animate-fade-up"
              style={{ animationDelay: `${50 + i * 40}ms` }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-medium text-sm text-fg">{t.title}</div>
                <span className="text-[10px] uppercase tracking-[0.14em] text-fg-faint group-hover:text-accent transition-colors">
                  {t.aspect_ratio}
                </span>
              </div>
              <div className="mt-1 text-xs text-fg-muted leading-snug">
                {t.description}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="animate-fade-up" style={{ animationDelay: "60ms" }}>
        <label htmlFor="story" className="text-sm text-fg-muted">
          Tell me what to animate
        </label>
        <textarea
          id="story"
          autoFocus
          value={story}
          onChange={(e) => setStory(e.target.value)}
          rows={7}
          placeholder="e.g. Explain how gradient descent works in 4 short scenes — show the curve, take small steps downhill, end at the minimum."
          className="mt-2 w-full resize-none rounded-lg border border-line bg-bg-elevated p-4 text-base leading-relaxed text-fg placeholder:text-fg-faint focus:outline-none focus:border-accent focus:ring-4 focus:ring-accent/15 transition-all duration-200"
        />
        <div className="mt-1 text-xs text-fg-faint">
          {story.length} characters · paste a script, a LinkedIn post, or just describe it
        </div>
      </div>

      <div className="animate-fade-up" style={{ animationDelay: "120ms" }}>
        <div className="text-sm text-fg-muted mb-3">Aspect ratio</div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {ASPECTS.map((a) => {
            const active = aspect === a.value;
            return (
              <button
                key={a.value}
                type="button"
                onClick={() => setAspect(a.value)}
                className={`group rounded-lg border p-4 text-left transition-all duration-200 ease-out-expo ${
                  active
                    ? "border-accent bg-accent/5 shadow-accent"
                    : "border-line bg-bg-elevated hover:border-line-strong hover:-translate-y-0.5"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Glyph aspect={a.value} active={active} />
                  <div>
                    <div
                      className={`font-medium ${active ? "text-fg" : "text-fg"}`}
                    >
                      {a.label}
                    </div>
                    <div className="text-xs text-fg-faint">{a.hint}</div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="animate-fade-up" style={{ animationDelay: "150ms" }}>
        <div className="flex items-center justify-between mb-3">
          <div className="text-sm text-fg-muted">Brand kit (optional)</div>
          <a
            href="/settings/brand"
            className="text-xs text-accent hover:text-accent-hover"
          >
            Manage kits →
          </a>
        </div>
        <select
          value={brandKitId}
          onChange={(e) => setBrandKitId(e.target.value)}
          className="w-full rounded-lg border border-line bg-bg-elevated px-4 py-3 text-sm text-fg focus:outline-none focus:border-accent focus:ring-4 focus:ring-accent/15 transition-all"
        >
          <option value="">No brand kit</option>
          {brandKits.map((k) => (
            <option key={k.id} value={k.id}>
              {k.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div
        className="animate-fade-up flex items-center gap-4"
        style={{ animationDelay: "180ms" }}
      >
        <button
          type="submit"
          disabled={!ready}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 text-base font-semibold text-bg-deep transition-all duration-200 ease-out-expo hover:bg-accent-hover hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 shadow-accent"
        >
          {submitting ? "Planning…" : "Generate"}
          {!submitting && <span className="text-lg">→</span>}
        </button>
        <span className="text-xs text-fg-faint">
          {ready ? "Takes about 30 seconds." : `Need at least ${minLen} characters.`}
        </span>
      </div>
    </form>
  );
}

function Glyph({
  aspect,
  active,
}: {
  aspect: AspectRatio;
  active: boolean;
}) {
  // 36×36 viewport — the inner rect shows the ratio.
  const dims: Record<AspectRatio, { w: number; h: number }> = {
    "16:9": { w: 28, h: 16 },
    "9:16": { w: 16, h: 28 },
    "1:1": { w: 22, h: 22 },
    "4:5": { w: 20, h: 25 },
  };
  const { w, h } = dims[aspect];
  return (
    <div className="w-9 h-9 grid place-items-center">
      <div
        style={{ width: w, height: h }}
        className={`rounded-[3px] border transition-colors ${
          active ? "border-accent bg-accent/30" : "border-fg-muted/60"
        }`}
      />
    </div>
  );
}
