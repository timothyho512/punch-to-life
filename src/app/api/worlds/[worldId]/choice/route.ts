/**
 * POST /api/worlds/[worldId]/choice - Submit a player choice
 * Sends choice to Python backend and gets next story segment
 */

import { NextRequest, NextResponse } from "next/server";

const PYTHON_BACKEND =
  process.env.PYTHON_BACKEND_URL || "http://localhost:8000";

interface ChoiceRequest {
  choiceId?: string;
  choiceIndex?: number;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ worldId: string }> },
): Promise<NextResponse> {
  try {
    await params;
    const body = (await request.json()) as ChoiceRequest;

    // Derive index from choiceId ("choice-0" → 0) or use choiceIndex directly
    const choiceIndex =
      body.choiceIndex ?? parseInt(body.choiceId?.split("-").pop() || "0", 10);

    if (choiceIndex !== 0 && choiceIndex !== 1) {
      return NextResponse.json(
        { error: "Invalid choice. Must be 0 or 1" },
        { status: 400 },
      );
    }

    // Call Python backend with choice (1-indexed)
    const response = await fetch(`${PYTHON_BACKEND}/choose`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ choice: choiceIndex + 1 }),
    });

    if (!response.ok) {
      throw new Error(`Python backend error: ${response.statusText}`);
    }

    const storyData = await response.json();

    return NextResponse.json({
      narrativeDelta: [
        {
          type: "narration",
          text: storyData.scene_text || "The story continues...",
        },
      ],
      nextChoices: (storyData.options || []).map(
        (option: string, idx: number) => ({
          id: `choice-${idx}`,
          text: option,
        }),
      ),
      sceneDelta: storyData.environment || {},
    });
  } catch (error) {
    console.error("Error processing choice:", error);
    return NextResponse.json(
      {
        error: `Failed to process choice: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      },
      { status: 500 },
    );
  }
}
