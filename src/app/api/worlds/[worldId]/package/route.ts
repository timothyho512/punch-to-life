/**
 * GET /api/worlds/[worldId] - Get the complete world package
 * Returns the 3D environment prompt and scene data for the viewer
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

    // Get environment from Python backend
    const envResponse = await fetch(`${PYTHON_BACKEND}/env`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    let environment = {
      location_name: "Story World",
      environment_prompt: "A mysterious fantasy world",
      since_scene: 0,
    };

    if (envResponse.ok) {
      environment = await envResponse.json();
    }

    // Return world package with 3D scene info
    return NextResponse.json({
      worldId,
      title: environment.location_name,
      // For now, use the demo panorama as skybox
      skybox: {
        equirectUrl: "/demo-pano.jpg",
      },
      assets: {
        baseUrl: "/assets",
        manifestUrl: "/manifest.json",
      },
      sceneSpecUrl: "/scene.json",
      initialStory: {
        narrative: environment.environment_prompt,
        choices: [
          { id: "explore-1", text: "Look around" },
          { id: "explore-2", text: "Move forward" },
        ],
      },
      // 3D environment data that can be used by SparkViewer
      environment3d: {
        type: "panorama",
        source: "/demo-pano.jpg",
        prompt: environment.environment_prompt,
        metadata: {
          location: environment.location_name,
          sceneNumber: environment.since_scene,
        },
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
