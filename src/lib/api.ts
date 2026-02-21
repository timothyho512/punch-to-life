import type { CreateWorldPayload, WorldStatus, WorldPackage, ChoiceResponse } from "./types";

const API_BASE = "/api";

// Mock data for demo mode
const MOCK_STEPS = [
  { key: "understand", label: "Understanding prompt", status: "queued" as const },
  { key: "story", label: "Story outline", status: "queued" as const },
  { key: "skybox", label: "Skybox AI generation", status: "queued" as const },
  { key: "assets", label: "3D assets packaging", status: "queued" as const },
  { key: "scene", label: "Scene spec build", status: "queued" as const },
  { key: "spark", label: "Spark runtime prep", status: "queued" as const },
];

let mockStepIndex = 0;
let mockLogs: WorldStatus["logs"] = [];

function advanceMockStatus(): WorldStatus {
  if (mockStepIndex <= 5) {
    const steps = MOCK_STEPS.map((s, i) => ({
      ...s,
      status: i < mockStepIndex ? "done" as const : i === mockStepIndex ? "running" as const : "queued" as const,
    }));
    mockLogs.push({
      ts: Date.now(),
      level: "info",
      msg: `${MOCK_STEPS[Math.min(mockStepIndex, 5)].label}...`,
    });
    mockStepIndex++;
    const isReady = mockStepIndex > 5;
    return {
      state: isReady ? "ready" : "running",
      steps: isReady ? MOCK_STEPS.map(s => ({ ...s, status: "done" as const })) : steps,
      logs: [...mockLogs],
    };
  }
  return {
    state: "ready",
    steps: MOCK_STEPS.map(s => ({ ...s, status: "done" as const })),
    logs: mockLogs,
  };
}

const MOCK_PACKAGE: WorldPackage = {
  worldId: "demo-world-1",
  title: "The Enchanted Tavern",
  skybox: { equirectUrl: "/demo-pano.jpg" },
  assets: { baseUrl: "/assets", manifestUrl: "/manifest.json" },
  sceneSpecUrl: "/scene.json",
  initialStory: {
    narrative: "You push open the heavy oak door of the Gilded Flagon tavern. Warm firelight dances across worn wooden beams. A mysterious hooded figure sits alone in the corner, nursing a glowing drink. The barkeep polishes a glass and eyes you with curiosity.",
    choices: [
      { id: "c1", text: "Approach the hooded figure" },
      { id: "c2", text: "Order a drink from the barkeep and ask what's been happening around town lately" },
    ],
  },
};

const MOCK_CHOICE_RESPONSES: Record<string, ChoiceResponse> = {
  c1: {
    narrativeDelta: [
      { type: "narration", text: "You approach the hooded figure. As you draw near, they look up — pale eyes glinting beneath the shadow of their hood." },
      { type: "dialogue", speaker: "Stranger", text: "I've been expecting someone like you. Sit. We have much to discuss." },
    ],
    nextChoices: [
      { id: "c5", text: "\"Who are you?\"" },
      { id: "c6", text: "\"What do you mean, expecting? I just wandered in from the cold.\"" },
    ],
    sceneDelta: { camera: { preset: "closeup" }, ambience: { mood: "mysterious" } },
  },
  c2: {
    narrativeDelta: [
      { type: "narration", text: "You settle onto a creaking barstool. The barkeep slides a frothing mug towards you without a word." },
      { type: "dialogue", speaker: "Barkeep", text: "First one's on the house for newcomers. You look like you've traveled far." },
    ],
    nextChoices: [
      { id: "c8", text: "Ask about the hooded stranger in the corner" },
      { id: "c9", text: "Thank them and drink quietly while observing the room" },
    ],
    sceneDelta: { camera: { preset: "bar-angle" }, ambience: { mood: "warm" } },
  },
};

function getDefaultChoice(): ChoiceResponse {
  return {
    narrativeDelta: [
      { type: "narration", text: "You take a moment to consider your surroundings. The tavern hums with quiet conversation and the crackle of the hearth." },
    ],
    nextChoices: [
      { id: "c1", text: "Approach the hooded figure" },
      { id: "c2", text: "Order a drink from the barkeep" },
    ],
  };
}

let useMock = true;

async function tryFetch<T>(url: string, options?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${url}`, options);
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function createWorld(payload: CreateWorldPayload): Promise<string> {
  const data = await tryFetch<{ worldId: string }>("/worlds", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (data) {
    useMock = false;
    return data.worldId;
  }
  useMock = true;
  mockStepIndex = 0;
  mockLogs = [{ ts: Date.now(), level: "info", msg: "World creation started (demo mode)" }];
  return "demo-world-" + Date.now();
}

export async function getWorldStatus(worldId: string): Promise<WorldStatus> {
  if (!useMock) {
    const data = await tryFetch<WorldStatus>(`/worlds/${worldId}/status`);
    if (data) return data;
  }
  return advanceMockStatus();
}

export async function getWorldPackage(worldId: string): Promise<WorldPackage> {
  if (!useMock) {
    const data = await tryFetch<WorldPackage>(`/worlds/${worldId}/package`);
    if (data) return data;
  }
  return { ...MOCK_PACKAGE, worldId };
}

export async function sendChoice(worldId: string, choiceId: string): Promise<ChoiceResponse> {
  if (!useMock) {
    const data = await tryFetch<ChoiceResponse>(`/worlds/${worldId}/choice`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ choiceId }),
    });
    if (data) return data;
  }
  return MOCK_CHOICE_RESPONSES[choiceId] || getDefaultChoice();
}

export async function sendAction(worldId: string, text: string): Promise<ChoiceResponse> {
  if (!useMock) {
    const data = await tryFetch<ChoiceResponse>(`/worlds/${worldId}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (data) return data;
  }
  return {
    narrativeDelta: [
      { type: "narration", text: `You attempt: "${text}". The world shifts around you as your action takes effect.` },
    ],
    nextChoices: [
      { id: "c1", text: "Look around" },
      { id: "c2", text: "Continue forward" },
      { id: "c3", text: "Wait and observe" },
    ],
  };
}
