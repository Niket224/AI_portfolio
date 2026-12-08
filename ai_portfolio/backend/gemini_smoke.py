"""Manual connectivity check. Run directly, outside pytest."""

import asyncio
import logging
import os
from pathlib import Path

import httpx
from dotenv import load_dotenv
from google import genai
from google.genai import errors, types


async def run() -> int:
    load_dotenv(Path(__file__).resolve().parents[1] / ".env")
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        print("Missing GEMINI_API_KEY.")
        return 1
    print("Gemini key present.")
    model = os.getenv("GEMINI_MODEL") or "gemini-3.8-flash"
    options = types.HttpOptions(
        base_url="https://generativelanguage.googleapis.com",
        timeout=60000,
        retry_options=types.HttpRetryOptions(attempts=1),
        async_client_args={"transport": httpx.AsyncHTTPTransport(retries=0)},
    )
    try:
        async with genai.Client(api_key=key, vertexai=False, http_options=options).aio as api:
            response = await api.models.generate_content(
                model=model,
                contents="Reply with OK",
                config=types.GenerateContentConfig(
                    max_output_tokens=256,
                    automatic_continuation=False,
                    automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
                ),
            )
            if (response.text or "").strip() == "OK":
                print("Success. Configured model returned OK.")
                return 0
            print("Configured model responded with unexpected output.")
    except errors.APIError as error:
        if error.code == 404:
            print("Configured model unavailable. Check gemini-3.1-flash-lite in your project's free-tier model list.")
        elif error.code in (401, 403):
            print("Authentication or permission failure.")
        elif error.code == 429:
            print("Rate limited.")
        elif error.code in (408, 504):
            print("Provider timeout.")
        else:
            print("Provider rejected the request or is unavailable.")
    except httpx.TimeoutException:
        print("Connection timed out.")
    except httpx.TransportError:
        print("Network failure.")
    except Exception:
        print("Client or configuration failure.")
    return 1


if __name__ == "__main__":
    logging.disable(logging.CRITICAL)
    raise SystemExit(asyncio.run(run()))
