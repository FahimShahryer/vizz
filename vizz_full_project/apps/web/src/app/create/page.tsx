import { Suspense } from "react";
import { Brand } from "@/components/Brand";
import { StoryForm } from "@/components/StoryForm";

export default function CreatePage() {
  return (
    <div className="mx-auto max-w-3xl px-6 md:px-8 py-10 md:py-14">
      <header className="flex items-center justify-between">
        <Brand size="sm" />
        <a
          href="/"
          className="text-sm text-fg-muted hover:text-fg transition-colors duration-200"
        >
          ← Change persona
        </a>
      </header>

      <section className="mt-16 md:mt-20">
        <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight leading-tight max-w-lg animate-fade-up">
          What should we animate?
        </h1>
        <p
          className="mt-3 text-fg-muted max-w-md animate-fade-up"
          style={{ animationDelay: "60ms" }}
        >
          Describe it in your own words. I'll pick the right visual style and
          turn it into scenes you can refine.
        </p>

        <div className="mt-10">
          <Suspense fallback={null}>
            <StoryForm />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
