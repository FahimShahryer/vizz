import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Vizz — Tell your story. We'll animate it.",
  description:
    "Describe what you want, refine it by talking, download an animation. No timeline, no keyframes.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="bg-bg-deep text-fg">
      <body className="min-h-screen antialiased">
        <Background />
        <main className="relative z-10">{children}</main>
      </body>
    </html>
  );
}

function Background() {
  // Two ambient glow blobs softly animated to give the page some life.
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
      <div
        className="glow-blob animate-glow"
        style={{ top: "-10%", left: "-5%", width: "55vw", height: "55vw" }}
      />
      <div
        className="glow-blob animate-glow"
        style={{
          bottom: "-15%",
          right: "-10%",
          width: "60vw",
          height: "60vw",
          animationDelay: "1.5s",
        }}
      />
    </div>
  );
}
