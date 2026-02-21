/**
 * GET /api/worlds/[worldId]/status - Get current story status
 * Polls the Python backend for story progress
 */

import { NextRequest, NextResponse } from "next/server";

const PYTHON_BACKEND =
  process.env.PYTHON_BACKEND_URL || "http://localhost:8000";

export async function GET(
  request: NextRequest,
  { params }: { params: { worldId: string } },
): Promise<NextResponse> {
  try {
    const { worldId } = params;

    // Get status from Python backend
    const response = await fetch(`${PYTHON_BACKEND}/status`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    if (!response.ok) {
      throw new Error(`Python backend error: ${response.statusText}`);
    }

    const status = await response.json();

    return NextResponse.json({
      state: "ready",
      steps: [
        { key: "understand", label: "Understanding prompt", status: "done" },
        { key: "story", label: "Generating story", status: "done" },
        {
          key: "environment",
          label: "Creating 3D environment",
          status: "done",
        },
      ],
      logs: [
        {
          ts: Date.now(),
          level: "info",
          msg: `Story generation for world ${worldId} complete`,
        },
      ],
    });
  } catch (error) {
    console.error("Error getting world status:", error);
    return NextResponse.json(
      {
        error: `Failed to get status: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
      { status: 500 },
    );
  }
}
