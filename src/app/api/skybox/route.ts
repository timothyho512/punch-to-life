/**
 * GET /api/skybox - Poll for skybox generation status
 */

import { NextResponse } from "next/server";

const PYTHON_BACKEND =
  process.env.PYTHON_BACKEND_URL || "http://localhost:8000";

export async function GET(): Promise<NextResponse> {
  try {
    const res = await fetch(`${PYTHON_BACKEND}/skybox`);
    if (!res.ok) {
      return NextResponse.json({ status: "idle", url: "" });
    }
    const data = await res.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ status: "idle", url: "" });
  }
}
