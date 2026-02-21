"""
Scene generation module with user input prompts.
Handles LLM calls to generate story scenes and collect user input.
"""

from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage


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


def generate_scene(llm: ChatOpenAI, story_state: dict, is_opening: bool, trigger: str) -> tuple[str, list[str]]:
    """
    Generate a story scene + 2 options using the LLM directly.
    
    Args:
        llm: Language model instance
        story_state: Global story state dictionary
        is_opening: Whether this is the opening scene
        trigger: Story premise (opening) or user choice (continuation)
        
    Returns:
        tuple: (scene_text, [option1, option2])
    """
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
