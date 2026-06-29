"use client";

import Link from "next/link";

export interface PersonaOption {
  slug: string;
  title: string;
  blurb: string;
}

const PERSONAS: PersonaOption[] = [
  {
    slug: "teacher",
    title: "Teach an idea",
    blurb: "Math, physics, programming, science — explanations that move.",
  },
  {
    slug: "social_creator",
    title: "Post on social",
    blurb: "Punchy clips for Reels, Shorts, TikTok, LinkedIn.",
  },
  {
    slug: "founder",
    title: "Show my product",
    blurb: "A 20-second “how it works” for your landing page.",
  },
  {
    slug: "marketer",
    title: "Launch a campaign",
    blurb: "A series of consistent, brand-aware clips.",
  },
  {
    slug: "diagram_only",
    title: "Make a diagram",
    blurb: "A clean, presentation-ready PNG instead of a video.",
  },
  {
    slug: "other",
    title: "Something else",
    blurb: "Describe it in your own words — I'll figure out the style.",
  },
];

export function PersonaPicker() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
      {PERSONAS.map((p, i) => (
        <Link
          key={p.slug}
          href={{ pathname: "/create", query: { persona: p.slug } }}
          className="group relative overflow-hidden rounded-lg border border-line bg-bg-elevated p-6 transition-all duration-300 ease-out-expo hover:border-line-strong hover:-translate-y-0.5 hover:bg-[#11131a] animate-fade-up"
          style={{ animationDelay: `${i * 60}ms` }}
        >
          <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out-expo bg-gradient-to-br from-accent/10 to-transparent pointer-events-none" />
          <div className="relative">
            <div className="font-display text-xl font-semibold tracking-tight text-fg">
              {p.title}
            </div>
            <p className="mt-1 text-sm text-fg-muted leading-relaxed">{p.blurb}</p>
          </div>
          <div className="absolute right-5 top-5 text-fg-faint group-hover:text-accent transition-colors duration-300 ease-out-expo">
            →
          </div>
        </Link>
      ))}
    </div>
  );
}
