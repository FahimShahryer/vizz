"use client";

import { useEffect, useRef, useState } from "react";
import { refineProjectTurn } from "@/lib/api";

export interface ChatTurn {
  role: "user" | "assistant" | "system";
  content: string;
}

interface Props {
  projectId: string;
  initialTurns: ChatTurn[];
  /** Called whenever a refine roundtrip completes successfully. */
  onRefined: () => void;
  /** Whether the worker is currently rendering. Disables input. */
  rendering: boolean;
  /** Engine of the current generation — changes the suggested prompts. */
  engine?: string;
}

const ANIMATION_SUGGESTIONS = [
  "slow the second scene by half",
  "use a darker background",
  "add a CTA at the end",
  "make it vertical",
];

const DIAGRAM_SUGGESTIONS = [
  "add an auth step before the API call",
  "use forest theme",
  "simplify the labels",
  "convert this to a sequence diagram",
];

export function ChatPanel({ projectId, initialTurns, onRefined, rendering, engine }: Props) {
  const SUGGESTIONS =
    engine === "mermaid" ? DIAGRAM_SUGGESTIONS : ANIMATION_SUGGESTIONS;
  const [turns, setTurns] = useState<ChatTurn[]>(initialTurns);
  const [input, setInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [turns, submitting]);

  async function submit(e?: React.FormEvent | React.KeyboardEvent) {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    setError(null);
    // Optimistically show the user's turn
    setTurns((t) => [...t, { role: "user", content: trimmed }]);
    setInput("");
    try {
      const resp = await refineProjectTurn(projectId, trimmed);
      // The API returns full agent_messages including history.
      // We don't blindly replace turns — we just append the latest
      // assistant message so the panel stays focused.
      const lastAi = [...resp.agent_messages]
        .reverse()
        .find((m) => (m as { type?: string }).type === "ai" && (m as { content?: string }).content) as
        | { content: string }
        | undefined;
      if (lastAi?.content) {
        setTurns((t) => [...t, { role: "assistant", content: lastAi.content }]);
      } else {
        setTurns((t) => [
          ...t,
          { role: "assistant", content: "Done — re-rendering." },
        ]);
      }
      onRefined();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Refinement failed.");
      // Roll back the optimistic user message marker so the user can retry.
      setTurns((t) => t.slice(0, -1));
      setInput(trimmed);
    } finally {
      setSubmitting(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submit(e);
    }
  }

  return (
    <div className="rounded-lg border border-line bg-bg-elevated flex flex-col h-full">
      <header className="px-5 py-3 border-b border-line">
        <div className="text-xs uppercase tracking-[0.18em] text-fg-muted">
          Refine
        </div>
        <div className="text-sm text-fg-faint mt-0.5">
          Tell me what to change. Plain English.
        </div>
      </header>

      <div
        ref={listRef}
        className="flex-1 overflow-y-auto px-5 py-4 space-y-3 min-h-[280px] max-h-[420px]"
      >
        {turns.length === 0 && !submitting && (
          <div className="text-sm text-fg-faint">
            Nothing changed yet. Try one of the suggestions below.
          </div>
        )}
        {turns.map((t, i) => (
          <TurnBubble key={i} turn={t} />
        ))}
        {submitting && (
          <div className="text-sm text-fg-muted animate-fade-up">
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-accent animate-glow" />
              Thinking…
            </span>
          </div>
        )}
        {rendering && !submitting && turns.length > 0 && (
          <div className="text-xs text-fg-muted italic">Re-rendering…</div>
        )}
      </div>

      <div className="px-5 pt-3 pb-2 border-t border-line">
        <div className="flex flex-wrap gap-2 mb-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setInput(s)}
              className="rounded-full border border-line bg-bg-elevated px-3 py-1 text-xs text-fg-muted hover:border-line-strong hover:text-fg transition-colors"
            >
              {s}
            </button>
          ))}
        </div>

        <form onSubmit={submit}>
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="e.g. slow scene 2 by half"
              rows={2}
              disabled={submitting}
              className="w-full resize-none rounded-lg border border-line bg-bg-deep p-3 pr-12 text-sm text-fg placeholder:text-fg-faint focus:outline-none focus:border-accent focus:ring-4 focus:ring-accent/15 transition-all disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!input.trim() || submitting}
              className="absolute right-2 bottom-2 inline-flex items-center justify-center rounded-md bg-accent w-8 h-8 text-bg-deep transition-all hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label="Send"
            >
              ↵
            </button>
          </div>
        </form>
        {error && (
          <div className="mt-2 text-xs text-red-300">{error}</div>
        )}
        <div className="mt-1 text-[10px] text-fg-faint">
          Enter to send · Shift+Enter for a new line
        </div>
      </div>
    </div>
  );
}

function TurnBubble({ turn }: { turn: ChatTurn }) {
  if (turn.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-accent/15 border border-accent/30 px-4 py-2 text-sm text-fg leading-relaxed animate-fade-up">
          {turn.content}
        </div>
      </div>
    );
  }
  return (
    <div className="flex justify-start">
      <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-bg-deep border border-line px-4 py-2 text-sm text-fg leading-relaxed animate-fade-up">
        {turn.content}
      </div>
    </div>
  );
}
