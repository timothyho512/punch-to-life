"""
API Server for Interactive Story Generator
Run with: uvicorn server:app --reload
"""

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import uvicorn

# Import functions from your existing files
from storytelling import initialize_agent, register_story_premise, story_state
from generate_scene import generate_scene

app = FastAPI(
    title="Interactive Story API",
    description="API for LangGraph ReAct Agent interactive story generator."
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

class StartRequest(BaseModel):
    premise: str

class ChoiceRequest(BaseModel):
    choice: int  # Expecting 1 or 2

# ─────────────────────────────────────────────
# API Endpoints
# ─────────────────────────────────────────────

@app.post("/init")
def init_system(req: InitRequest):
    """Initializes the OpenAI LLM and LangGraph Agent."""
    global agent_executor, agent_llm
    
    try:
        agent_llm, agent_executor = initialize_agent(req.api_key)
        return {"status": "success", "message": "Agent initialized successfully."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Initialization failed: {str(e)}")

@app.post("/start")
def start_story(req: StartRequest):
    """Starts a new story based on a premise."""
    if not agent_executor:
        raise HTTPException(status_code=400, detail="System not initialized. Call /init first with your API key.")
    
    # Register the premise using your existing tool logic
    register_story_premise(agent_executor, req.premise)
    
    # Generate the opening scene
    scene_text, options = generate_scene(agent_llm, story_state, is_opening=True, trigger=req.premise)
    
    # Update global state
    story_state["current_scene"] = scene_text
    story_state["options"] = options
    
    return {
        "scene_number": story_state["scene_number"],
        "scene_text": scene_text,
        "options": options
    }

@app.post("/choose")
def make_choice(req: ChoiceRequest):
    """Advances the story based on player choice (1 or 2)."""
    if not story_state.get("active"):
        raise HTTPException(status_code=400, detail="No active story. Call /start first.")
    
    if req.choice not in [1, 2]:
        raise HTTPException(status_code=400, detail="Choice must be 1 or 2.")
    
    # Get the text of the chosen option
    chosen_text = story_state["options"][req.choice - 1]
    
    # Let the LangGraph agent log the choice in state via your tools
    agent_executor(str(req.choice))
    
    # Generate the continuation scene
    scene_text, options = generate_scene(agent_llm, story_state, is_opening=False, trigger=chosen_text)
    
    # Update global state
    story_state["current_scene"] = scene_text
    story_state["options"] = options
    
    return {
        "scene_number": story_state["scene_number"],
        "chosen_action": chosen_text,
        "scene_text": scene_text,
        "options": options
    }

@app.get("/status")
def get_status():
    """Returns the current status of the story."""
    if not agent_executor:
        return {"status": "System uninitialized."}
    
    # Use your agent to fetch the status
    status_msg = agent_executor("show story status")
    return {"status": status_msg}

if __name__ == "__main__":
    print("🚀 Starting API server on http://localhost:8000")
    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=True)