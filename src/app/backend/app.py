"""
Interactive Story Generator - LangGraph ReAct Agent
=====================================================
An AI-powered interactive story where you choose your path.
Uses LangGraph ReAct agent with OpenAI GPT.
"""

from langchain_openai import ChatOpenAI
from langchain_core.tools import tool
from langchain_core.messages import HumanMessage, SystemMessage
from langgraph.prebuilt import create_react_agent
from langgraph.checkpoint.memory import MemorySaver

# ─────────────────────────────────────────────
# Global story state
# ─────────────────────────────────────────────
story_state = {
    "context": "",
    "history": [],       # list of (scene_text, chosen_option)
    "current_scene": "",
    "options": [],
    "scene_number": 0,
    "active": False,
}


# ─────────────────────────────────────────────
# Tools
# ─────────────────────────────────────────────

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
    Returns a summary of the current story progress.
    Input: any string (ignored).
    """
    if not story_state["active"]:
        return "No story is currently active."

    history_lines = "\n".join(
        [f"  Scene {i+1} → Chose: {opt}" for i, (_, opt) in enumerate(story_state["history"])]
    ) or "  (no choices made yet)"

    return (
        f"Active story: '{story_state['context']}'\n"
        f"Current scene: #{story_state['scene_number']}\n"
        f"Decision history:\n{history_lines}\n"
        f"Current options: {story_state['options']}"
    )


# ─────────────────────────────────────────────
# Scene generation (direct LLM call, no agent)
# ─────────────────────────────────────────────

def generate_scene(llm: ChatOpenAI, is_opening: bool, trigger: str) -> tuple[str, list[str]]:
    """Generate a story scene + 2 options using the LLM directly."""

    if is_opening:
        prompt = f"""You are a creative and immersive story writer.

Write an engaging OPENING SCENE for an interactive story with this premise:
"{trigger}"

Write 3-4 vivid paragraphs that set the atmosphere, introduce the protagonist, and hook the reader.
Then offer the player EXACTLY 2 meaningful choices.

Use this EXACT format:
SCENE:
[scene text here]

OPTION 1: [first choice - one clear sentence]
OPTION 2: [second choice - one clear sentence]"""
    else:
        recent_history = "\n".join(
            [f"Scene {i+1}: ...player chose → {opt}"
             for i, (_, opt) in enumerate(story_state["history"][-3:])]
        )
        prompt = f"""You are a creative and immersive story writer continuing an interactive story.

Original premise: "{story_state['context']}"

Recent story decisions:
{recent_history}

The player just chose: "{trigger}"

Continue the story with 3-4 vivid paragraphs that naturally follow this choice.
Make consequences feel real and meaningful. Maintain narrative tension.
Offer EXACTLY 2 new choices at the end.

Use this EXACT format:
SCENE:
[scene text here]

OPTION 1: [first choice - one clear sentence]
OPTION 2: [second choice - one clear sentence]"""

    response = llm.invoke([HumanMessage(content=prompt)])
    text = response.content

    # Parse the structured response
    scene_text = ""
    options = ["Push forward boldly", "Proceed with caution"]  # safe fallback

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

    return scene_text, options


# ─────────────────────────────────────────────
# Display helpers
# ─────────────────────────────────────────────

def print_banner():
    print("\n" + "═" * 62)
    print("   📖  INTERACTIVE STORY GENERATOR  📖")
    print("   Powered by LangGraph ReAct + OpenAI")
    print("═" * 62 + "\n")


def display_scene(scene_text: str, options: list[str], scene_num: int):
    print(f"\n{'─' * 62}")
    print(f"  ✦ SCENE {scene_num}")
    print(f"{'─' * 62}\n")
    # Word-wrap at ~60 chars for readability
    words = scene_text.split()
    line = ""
    for word in words:
        if len(line) + len(word) + 1 > 60:
            print("  " + line)
            line = word
        else:
            line = (line + " " + word).strip()
    if line:
        print("  " + line)
    print(f"\n{'─' * 62}")
    print("  What do you do?\n")
    print(f"  [1] {options[0]}")
    print(f"  [2] {options[1]}")
    print(f"{'─' * 62}")


# ─────────────────────────────────────────────
# Main
# ─────────────────────────────────────────────

def main():
    print_banner()

    api_key = input("🔑 Enter your OpenAI API key: ").strip()
    if not api_key:
        print("❌ API key is required.")
        return

    print("\n✅ Initializing story agent...\n")

    llm = ChatOpenAI(
        model="gpt-4o-mini",
        temperature=0.85,
        openai_api_key=api_key,
    )

    # Build LangGraph ReAct agent
    tools = [start_story, choose_option, get_story_status]
    memory = MemorySaver()
    agent = create_react_agent(llm, tools, checkpointer=memory)
    config = {"configurable": {"thread_id": "story-session-1"}}

    system_msg = SystemMessage(content=(
        "You are a story coordinator. "
        "When the user gives a story premise, call start_story. "
        "When the user picks 1 or 2, call choose_option. "
        "When asked for status, call get_story_status. "
        "Always confirm what action you took in your final reply."
    ))

    def run_agent(user_input: str) -> str:
        result = agent.invoke(
            {"messages": [system_msg, HumanMessage(content=user_input)]},
            config=config,
        )
        return result["messages"][-1].content

    # ── Get story premise ──
    print("🌟 What is your story about? Enter a premise to begin.")
    print('   Example: "A lone astronaut finds an alien signal on Mars"\n')
    premise = input("Your story premise: ").strip()
    if not premise:
        print("❌ Please provide a story premise.")
        return

    # Agent registers the story
    print("\n⏳ Starting your story...\n")
    run_agent(premise)

    # Generate and display opening scene
    scene_text, options = generate_scene(llm, is_opening=True, trigger=premise)
    story_state["current_scene"] = scene_text
    story_state["options"] = options
    display_scene(scene_text, options, story_state["scene_number"])

    # ── Story loop ──
    while True:
        print()
        user_input = input("👉 Your choice (1 or 2) | 'status' | 'quit': ").strip().lower()

        if user_input in ("quit", "exit", "q"):
            print("\n📚 The story fades to black... Thanks for playing!\n")
            break

        if user_input == "status":
            print("\n" + run_agent("show story status") + "\n")
            continue

        if user_input not in ("1", "2"):
            print("⚠️  Please enter 1 or 2.")
            continue

        chosen = story_state["options"][int(user_input) - 1]

        # Agent records the choice
        run_agent(user_input)

        # Generate next scene
        print(f"\n⏳ You chose: {chosen}\n   Continuing the story...\n")
        scene_text, options = generate_scene(llm, is_opening=False, trigger=chosen)
        story_state["current_scene"] = scene_text
        story_state["options"] = options
        display_scene(scene_text, options, story_state["scene_number"])

        if story_state["scene_number"] >= 10:
            print("\n🎭 You've reached Scene 10 — a natural story milestone!")
            cont = input("   Keep going? (yes/no): ").strip().lower()
            if cont not in ("yes", "y"):
                print("\n📚 The saga concludes. Well played!\n")
                break


if __name__ == "__main__":
    main()
    