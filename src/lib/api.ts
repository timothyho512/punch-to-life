import type {
  CreateWorldPayload,
  WorldStatus,
  WorldPackage,
  ChoiceResponse,
  StartResponse,
} from "./types";

const API_BASE = "/api";

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, options);
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(text || res.statusText);
  }
  return res.json();
}

/** Start a new story — may return feedback or a ready scene */
export async function startStory(payload: CreateWorldPayload): Promise<StartResponse> {
  return apiFetch<StartResponse>("/worlds", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

/** Send additional context during refinement — same response shape */
export async function refinePrompt(additionalContext: string): Promise<StartResponse> {
  return apiFetch<StartResponse>("/worlds/refine", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ additionalContext }),
  });
}

export async function getWorldStatus(worldId: string): Promise<WorldStatus> {
  return apiFetch<WorldStatus>(`/worlds/${worldId}/status`);
}

export async function getWorldPackage(worldId: string): Promise<WorldPackage> {
  return apiFetch<WorldPackage>(`/worlds/${worldId}/package`);
}

export async function sendChoice(worldId: string, choiceId: string): Promise<ChoiceResponse> {
  const choiceIndex = parseInt(choiceId.split("-").pop() || "0", 10);
  return apiFetch<ChoiceResponse>(`/worlds/${worldId}/choice`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ choiceId, choiceIndex }),
  });
}

export async function sendAction(worldId: string, text: string): Promise<ChoiceResponse> {
  return apiFetch<ChoiceResponse>(`/worlds/${worldId}/action`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
}
