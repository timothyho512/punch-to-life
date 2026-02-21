/**
 * POST /api/worlds/refine - Continue prompt refinement
 *
 * Sends additional context to Python /refine which either:
 *   - Returns more feedback (needs_refinement)
 *   - Returns a generated scene (ready)
 */

import { NextRequest, NextResponse } from "next/server";

const PYTHON_BACKEND =
  process.env.PYTHON_BACKEND_URL || "http://localhost:8000";

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { additionalContext } = body;

    if (!additionalContext || additionalContext.trim().length === 0) {
      return NextResponse.json(
        { state: "failed", error: "Additional context is required" },
        { status: 400 },
      );
    }

    const response = await fetch(`${PYTHON_BACKEND}/refine`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ additional_context: additionalContext }),
    });

    if (!response.ok) {
      throw new Error(`Python backend error: ${response.statusText}`);
    }

    const data = await response.json();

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
        environment_prompt: "",
        since_scene: 0,
      },
      skyboxUrl: data.skybox_url || "",
    });
  } catch (error) {
    console.error("Error refining prompt:", error);
    return NextResponse.json(
      {
        state: "failed",
        error: `Server error: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
      { status: 500 },
    );
  }
}
