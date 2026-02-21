/**
 * GET /api/worlds/[worldId]/status - Get current story status
 * Since story generation is synchronous via /start, this always returns "ready"
 */

import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ worldId: string }> },
): Promise<NextResponse> {
  const { worldId } = await params;

  // Story is generated synchronously in the /worlds POST call,
  // so by the time polling reaches here, it's always ready
  return NextResponse.json({
    state: "ready",
    steps: [
      { key: "understand", label: "Understanding prompt", status: "done" },
      { key: "story", label: "Generating story", status: "done" },
      { key: "environment", label: "Building environment", status: "done" },
    ],
    logs: [
      {
        ts: Date.now(),
        level: "info",
        msg: `Story for ${worldId} is ready`,
      },
    ],
  });
}
