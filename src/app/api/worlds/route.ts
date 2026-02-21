/**
 * Bridge between Next.js frontend and Python backend (server.py)
 *
 * POST /api/worlds - Create a new world/story with a prompt
 * This endpoint:
 * 1. Receives prompt from frontend
 * 2. Calls Python backend at http://localhost:8000/start
 * 3. Returns world ID and initial story
 */

import { NextRequest, NextResponse } from "next/server";

const PYTHON_BACKEND =
  process.env.PYTHON_BACKEND_URL || "http://localhost:8000";

interface CreateWorldRequest {
  prompt: string;
  genre?: string;
  visualStyle?: string;
  worldSize?: string;
  images?: string[];
}

interface WorldResponse {
  worldId: string;
  state: "running" | "ready" | "failed";
  initialStory?: {
    narrative: string;
    choices: Array<{ id: string; text: string }>;
  };
  environment?: {
    location_name: string;
    environment_prompt: string;
    since_scene: number;
  };
  error?: string;
}

export async function POST(
  request: NextRequest,
): Promise<NextResponse<WorldResponse>> {
  try {
    const body = (await request.json()) as CreateWorldRequest;
    const { prompt } = body;

    if (!prompt || prompt.trim().length < 10) {
      return NextResponse.json(
        {
          worldId: "",
          state: "failed",
          error: "Prompt must be at least 10 characters",
        },
        { status: 400 },
      );
    }

    // First, initialize the Python backend if needed
    try {
      await fetch(`${PYTHON_BACKEND}/init`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: process.env.OPENAI_API_KEY || "",
          gemini_api_key: process.env.GEMINI_API_KEY || "",
        }),
      });
    } catch (e) {
      console.log("Init call (may already be initialized):", e);
    }

    // Call Python backend to start story
    const startResponse = await fetch(`${PYTHON_BACKEND}/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ premise: prompt }),
    });

    if (!startResponse.ok) {
      throw new Error(`Python backend error: ${startResponse.statusText}`);
    }

    const storyData = await startResponse.json();

    // Generate a unique world ID
    const worldId = `world-${Date.now()}`;

    // Transform Python backend response to frontend format
    const response: WorldResponse = {
      worldId,
      state: "ready",
      initialStory: {
        narrative: storyData.scene_text || "Your story begins...",
        choices: (storyData.options || []).map(
          (option: string, idx: number) => ({
            id: `choice-${idx}`,
            text: option,
          }),
        ),
      },
      environment: storyData.environment || {
        location_name: "Story World",
        environment_prompt: prompt,
        since_scene: 0,
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error creating world:", error);
    return NextResponse.json(
      {
        worldId: "",
        state: "failed",
        error: `Server error: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
      { status: 500 },
    );
  }
}
