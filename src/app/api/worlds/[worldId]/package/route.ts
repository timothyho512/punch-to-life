/**
 * GET /api/worlds/[worldId]/package - Get the complete world package
 * Returns story scene data and static skybox for the viewer
 */

import { NextRequest, NextResponse } from "next/server";

const PYTHON_BACKEND =
  process.env.PYTHON_BACKEND_URL || "http://localhost:8000";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ worldId: string }> },
): Promise<NextResponse> {
  try {
    const { worldId } = await params;

    // Get current scene + environment from Python backend
    const sceneResponse = await fetch(`${PYTHON_BACKEND}/scene`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    let sceneData = {
      scene_number: 1,
      scene_text: "Your story begins...",
      options: [] as string[],
      environment: {
        location_name: "Story World",
        environment_prompt: "",
        since_scene: 0,
      },
    };

    if (sceneResponse.ok) {
      sceneData = await sceneResponse.json();
    }

    const env = sceneData.environment || {
      location_name: "Story World",
      environment_prompt: "",
      since_scene: 0,
    };

    return NextResponse.json({
      worldId,
      title: env.location_name || "Story World",
      skybox: {
        equirectUrl: (sceneData as Record<string, unknown>).skybox_url as string || "/demo-pano.jpg",
      },
      assets: {
        baseUrl: "/assets",
        manifestUrl: "/manifest.json",
      },
      sceneSpecUrl: "/scene.json",
      initialStory: {
        narrative: sceneData.scene_text || "Your story begins...",
        choices: (sceneData.options || []).map(
          (option: string, idx: number) => ({
            id: `choice-${idx}`,
            text: option,
          }),
        ),
      },
    });
  } catch (error) {
    console.error("Error getting world package:", error);
    return NextResponse.json(
      {
        error: `Failed to get world: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      },
      { status: 500 },
    );
  }
}
