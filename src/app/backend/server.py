"""
API Server for Interactive Story Generator
Run with: uvicorn server:app --reload
"""

import os
import threading
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn

# Load .env from project root (3 levels up from src/app/backend/)
load_dotenv(Path(__file__).resolve().parents[3] / ".env")

from storytelling import initialize_agent, register_story_premise, story_state
from generate_scene import generate_scene, check_and_refine_prompt

# RAG is optional — gracefully degrade if Gemini key missing
try:
    from rag_memory import store_choice, retrieve_relevant
    RAG_AVAILABLE = True
except Exception:
    RAG_AVAILABLE = False

# Skybox generation is optional — needs BLOCKADE_API_KEY
try:
    from generate_skybox import generate_skybox
    _blockade_key = os.environ.get("BLOCKADE_API_KEY", "")
    SKYBOX_AVAILABLE = bool(_blockade_key)
    print(f"✅ Skybox module loaded, key={'set (' + _blockade_key[:8] + '...)' if _blockade_key else 'MISSING'}, available={SKYBOX_AVAILABLE}")
except Exception as e:
    SKYBOX_AVAILABLE = False
    print(f"⚠ Skybox module failed to load: {e}")
    

app = FastAPI(
    title="Interactive Story API",
    description="API for LangGraph ReAct Agent interactive story generator with RAG memory.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─────────────────────────────────────────────
# Global references for the active session
# ─────────────────────────────────────────────
agent_executor = None
agent_llm = None

# Prompt refinement session (multi-round)
prompt_session = {
    "prompts": [],       # list of user prompts accumulated
    "attempt": 0,        # current refinement round (0-3)
    "aggregated": "",    # combined prompt so far
}

# Skybox background generation state
skybox_state = {
    "status": "idle",    # idle | generating | ready | failed
    "url": "",
    "thumb_url": "",
    "depth_url": "",
    "error": "",
}


# ─────────────────────────────────────────────
# Request Models
# ─────────────────────────────────────────────
class InitRequest(BaseModel):
    api_key: str
    gemini_api_key: str = ""  # optional — needed for RAG embeddings


class StartRequest(BaseModel):
    premise: str


class RefineRequest(BaseModel):
    additional_context: str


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
    env = _env_payload()
    payload = {
        "scene_number": story_state["scene_number"],
        "scene_text": story_state["current_scene"],
        "options": story_state["options"],
        "environment": env,
    }
    if chosen_action is not None:
        payload["chosen_action"] = chosen_action

    # Kick off skybox generation in background (non-blocking)
    env_prompt = env.get("environment_prompt", "")
    if SKYBOX_AVAILABLE and env_prompt and skybox_state["status"] != "generating":
        _start_skybox_background(env_prompt)

    # Include skybox URL if already ready
    if skybox_state["status"] == "ready" and skybox_state["url"]:
        payload["skybox_url"] = skybox_state["url"]

    return payload


def _start_skybox_background(env_prompt: str):
    """Start skybox generation in a background thread."""
    skybox_state["status"] = "generating"
    skybox_state["url"] = ""
    skybox_state["error"] = ""
    print(f"🎨 Starting background skybox for: {env_prompt[:100]}...")

    def _run():
        try:
            result = generate_skybox(env_prompt)
            skybox_state["url"] = result["file_url"]
            skybox_state["thumb_url"] = result.get("thumb_url", "")
            skybox_state["depth_url"] = result.get("depth_map_url", "")
            skybox_state["status"] = "ready"
            print(f"✅ Skybox ready: {result['file_url'][:80]}...")
        except Exception as e:
            skybox_state["status"] = "failed"
            skybox_state["error"] = str(e)
            print(f"❌ Skybox generation failed: {e}")

    threading.Thread(target=_run, daemon=True).start()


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
    """
    Start the prompt refinement flow.
    Checks prompt quality — returns feedback if not detailed enough,
    or generates the scene if it's good (or after 3 rounds).
    """
    if not agent_executor:
        raise HTTPException(status_code=400, detail="System not initialized. Call /init first.")

    # Reset prompt session
    prompt_session["prompts"] = [req.premise]
    prompt_session["attempt"] = 1
    prompt_session["aggregated"] = req.premise

    # Check quality
    good_enough, feedback, aggregated = check_and_refine_prompt(
        agent_llm, req.premise
    )
    prompt_session["aggregated"] = aggregated

    if not good_enough and prompt_session["attempt"] < 3:
        return {
            "status": "needs_refinement",
            "feedback": feedback or "Please add more detail to your prompt.",
            "attempt": prompt_session["attempt"],
        }

    # Good enough (or fallback) — generate scene
    return _generate_and_return(aggregated)


@app.post("/refine")
def refine_prompt(req: RefineRequest):
    """
    Continue the refinement flow with additional user context.
    """
    if not agent_executor:
        raise HTTPException(status_code=400, detail="System not initialized. Call /init first.")

    prompt_session["prompts"].append(req.additional_context)
    prompt_session["attempt"] += 1

    good_enough, feedback, aggregated = check_and_refine_prompt(
        agent_llm,
        req.additional_context,
        existing_prompts=prompt_session["prompts"][:-1],
    )
    prompt_session["aggregated"] = aggregated

    if not good_enough and prompt_session["attempt"] < 3:
        return {
            "status": "needs_refinement",
            "feedback": feedback or "Please add more detail.",
            "attempt": prompt_session["attempt"],
        }

    # Good enough or max attempts reached — generate scene
    return _generate_and_return(aggregated)


def _generate_and_return(aggregated_prompt: str) -> dict:
    """Register premise, generate opening scene, return response."""
    register_story_premise(agent_executor, aggregated_prompt)

    scene_text, options = generate_scene(
        agent_llm, story_state, is_opening=True, trigger=aggregated_prompt
    )
    story_state["current_scene"] = scene_text
    story_state["options"] = options

    resp = _scene_response()
    resp["status"] = "ready"
    return resp


@app.post("/choose")
def make_choice(req: ChoiceRequest):
    """Advances the story based on player choice (1 or 2)."""
    if not story_state.get("active"):
        raise HTTPException(status_code=400, detail="No active story. Call /start first.")
    if req.choice not in [1, 2]:
        raise HTTPException(status_code=400, detail="Choice must be 1 or 2.")

    chosen_text = story_state["options"][req.choice - 1]

    # Store choice in RAG memory
    if RAG_AVAILABLE:
        try:
            store_choice(chosen_text, story_state["scene_number"])
        except Exception:
            pass

    # Let agent log the choice
    agent_executor(str(req.choice))

    # Retrieve relevant past choices for richer context
    rag_context = []
    if RAG_AVAILABLE:
        try:
            rag_context = retrieve_relevant(chosen_text, k=3)
        except Exception:
            pass

    # Generate continuation
    scene_text, options = generate_scene(
        agent_llm,
        story_state,
        is_opening=False,
        trigger=chosen_text,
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


@app.get("/scene")
def get_current_scene():
    """Returns the current scene state (text, options, environment)."""
    return _scene_response()


@app.get("/skybox")
def get_skybox():
    """Returns the current skybox generation status."""
    return {
        "status": skybox_state["status"],
        "url": skybox_state["url"],
        "thumb_url": skybox_state["thumb_url"],
        "depth_url": skybox_state["depth_url"],
        "error": skybox_state["error"],
    }


@app.get("/env")
def get_environment():
    """Returns the current 3D environment prompt."""
    return _env_payload()


if __name__ == "__main__":
    print("🚀 Starting API server on http://localhost:8000")
    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=True)