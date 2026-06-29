import Link from "next/link";

export function Brand({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const cls =
    size === "lg"
      ? "text-5xl md:text-6xl"
      : size === "md"
      ? "text-2xl"
      : "text-lg";
  return (
    <Link
      href="/"
      className={`font-serif italic tracking-tight text-fg ${cls} hover:text-accent transition-colors duration-300 ease-out-expo`}
    >
      Vizz<span className="text-accent">.</span>
    </Link>
  );
}
