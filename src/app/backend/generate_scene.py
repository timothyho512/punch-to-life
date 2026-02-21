"""
Scene generation module with user input prompts.
Handles LLM calls to generate story scenes, collect user input,
and track environment changes for 3D scene generation.
"""

from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage

# RAG is optional
try:
    from rag_memory import store_choice, retrieve_relevant
    _RAG_OK = True
except Exception:
    _RAG_OK = False

# Helper function to get user input for choices and commands
def prompt_quality_feedback(llm, prompt: str) -> bool:
    check = (
        "Is this story prompt detailed and robust enough for an interactive scene? "
        "If yes, reply 'yes'. If no, reply 'no' and then give a short suggestion for what to add or clarify. "
        "Prompt: " + prompt
    )
    response = llm.invoke(check)
    text = response.content.strip()
    if text.lower().startswith("yes"):
        return True, ""
    elif text.lower().startswith("no"):
        # Extract suggestion after 'no'
        suggestion = text[2:].strip(" :\n") if len(text) > 2 else ""
        return False, suggestion
    else:
        # fallback: treat as not good enough
        return False, text

def feedback_loop_generate_scene(llm, story_state, scene_number=0):
    """CLI-only interactive refinement loop (uses input())."""
    attempts = 0
    while True:
        user_prompt = input("Describe your story premise: ").strip()
        scene_number = story_state.get("scene_number", 1)
        store_choice(user_prompt, scene_number)

        previous_prompts = retrieve_relevant(user_prompt, k=5)
        all_prompts = previous_prompts + [user_prompt]
        aggregated_prompt = "\n".join(all_prompts)

        good_enough, feedback = prompt_quality_feedback(llm, aggregated_prompt)
        if good_enough or attempts >= 3:
            break
        print("Agent feedback:", feedback or "Please add more detail or clarify your prompt.")
        attempts += 1

    scene_text, options = generate_scene(llm, story_state, is_opening=True, trigger=user_prompt, rag_context=previous_prompts)
    store_choice(scene_text, scene_number)
    return scene_text, options


def check_and_refine_prompt(llm, user_prompt: str, existing_prompts: list[str] | None = None) -> tuple[bool, str, str]:
    """
    API-friendly prompt quality check.
    Returns (good_enough, feedback, aggregated_prompt).
    """
    previous_prompts = []
    if _RAG_OK:
        try:
            previous_prompts = retrieve_relevant(user_prompt, k=5)
        except Exception:
            pass

    all_prompts = (existing_prompts or []) + previous_prompts + [user_prompt]
    aggregated_prompt = "\n".join(all_prompts)

    if _RAG_OK:
        try:
            store_choice(user_prompt, 0)
        except Exception:
            pass

    good_enough, feedback = prompt_quality_feedback(llm, aggregated_prompt)
    return good_enough, feedback, aggregated_prompt

def get_initial_premise() -> str:
    """
    Prompt user for initial story premise.
    
    Returns:
        str: The story premise entered by the user
    """
    print("🌟 What is your story about? Enter a premise to begin.")
    print('   Example: "A lone astronaut finds an alien signal on Mars"\n')
    premise = input("Your story premise: ").strip()
    return premise


def generate_scene(
    llm: ChatOpenAI,
    story_state: dict,
    is_opening: bool,
    trigger: str,
    rag_context: list[str] | None = None,
) -> tuple[str, list[str]]:
    """
    Generate a SHORT story scene + 2 options using the LLM.
    Scenes are kept to 1-2 concise paragraphs for readability.
    Optionally enriched with RAG-retrieved past choices for continuity.

    Args:
        llm: Language model instance
        story_state: Global story state dictionary
        is_opening: Whether this is the opening scene
        trigger: Story premise (opening) or user choice (continuation)
        rag_context: Optional list of relevant past choices from RAG memory

    Returns:
        tuple: (scene_text, [option1, option2])
    """
    current_env = story_state.get("environment", {}).get("location_name", "unknown")

    # Build RAG context block if available
    rag_block = ""
    if rag_context:
        rag_lines = "\n".join(f"- {c}" for c in rag_context)
        rag_block = f"""
Relevant past choices (use these to maintain narrative consistency — reference or callback to them naturally if fitting):
{rag_lines}
"""

    if is_opening:
        prompt = f"""You are a creative and immersive story writer.

Write a SHORT, punchy OPENING SCENE for an interactive story with this premise:
"{trigger}"

IMPORTANT RULES:
- Write ONLY 1-2 short paragraphs (4-6 sentences MAX). Be vivid but concise.
- Set the scene, introduce the protagonist, and hook the reader quickly.
- Clearly establish WHERE the scene takes place (the location/setting).
- Then offer EXACTLY 2 meaningful choices.

Use this EXACT format:
LOCATION: [one-line location name, e.g. "Starlight Park at sunset" or "A cozy downtown café"]
SCENE:
[short scene text here — 1-2 paragraphs, 4-6 sentences max]

OPTION 1: [first choice - one clear sentence]
OPTION 2: [second choice - one clear sentence]"""
    else:
        recent_history = "\n".join(
            [f"Scene {i+1}: ...player chose → {opt}"
             for i, (_, opt) in enumerate(story_state["history"][-3:])]
        )
        prompt = f"""You are a creative and immersive story writer continuing an interactive story.

Original premise: "{story_state['context']}"
Current location: "{current_env}"

Recent story decisions:
{recent_history}
{rag_block}
The player just chose: "{trigger}"

IMPORTANT RULES:
- Write ONLY 1-2 short paragraphs (4-6 sentences MAX). Be vivid but concise.
- Make consequences of the choice feel real. Maintain tension.
- If the choice naturally leads to a NEW location, state the new location.
  If the characters STAY in the same place, keep the same location.
- Weave in subtle references to past choices when they naturally fit — this makes the story feel connected.
- Then offer EXACTLY 2 new choices.

Use this EXACT format:
LOCATION: [current location — only change if the story moved somewhere new]
SCENE:
[short scene text here — 1-2 paragraphs, 4-6 sentences max]

OPTION 1: [first choice - one clear sentence]
OPTION 2: [second choice - one clear sentence]"""

    response = llm.invoke([HumanMessage(content=prompt)])
    text = response.content

    # --- Parse response ---
    scene_text = ""
    options = ["Push forward boldly", "Proceed with caution"]  # fallback
    new_location = None

    # Extract LOCATION
    if "LOCATION:" in text:
        loc_line = text.split("LOCATION:", 1)[1]
        if "SCENE:" in loc_line:
            new_location = loc_line.split("SCENE:", 1)[0].strip()
        else:
            new_location = loc_line.split("\n", 1)[0].strip()

    # Extract SCENE + OPTIONS
    if "SCENE:" in text:
        after_scene = text.split("SCENE:", 1)[1]
        if "OPTION 1:" in after_scene:
            scene_part, opts_part = after_scene.split("OPTION 1:", 1)
            scene_text = scene_part.strip()
            if "OPTION 2:" in opts_part:
                opt1, opt2 = opts_part.split("OPTION 2:", 1)
                options = [opt1.strip(), opt2.strip()]
        else:
            scene_text = after_scene.strip()
    else:
        scene_text = text.strip()

    # --- Update environment if location changed ---
    if new_location:
        _maybe_update_environment(llm, story_state, new_location)

    return scene_text, options


def _maybe_update_environment(
    llm: ChatOpenAI,
    story_state: dict,
    new_location: str,
):
    """
    Compare new location to current environment.
    Only regenerate the 3D environment prompt if the location actually changed.
    """
    current_env = story_state.get("environment", {})
    old_location = current_env.get("location_name", "")

    if old_location and _locations_are_same(old_location, new_location):
        return

    env_prompt = generate_environment_prompt(llm, story_state, new_location)

    story_state["environment"] = {
        "location_name": new_location,
        "environment_prompt": env_prompt,
        "since_scene": story_state["scene_number"],
    }

    print(f"\n🌍 Environment changed → {new_location}")
    print(f"   3D Prompt: {env_prompt[:120]}...\n")


def _locations_are_same(loc_a: str, loc_b: str) -> bool:
    """
    Simple heuristic to check if two location strings refer to the same place.
    Compares lowercased, stripped versions and checks for high word overlap.
    """
    a_words = set(loc_a.lower().strip().split())
    b_words = set(loc_b.lower().strip().split())
    if not a_words or not b_words:
        return False
    overlap = len(a_words & b_words)
    smaller = min(len(a_words), len(b_words))
    return (overlap / smaller) >= 0.6


def generate_environment_prompt(
    llm: ChatOpenAI,
    story_state: dict,
    location_name: str,
) -> str:
    """
    Generate a detailed 3D environment/scene description prompt
    suitable for feeding into a 3D environment generation tool.
    """
    prompt = f"""You are a 3D environment art director. Given a story location, produce a SINGLE detailed prompt
that a 3D scene generation tool can use to build the environment.

Story premise: "{story_state.get('context', '')}"
Location: "{location_name}"
Current scene text: "{story_state.get('current_scene', '')[:300]}"

Generate a prompt that includes:
- Setting & architecture (what structures/terrain are present)
- Lighting & time of day (golden hour, neon night, overcast, etc.)
- Atmosphere & mood (fog, rain, warmth, tension)
- Key props & details (furniture, vehicles, plants, signs)
- Color palette (dominant colors)
- Camera perspective suggestion (eye-level, overhead, cinematic wide)

Output ONLY the prompt text — no labels, no bullet points, just one flowing descriptive paragraph (3-5 sentences).
"""

    response = llm.invoke([HumanMessage(content=prompt)])
    return response.content.strip()