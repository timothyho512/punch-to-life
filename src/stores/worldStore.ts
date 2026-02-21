import { create } from "zustand";
import type { WorldStage, WorkflowStep, LogEntry, WorldPackage, NarrativeSegment, StoryChoice, SceneDelta } from "@/lib/types";

interface WorldState {
  worldId: string | null;
  stage: WorldStage;
  steps: WorkflowStep[];
  logs: LogEntry[];
  worldPackage: WorldPackage | null;
  skyboxUrl: string | null;
  storyFeed: NarrativeSegment[];
  choices: StoryChoice[];
  isPaused: boolean;
  connectionStatus: "connected" | "disconnected";
  lastResponseTime: number | null;

  setWorldId: (id: string) => void;
  setStage: (stage: WorldStage) => void;
  setSteps: (steps: WorkflowStep[]) => void;
  addLogs: (logs: LogEntry[]) => void;
  setWorldPackage: (pkg: WorldPackage) => void;
  setSkyboxUrl: (url: string) => void;
  appendNarrative: (segments: NarrativeSegment[]) => void;
  setChoices: (choices: StoryChoice[]) => void;
  setIsPaused: (paused: boolean) => void;
  setConnectionStatus: (status: "connected" | "disconnected") => void;
  setLastResponseTime: (time: number) => void;
  reset: () => void;
}

const initialState = {
  worldId: null,
  stage: "generating" as WorldStage,
  steps: [],
  logs: [],
  worldPackage: null,
  skyboxUrl: null,
  storyFeed: [],
  choices: [],
  isPaused: false,
  connectionStatus: "connected" as const,
  lastResponseTime: null,
};

export const useWorldStore = create<WorldState>((set) => ({
  ...initialState,
  setWorldId: (id) => set({ worldId: id }),
  setStage: (stage) => set({ stage }),
  setSteps: (steps) => set({ steps }),
  addLogs: (logs) => set((s) => ({ logs: [...s.logs, ...logs.filter(l => !s.logs.some(e => e.ts === l.ts && e.msg === l.msg))] })),
  setWorldPackage: (pkg) => set({ worldPackage: pkg }),
  setSkyboxUrl: (url) => set({ skyboxUrl: url }),
  appendNarrative: (segments) => set((s) => ({ storyFeed: [...s.storyFeed, ...segments] })),
  setChoices: (choices) => set({ choices }),
  setIsPaused: (isPaused) => set({ isPaused }),
  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
  setLastResponseTime: (lastResponseTime) => set({ lastResponseTime }),
  reset: () => set(initialState),
}));
