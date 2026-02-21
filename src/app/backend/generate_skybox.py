"""
Blockade Labs Skybox API integration.
Generates 360° equirectangular panoramas from environment prompts.
"""

import os
import time
import requests

BLOCKADE_API = "https://backend.blockadelabs.com/api/v1"
# Model 3 Photoreal style — good default for realistic environments
DEFAULT_STYLE_ID = 67


def _api_key() -> str:
    key = os.environ.get("BLOCKADE_API_KEY", "")
    if not key:
        raise RuntimeError("BLOCKADE_API_KEY not set")
    return key


def generate_skybox(prompt: str, style_id: int = DEFAULT_STYLE_ID) -> dict:
    """
    Submit a skybox generation request and poll until complete.

    Args:
        prompt: A descriptive environment prompt (max 2000 chars).
        style_id: Blockade Labs style ID (default: 67 = M3 Photoreal).

    Returns:
        dict with keys: file_url, thumb_url, depth_map_url, skybox_id
    """
    key = _api_key()
    headers = {"x-api-key": key, "Content-Type": "application/json"}

    # Submit generation request
    resp = requests.post(
        f"{BLOCKADE_API}/skybox",
        headers=headers,
        json={
            "skybox_style_id": style_id,
            "prompt": prompt[:2000],
            "enhance_prompt": True,
        },
    )
    resp.raise_for_status()
    data = resp.json()

    skybox_id = data.get("id") or data.get("request", {}).get("id")
    obfuscated_id = data.get("obfuscated_id") or data.get("request", {}).get("obfuscated_id")

    if not skybox_id and not obfuscated_id:
        raise RuntimeError(f"Unexpected Blockade response: {data}")

    # Poll until complete (up to ~3 minutes)
    poll_url = f"{BLOCKADE_API}/imagine/requests/{skybox_id}" if skybox_id else f"{BLOCKADE_API}/imagine/requests/obfuscated-id/{obfuscated_id}"

    for _ in range(60):
        time.sleep(3)
        poll_resp = requests.get(poll_url, headers={"x-api-key": key})
        poll_resp.raise_for_status()
        poll_data = poll_resp.json()

        req = poll_data.get("request", poll_data)
        status = req.get("status", "")

        if status == "complete":
            return {
                "file_url": req["file_url"],
                "thumb_url": req.get("thumb_url", ""),
                "depth_map_url": req.get("depth_map_url", ""),
                "skybox_id": req.get("id", skybox_id),
            }
        elif status in ("error", "abort"):
            raise RuntimeError(f"Skybox generation failed: {req.get('error_message', status)}")

    raise TimeoutError("Skybox generation timed out after 3 minutes")
