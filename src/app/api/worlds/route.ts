/**
 * POST /api/worlds - Start a new story with prompt refinement
 *
 * Calls Python /start which either:
 *   - Returns feedback asking for more detail (needs_refinement)
 *   - Returns a generated scene (ready)
 */

import { NextRequest, NextResponse } from "next/server";

const PYTHON_BACKEND =
  process.env.PYTHON_BACKEND_URL || "http://localhost:8000";

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { prompt } = body;

    if (!prompt || prompt.trim().length < 10) {
      return NextResponse.json(
        { state: "failed", error: "Prompt must be at least 10 characters" },
        { status: 400 },
      );
    }

    // Initialize the Python backend if needed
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

    // Call Python /start
    const startResponse = await fetch(`${PYTHON_BACKEND}/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ premise: prompt }),
    });

    if (!startResponse.ok) {
      throw new Error(`Python backend error: ${startResponse.statusText}`);
    }

    const data = await startResponse.json();

    // Backend wants more detail
    if (data.status === "needs_refinement") {
      return NextResponse.json({
        state: "needs_refinement",
        feedback: data.feedback,
        attempt: data.attempt,
      });
    }

    // Scene is ready
    const worldId = `world-${Date.now()}`;
    return NextResponse.json({
      worldId,
      state: "ready",
      initialStory: {
        narrative: data.scene_text || "Your story begins...",
        choices: (data.options || []).map(
          (option: string, idx: number) => ({
            id: `choice-${idx}`,
            text: option,
          }),
        ),
      },
      environment: data.environment || {
        location_name: "Story World",
        environment_prompt: prompt,
        since_scene: 0,
      },
      skyboxUrl: data.skybox_url || "",
    });
  } catch (error) {
    console.error("Error creating world:", error);
    return NextResponse.json(
      {
        state: "failed",
        error: `Server error: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
      { status: 500 },
    );
  }
}
