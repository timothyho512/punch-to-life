from langchain.tools import tool

# ─────────────────────────────────────────────
# Tools
# ─────────────────────────────────────────────

# Reference to the global story_state (set by storytelling.py)
story_state = None

def set_story_state(state):
    """Set the story_state reference for all tools."""
    global story_state
    story_state = state

@tool
def start_story(story_context: str) -> str:
    """
    Initialize a new interactive story with the given premise/context.
    Call this when the user provides their story idea for the first time.
    Input: the user's story premise or context string.
    """
    story_state["context"] = story_context
    story_state["scene_number"] = 1
    story_state["active"] = True
    story_state["history"] = []
    story_state["environment"] = {
        "location_name": "",
        "environment_prompt": "",
        "since_scene": 0,
    }
    return f"Story initialized with context: '{story_context}'. Scene 1 will be generated."


@tool
def choose_option(choice: str) -> str:
    """
    Advance the story based on the player's choice.
    Input: '1' or '2' corresponding to the displayed options.
    """
    if not story_state["active"]:
        return "ERROR: No active story. Start a story first."
    if choice not in ["1", "2"]:
        return "ERROR: Choice must be '1' or '2'."
    if not story_state["options"]:
        return "ERROR: No options available yet."

    idx = int(choice) - 1
    selected = story_state["options"][idx]
    story_state["history"].append((story_state["current_scene"], selected))
    story_state["scene_number"] += 1
    return f"Player chose option {choice}: '{selected}'. Scene {story_state['scene_number']} will be generated."


@tool
def get_story_status(query: str) -> str:
    """
    Returns a summary of the current story progress including environment info.
    Input: any string (ignored).
    """
    if not story_state["active"]:
        return "No story is currently active."

    history_lines = "\n".join(
        [f"  Scene {i+1} → Chose: {opt}" for i, (_, opt) in enumerate(story_state["history"])]
    ) or "  (no choices made yet)"

    env = story_state.get("environment", {})
    env_info = f"Current environment: {env.get('location_name', 'unknown')} (since scene {env.get('since_scene', '?')})"

    return (
        f"Active story: '{story_state['context']}'\n"
        f"Current scene: #{story_state['scene_number']}\n"
        f"{env_info}\n"
        f"Decision history:\n{history_lines}\n"
        f"Current options: {story_state['options']}"
    )