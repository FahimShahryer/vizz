// All FE API calls are same-origin via the Caddy proxy: /api/*
// In production we'll set NEXT_PUBLIC_API_BASE to a different host;
// for now it defaults to /api which the proxy forwards.

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "/api";

export type AspectRatio = "1:1" | "16:9" | "9:16" | "4:5";
export type Persona =
  | "teacher"
  | "social_creator"
  | "founder"
  | "marketer"
  | "diagram_only"
  | "other";

export interface CreateGenerationRequest {
  story: string;
  persona?: Persona | string;
  aspect_ratio?: AspectRatio;
  project_id?: string;
  project_title?: string;
  brand_kit_id?: string | null;
}

export interface CreateGenerationResponse {
  project_id: string;
  generation_id: string;
  status: string;
  engine: string | null;
  scene_ir: Record<string, unknown> | null;
  agent_messages: Array<Record<string, unknown>>;
}

export interface GetGenerationResponse {
  id: string;
  project_id: string;
  engine: string;
  status: string;
  scene_ir_version: number;
  scene_ir: Record<string, unknown> | null;
  preview_url: string | null;
  final_url: string | null;
  preview_gif_url: string | null;
  final_gif_url: string | null;
  history_depth: number;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

async function jsonOrThrow<T>(resp: Response): Promise<T> {
  if (!resp.ok) {
    let detail = "";
    try {
      detail = await resp.text();
    } catch {
      /* ignore */
    }
    throw new Error(`API ${resp.status}: ${detail.slice(0, 400)}`);
  }
  return resp.json() as Promise<T>;
}

export async function createGeneration(
  body: CreateGenerationRequest,
): Promise<CreateGenerationResponse> {
  const resp = await fetch(`${API_BASE}/generations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return jsonOrThrow<CreateGenerationResponse>(resp);
}

export async function getGeneration(id: string): Promise<GetGenerationResponse> {
  const resp = await fetch(`${API_BASE}/generations/${id}`, {
    cache: "no-store",
  });
  return jsonOrThrow<GetGenerationResponse>(resp);
}

export async function exportFinal(
  id: string,
): Promise<{ job_id: string; msg_id: string }> {
  const resp = await fetch(`${API_BASE}/generations/${id}/export-final`, {
    method: "POST",
  });
  return jsonOrThrow(resp);
}

export async function undoGeneration(
  id: string,
): Promise<GetGenerationResponse> {
  const resp = await fetch(`${API_BASE}/generations/${id}/undo`, {
    method: "POST",
  });
  return jsonOrThrow<GetGenerationResponse>(resp);
}

export function generationStreamUrl(id: string): string {
  return `${API_BASE}/generations/${id}/stream`;
}

export async function refineProjectTurn(
  projectId: string,
  message: string,
): Promise<CreateGenerationResponse> {
  const resp = await fetch(`${API_BASE}/projects/${projectId}/turn`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  return jsonOrThrow<CreateGenerationResponse>(resp);
}

// ─── Brand kits ─────────────────────────────────────────────

export interface BrandColors {
  primary: string;
  accent: string;
  background: string;
  foreground: string;
}
export interface BrandFonts {
  heading: string;
  body: string;
}
export interface BrandKit {
  id: string;
  user_id: string;
  name: string;
  colors: BrandColors;
  fonts: BrandFonts;
  logo_url: string | null;
  created_at: string;
  updated_at: string;
}

export async function listBrandKits(): Promise<BrandKit[]> {
  const resp = await fetch(`${API_BASE}/brand-kits`, { cache: "no-store" });
  return jsonOrThrow<BrandKit[]>(resp);
}

export async function createBrandKit(body: {
  name: string;
  colors: BrandColors;
  fonts: BrandFonts;
  logo_url?: string | null;
}): Promise<BrandKit> {
  const resp = await fetch(`${API_BASE}/brand-kits`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return jsonOrThrow<BrandKit>(resp);
}

export async function deleteBrandKit(id: string): Promise<void> {
  const resp = await fetch(`${API_BASE}/brand-kits/${id}`, { method: "DELETE" });
  if (!resp.ok) throw new Error(`API ${resp.status}`);
}
