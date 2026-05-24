import json
import httpx

from .base import LLMProvider
from ...config import settings

_TIMEOUT = 120.0  # seconds


class DeepSeekProvider(LLMProvider):
    """
    LLM provider backed by DeepSeek's OpenAI-compatible chat completions API.
    Configurable base_url so the same class works against OpenAI or any
    compatible endpoint by changing DEEPSEEK_BASE_URL in .env.
    """

    def __init__(self):
        if not settings.deepseek_api_key:
            raise RuntimeError(
                "DEEPSEEK_API_KEY is not set. "
                "Add it to .env or set LLM_PROVIDER=stub to test without a key."
            )
        self.base_url = settings.deepseek_base_url.rstrip("/")
        self.model = settings.deepseek_model
        self.headers = {
            "Authorization": f"Bearer {settings.deepseek_api_key}",
            "Content-Type": "application/json",
        }

    def _chat(self, system_prompt: str, user_prompt: str, temperature: float = 0.3) -> str:
        """Call the chat completions endpoint and return the raw text response."""
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "response_format": {"type": "json_object"},
            "temperature": temperature,
        }
        resp = httpx.post(
            f"{self.base_url}/v1/chat/completions",
            headers=self.headers,
            json=payload,
            timeout=_TIMEOUT,
        )
        resp.raise_for_status()
        return resp.json()["choices"][0]["message"]["content"]

    def _parse_json(self, raw: str) -> dict:
        """Parse JSON from raw response, stripping markdown fences if present."""
        text = raw.strip()
        if text.startswith("```"):
            lines = text.splitlines()
            text = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])
        return json.loads(text)

    def summarize_media(self, payload: dict) -> dict:
        system_prompt = payload.get("system_prompt", "You are a media content analyst. Return only valid JSON.")
        user_prompt = payload.get("user_prompt", "")
        raw = self._chat(system_prompt, user_prompt)
        try:
            return self._parse_json(raw)
        except json.JSONDecodeError:
            # Retry once with explicit repair instruction
            repair_prompt = (
                f"Your previous response could not be parsed as JSON. "
                f"Return ONLY a valid JSON object with no extra text.\n\n"
                f"Previous response:\n{raw[:500]}\n\n"
                f"Original request:\n{user_prompt}"
            )
            raw2 = self._chat(system_prompt, repair_prompt)
            return self._parse_json(raw2)

    def extract_interactions(self, payload: dict) -> dict:
        system_prompt = payload.get("system_prompt", "You are a media content analyst. Return only valid JSON.")
        user_prompt = payload.get("user_prompt", "")
        raw = self._chat(system_prompt, user_prompt)
        try:
            return self._parse_json(raw)
        except json.JSONDecodeError:
            repair_prompt = (
                f"Your previous response could not be parsed as JSON. "
                f"Return ONLY a valid JSON object with no extra text.\n\n"
                f"Previous response:\n{raw[:500]}\n\n"
                f"Original request:\n{user_prompt}"
            )
            raw2 = self._chat(system_prompt, repair_prompt)
            return self._parse_json(raw2)

    def generate_titles(self, payload: dict) -> dict:
        raise NotImplementedError("generate_titles not yet implemented")

    def update_speaker_profile(self, payload: dict) -> dict:
        system_prompt = "You are a media content analyst. Return only valid JSON."
        user_prompt = payload.get("prompt", "")
        raw = self._chat(system_prompt, user_prompt)
        try:
            return self._parse_json(raw)
        except json.JSONDecodeError:
            repair_prompt = (
                f"Your previous response could not be parsed as JSON. "
                f"Return ONLY a valid JSON object with no extra text.\n\n"
                f"Previous response:\n{raw[:500]}\n\n"
                f"Original request:\n{user_prompt}"
            )
            raw2 = self._chat(system_prompt, repair_prompt)
            return self._parse_json(raw2)

    def suggest_speaker_match(self, payload: dict) -> dict:
        system_prompt = "You are a media content analyst. Return only valid JSON."
        user_prompt = payload.get("prompt", "")
        raw = self._chat(system_prompt, user_prompt)
        try:
            return self._parse_json(raw)
        except json.JSONDecodeError:
            repair_prompt = (
                f"Your previous response could not be parsed as JSON. "
                f"Return ONLY a valid JSON object with no extra text.\n\n"
                f"Previous response:\n{raw[:500]}\n\n"
                f"Original request:\n{user_prompt}"
            )
            raw2 = self._chat(system_prompt, repair_prompt)
            return self._parse_json(raw2)
