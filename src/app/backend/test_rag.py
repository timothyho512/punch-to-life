"""Quick test for rag_memory store + retrieve."""

import os
from pathlib import Path

# Load .env
env_path = Path(__file__).parent.parent.parent.parent / ".env"
if env_path.exists():
    for line in env_path.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, val = line.split("=", 1)
            os.environ.setdefault(key.strip(), val.strip())

from rag_memory import store_choice, retrieve_relevant

# Store some fake choices
print("Storing choices...")
store_choice("Sneak through the back door", scene_number=1)
store_choice("Talk to the bartender about the missing girl", scene_number=2)
store_choice("Pick up the rusty sword from the table", scene_number=3)
store_choice("Run away from the guards into the forest", scene_number=4)
store_choice("Offer the merchant gold for information", scene_number=5)
print("Done.\n")

# Retrieve
queries = [
    "The protagonist sees a locked gate",
    "A stranger asks about a missing person",
    "There is a weapon on the ground",
]

for q in queries:
    print(f"Query: \"{q}\"")
    results = retrieve_relevant(q, k=2)
    for i, r in enumerate(results):
        print(f"  {i+1}. {r}")
    print()