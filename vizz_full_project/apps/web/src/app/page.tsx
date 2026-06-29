import { Brand } from "@/components/Brand";
import { PersonaPicker } from "@/components/PersonaPicker";

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 md:px-8 py-10 md:py-16">
      <header className="flex items-center justify-between">
        <Brand size="md" />
        <a
          href="/settings/brand"
          className="text-sm text-fg-muted hover:text-fg transition-colors duration-200"
        >
          Brand kits
        </a>
      </header>

      <section className="mt-20 md:mt-28">
        <div className="max-w-2xl animate-fade-up">
          <p className="text-sm uppercase tracking-[0.18em] text-accent">Vizz</p>
          <h1 className="mt-3 font-display text-5xl md:text-7xl font-semibold tracking-tight leading-[1.05]">
            Tell your story.
            <br />
            <span className="italic font-serif text-accent">We'll animate it.</span>
          </h1>
          <p className="mt-6 text-lg md:text-xl text-fg-muted leading-relaxed max-w-xl">
            Describe what you want. Refine it just by talking. Download an
            animation. No timeline, no keyframes, no learning curve.
          </p>
        </div>
      </section>

      <section className="mt-20 md:mt-28">
        <div
          className="flex items-baseline justify-between mb-6 animate-fade-up"
          style={{ animationDelay: "120ms" }}
        >
          <h2 className="font-display text-xl md:text-2xl font-semibold tracking-tight">
            What are you making?
          </h2>
          <p className="text-sm text-fg-faint hidden md:block">
            Pick the closest match — you can always tell me more.
          </p>
        </div>
        <PersonaPicker />
      </section>

      <footer className="mt-32 pt-8 border-t border-line text-xs text-fg-faint flex items-center justify-between">
        <span>© Vizz, 2026</span>
        <span>Tell your story. We'll animate it.</span>
      </footer>
    </div>
  );
}
