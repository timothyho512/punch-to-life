export interface UploadedImage {
  id: string;
  type: "scene" | "character";
  dataUrl: string;
  name: string;
}

export interface CreateWorldPayload {
  prompt: string;
  genre: string;
  visualStyle: string;
  worldSize: string;
  images: { id: string; type: "scene" | "character"; dataUrlOrUploadRef: string }[];
}

export type StepStatus = "queued" | "running" | "done" | "failed";

export interface WorkflowStep {
  key: string;
  label: string;
  status: StepStatus;
}

export interface LogEntry {
  ts: number;
  level: "info" | "warn" | "error";
  msg: string;
}

export interface WorldStatus {
  state: "queued" | "running" | "ready" | "failed";
  steps: WorkflowStep[];
  logs: LogEntry[];
  previewImageUrl?: string;
}

export interface StoryChoice {
  id: string;
  text: string;
}

export interface NarrativeSegment {
  type: "narration" | "dialogue";
  speaker?: string;
  text: string;
}

export interface SceneDelta {
  camera?: { preset: string };
  effects?: string[];
  characterActions?: { characterId: string; action: string }[];
  ambience?: { music?: string; mood?: string };
}

export interface WorldPackage {
  worldId: string;
  title: string;
  skybox: {
    equirectUrl: string;
    cubemapUrls?: string[];
  };
  assets: {
    baseUrl: string;
    manifestUrl: string;
  };
  sceneSpecUrl: string;
  initialStory: {
    narrative: string;
    choices: StoryChoice[];
  };
}

export interface ChoiceResponse {
  narrativeDelta: NarrativeSegment[];
  nextChoices: StoryChoice[];
  sceneDelta?: SceneDelta;
}

export type WorldStage = "generating" | "live";

// Prompt refinement flow
export interface RefinementNeeded {
  state: "needs_refinement";
  feedback: string;
  attempt: number;
}

export interface SceneReady {
  state: "ready";
  worldId: string;
  initialStory: {
    narrative: string;
    choices: StoryChoice[];
  };
  environment?: {
    location_name: string;
    environment_prompt: string;
    since_scene: number;
  };
  skyboxUrl?: string;
}

export interface PromptFailed {
  state: "failed";
  error: string;
}

export type StartResponse = RefinementNeeded | SceneReady | PromptFailed;
