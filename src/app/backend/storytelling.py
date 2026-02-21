"""
Story state and agent management.
Handles the interaction between story state and the LangGraph agent.
"""

from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage
from langgraph.prebuilt import create_react_agent
from langgraph.checkpoint.memory import MemorySaver
from tools import start_story, choose_option, get_story_status, set_story_state


# ─────────────────────────────────────────────
# Global story state
# ─────────────────────────────────────────────
story_state = {
    "context": "",
    "history": [],           # list of (scene_text, chosen_option)
    "current_scene": "",
    "options": [],
    "scene_number": 0,
    "active": False,
    "environment": {         # 3D environment tracking
        "location_name": "",
        "environment_prompt": "",
        "since_scene": 0,
    },
}


def initialize_agent(api_key: str):
    """
    Create and initialize the LangGraph ReAct agent.
    
    Args:
        api_key: OpenAI API key
        
    Returns:
        tuple: (llm, run_agent_func)
    """
    # Make story_state available to tools
    set_story_state(story_state)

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
        """Execute agent with user input and return response."""
        result = agent.invoke(
            {"messages": [system_msg, HumanMessage(content=user_input)]},
            config=config,
        )
        return result["messages"][-1].content

    return llm, run_agent


def register_story_premise(run_agent, premise: str):
    """
    Register the story premise with the agent.
    
    Args:
        run_agent: Agent executor function
        premise: Story premise
    """
    print("\n⏳ Starting your story...\n")
    run_agent(premise)