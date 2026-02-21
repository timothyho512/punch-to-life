"""
Interactive Story Generator - Main Entry Point
===============================================
An AI-powered interactive story where you choose your path.
Uses LangGraph ReAct agent with OpenAI GPT + RAG memory.

Main orchestrator with all helper functions and game loop.
"""

from generate_scene import get_initial_premise, generate_scene, feedback_loop_generate_scene
from storytelling import story_state, initialize_agent, register_story_premise
from dotenv import load_dotenv
load_dotenv()

# RAG memory — optional, gracefully degrades if Gemini key missing
try:
    from rag_memory import store_choice, retrieve_relevant
    RAG_AVAILABLE = True
except Exception:
    RAG_AVAILABLE = False


# ─────────────────────────────────────────────
# Display helpers
# ─────────────────────────────────────────────

def print_banner():
    """Print the game banner."""
    print("\n" + "═" * 62)
    print("   📖  INTERACTIVE STORY GENERATOR  📖")
    print("   Powered by LangGraph ReAct + OpenAI + RAG Memory")
    print("═" * 62 + "\n")


def display_scene(scene_text: str, options: list[str], scene_num: int):
    """
    Display a story scene with options and current environment.
    """
    env = story_state.get("environment", {})
    location = env.get("location_name", "")

    print(f"\n{'─' * 62}")
    print(f"  ✦ SCENE {scene_num}", end="")
    if location:
        print(f"  │  📍 {location}", end="")
    print(f"\n{'─' * 62}\n")

    # Word-wrap at ~58 chars for readability
    words = scene_text.split()
    line = ""
    for word in words:
        if len(line) + len(word) + 1 > 58:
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


def get_user_choice() -> str:
    """Prompt user for their choice or command."""
    return input("👉 Your choice (1 or 2) | 'status' | 'env' | 'quit': ").strip().lower()


def handle_choice_loop(run_agent, llm) -> bool:
    """
    Main game loop for story interactions.
    Stores each choice in RAG and retrieves relevant past choices for context.
    """
    while True:
        print()
        user_input = get_user_choice()

        # Handle quit
        if user_input in ("quit", "exit", "q"):
            print("\n📚 The story fades to black... Thanks for playing!\n")
            return False

        # Handle status request
        if user_input == "status":
            print("\n" + run_agent("show story status") + "\n")
            continue

        # Handle environment prompt display
        if user_input == "env":
            env = story_state.get("environment", {})
            if env.get("environment_prompt"):
                print(f"\n🌍 Location: {env['location_name']}")
                print(f"   Since scene: {env['since_scene']}")
                print(f"   3D Prompt:\n   {env['environment_prompt']}\n")
            else:
                print("\n🌍 No environment generated yet.\n")
            continue

        # Validate choice
        if user_input not in ("1", "2"):
            print("⚠️  Please enter 1 or 2.")
            continue

        # Get selected option
        chosen = story_state["options"][int(user_input) - 1]

        # Store choice in RAG memory
        if RAG_AVAILABLE:
            try:
                store_choice(chosen, story_state["scene_number"])
            except Exception as e:
                print(f"  ⚠️  RAG store skipped: {e}")

        # Retrieve relevant past choices for richer context
        rag_context = []
        if RAG_AVAILABLE:
            try:
                rag_context = retrieve_relevant(chosen, k=3)
            except Exception:
                pass

        # Register choice with agent
        run_agent(user_input)

        # Generate next scene with RAG context
        print(f"\n⏳ You chose: {chosen}\n   Continuing the story...\n")
        scene_text, options = generate_scene(
            llm, story_state, is_opening=False, trigger=chosen, rag_context=rag_context
        )
        story_state["current_scene"] = scene_text
        story_state["options"] = options
        display_scene(scene_text, options, story_state["scene_number"])

        # Check for milestone
        if story_state["scene_number"] >= 10:
            print("\n🎭 You've reached Scene 10 — a natural story milestone!")
            cont = input("   Keep going? (yes/no): ").strip().lower()
            if cont not in ("yes", "y"):
                print("\n📚 The saga concludes. Well played!\n")
                return False

    return True


def main():
    """Main entry point for the interactive story generator."""
    print_banner()

    # Get API key
    api_key = input("🔑 Enter your OpenAI API key: ").strip()
    if not api_key:
        print("❌ API key is required.")
        return

    if not RAG_AVAILABLE:
        print("⚠️  RAG memory unavailable (missing GEMINI_API_KEY or chromadb).")
        print("   Story will work fine without it — just no long-term memory.\n")

    print("\n✅ Initializing story agent...\n")

    # Initialize agent
    llm, run_agent = initialize_agent(api_key)

    # Get story premise from user
    premise = get_initial_premise()
    if not premise:
        print("❌ Please provide a story premise.")
        return

    # Register premise with agent
    register_story_premise(run_agent, premise)

    # Generate and display opening scene
    scene_text, options = feedback_loop_generate_scene(llm, story_state)
    story_state["current_scene"] = scene_text
    story_state["options"] = options
    display_scene(scene_text, options, story_state["scene_number"])

    # Run main story loop
    handle_choice_loop(run_agent, llm)


if __name__ == "__main__":
    main()