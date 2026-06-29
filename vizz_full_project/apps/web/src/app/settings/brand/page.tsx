import { Brand } from "@/components/Brand";
import { BrandKitManager } from "@/components/BrandKitManager";

export default function BrandSettingsPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 md:px-8 py-10 md:py-14">
      <header className="flex items-center justify-between">
        <Brand size="sm" />
        <a
          href="/"
          className="text-sm text-fg-muted hover:text-fg transition-colors duration-200"
        >
          ← Back
        </a>
      </header>

      <section className="mt-14">
        <div className="text-xs uppercase tracking-[0.18em] text-accent">
          Settings
        </div>
        <h1 className="mt-2 font-display text-3xl md:text-4xl font-semibold tracking-tight">
          Brand kits
        </h1>
        <p className="mt-2 text-fg-muted max-w-lg">
          Save a palette + typography pair once. Every generation that
          attaches a kit gets painted with its background automatically.
        </p>

        <div className="mt-10">
          <BrandKitManager />
        </div>
      </section>
    </div>
  );
}
