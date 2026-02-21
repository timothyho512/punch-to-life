"""
API Server for Interactive Story Generator
Run with: uvicorn server:app --reload
"""

import os
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import uvicorn

from storytelling import initialize_agent, register_story_premise, story_state
from generate_scene import generate_scene
from rag_memory import store_choice, retrieve_relevant

app = FastAPI(
    title="Interactive Story API",
    description="API for LangGraph ReAct Agent interactive story generator with RAG memory.",
)

# ─────────────────────────────────────────────
# Global references for the active session
# ─────────────────────────────────────────────
agent_executor = None
agent_llm = None


# ─────────────────────────────────────────────
# Request Models
# ─────────────────────────────────────────────
class InitRequest(BaseModel):
    api_key: str
    gemini_api_key: str = ""  # optional — needed for RAG embeddings


class StartRequest(BaseModel):
    premise: str


class ChoiceRequest(BaseModel):
    choice: int  # 1 or 2


# ─────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────
def _env_payload() -> dict:
    """Return current environment info as a dict."""
    env = story_state.get("environment", {})
    return {
        "location_name": env.get("location_name", ""),
        "environment_prompt": env.get("environment_prompt", ""),
        "since_scene": env.get("since_scene", 0),
    }


def _scene_response(chosen_action: str | None = None) -> dict:
    """Build a standardised scene response payload."""
    payload = {
        "scene_number": story_state["scene_number"],
        "scene_text": story_state["current_scene"],
        "options": story_state["options"],
        "environment": _env_payload(),
    }
    if chosen_action is not None:
        payload["chosen_action"] = chosen_action
    return payload


# ─────────────────────────────────────────────
# API Endpoints
# ─────────────────────────────────────────────

@app.post("/init")
def init_system(req: InitRequest):
    """Initializes the OpenAI LLM, LangGraph Agent, and (optionally) RAG embeddings."""
    global agent_executor, agent_llm

    # Set Gemini key for RAG embeddings if provided
    if req.gemini_api_key:
        os.environ["GEMINI_API_KEY"] = req.gemini_api_key

    try:
        agent_llm, agent_executor = initialize_agent(req.api_key)
        return {"status": "success", "message": "Agent initialized successfully."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Initialization failed: {str(e)}")


@app.post("/start")
def start_story_endpoint(req: StartRequest):
    """Starts a new story based on a premise."""
    if not agent_executor:
        raise HTTPException(status_code=400, detail="System not initialized. Call /init first.")

    # Register premise via agent tools
    register_story_premise(agent_executor, req.premise)

    # Generate opening scene
    scene_text, options = generate_scene(
        agent_llm, story_state, is_opening=True, trigger=req.premise
    )
    story_state["current_scene"] = scene_text
    story_state["options"] = options

    return _scene_response()


@app.post("/choose")
def make_choice(req: ChoiceRequest):
    """Advances the story based on player choice (1 or 2)."""
    if not story_state.get("active"):
        raise HTTPException(status_code=400, detail="No active story. Call /start first.")
    if req.choice not in [1, 2]:
        raise HTTPException(status_code=400, detail="Choice must be 1 or 2.")

    chosen_text = story_state["options"][req.choice - 1]

    # Store choice in RAG memory
    try:
        store_choice(chosen_text, story_state["scene_number"])
    except Exception:
        pass  # RAG is optional — don't block the story

    # Let agent log the choice
    agent_executor(str(req.choice))

    # Retrieve relevant past choices for richer context
    rag_context = []
    try:
        rag_context = retrieve_relevant(chosen_text, k=3)
    except Exception:
        pass

    # Generate continuation (RAG context injected inside generate_scene)
    scene_text, options = generate_scene(
        agent_llm,
        story_state,
        is_opening=False,
        trigger=chosen_text,
        rag_context=rag_context,
    )
    story_state["current_scene"] = scene_text
    story_state["options"] = options

    return _scene_response(chosen_action=chosen_text)


@app.get("/status")
def get_status():
    """Returns the current story status."""
    if not agent_executor:
        return {"status": "System uninitialized."}

    status_msg = agent_executor("show story status")
    return {
        "status": status_msg,
        "environment": _env_payload(),
    }


@app.get("/env")
def get_environment():
    """Returns the current 3D environment prompt."""
    return _env_payload()


if __name__ == "__main__":
    print("🚀 Starting API server on http://localhost:8000")
    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=True)