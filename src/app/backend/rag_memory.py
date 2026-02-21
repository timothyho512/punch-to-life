"""RAG memory — stores user choices in ChromaDB with Gemini embeddings."""

import os
from pathlib import Path
from dotenv import load_dotenv

import chromadb
from langchain_google_genai import GoogleGenerativeAIEmbeddings

# Persistent storage next to this file
CHROMA_PATH = str(Path(__file__).parent / "chroma_db")

# Initialize ChromaDB
_client = chromadb.PersistentClient(path=CHROMA_PATH)
_collection = _client.get_or_create_collection(name="user_choices")

load_dotenv()  # Load environment variables from .env file

# Gemini embeddings
_embeddings = GoogleGenerativeAIEmbeddings(
    model="models/gemini-embedding-001",
    google_api_key=os.environ.get("GEMINI_API_KEY", ""),
)


def store_choice(choice_text: str, scene_number: int) -> None:
    """Embed and store a user choice."""
    doc_id = f"choice-{scene_number}"
    embedding = _embeddings.embed_query(choice_text)
    _collection.add(
        ids=[doc_id],
        embeddings=[embedding],
        documents=[choice_text],
        metadatas=[{"scene_number": scene_number, "type": "choice"}],
    )


def retrieve_relevant(query: str, k: int = 5) -> list[str]:
    """Return the top-k most relevant past choices for a given query."""
    if _collection.count() == 0:
        return []
    query_embedding = _embeddings.embed_query(query)
    results = _collection.query(
        query_embeddings=[query_embedding],
        n_results=min(k, _collection.count()),
    )
    return results["documents"][0]