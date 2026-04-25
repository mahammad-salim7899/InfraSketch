import json
import os
from dataclasses import dataclass
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from .models import DiagramEdge, DiagramNode, OutputFormat


ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages"
ANTHROPIC_VERSION = "2023-06-01"
DEFAULT_ANTHROPIC_MODEL = "claude-sonnet-4-20250514"

OPENAI_API_URL = "https://api.openai.com/v1/chat/completions"
DEFAULT_OPENAI_MODEL = "gpt-4o"


class AIGenerationUnavailable(RuntimeError):
    """Raised when AI generation is not configured or cannot complete."""


@dataclass(frozen=True)
class AIGenerationResult:
    code: str
    generated_by: str


def generate_with_ai(
    nodes: list[DiagramNode],
    edges: list[DiagramEdge],
    output_format: OutputFormat,
) -> AIGenerationResult:
    provider = os.getenv("AI_PROVIDER", "").strip().lower()

    if provider == "openai":
        return _generate_with_openai(nodes, edges, output_format)
    elif provider == "anthropic":
        return _generate_with_anthropic(nodes, edges, output_format)
    else:
        # Auto-detect: check which key is available
        if os.getenv("OPENAI_API_KEY", "").strip():
            return _generate_with_openai(nodes, edges, output_format)
        elif os.getenv("ANTHROPIC_API_KEY", "").strip():
            return _generate_with_anthropic(nodes, edges, output_format)
        else:
            raise AIGenerationUnavailable(
                "No AI provider configured. Set OPENAI_API_KEY or ANTHROPIC_API_KEY."
            )


# ── OpenAI ──────────────────────────────────────────────────────────────────


def _generate_with_openai(
    nodes: list[DiagramNode],
    edges: list[DiagramEdge],
    output_format: OutputFormat,
) -> AIGenerationResult:
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        raise AIGenerationUnavailable("OPENAI_API_KEY is not configured")

    model = os.getenv("OPENAI_MODEL", DEFAULT_OPENAI_MODEL).strip()
    prompt = _build_prompt(nodes, edges, output_format)
    payload = {
        "model": model,
        "temperature": 0.2,
        "messages": [
            {
                "role": "system",
                "content": "You are an expert DevOps engineer. Output only raw YAML with no markdown fences or prose.",
            },
            {"role": "user", "content": prompt},
        ],
    }

    request = Request(
        OPENAI_API_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
        },
        method="POST",
    )

    try:
        with urlopen(request, timeout=30) as response:
            response_body = response.read().decode("utf-8")
    except HTTPError as error:
        message = error.read().decode("utf-8", errors="replace")
        raise AIGenerationUnavailable(
            f"OpenAI API returned {error.code}: {message}"
        ) from error
    except URLError as error:
        raise AIGenerationUnavailable(f"OpenAI API unavailable: {error}") from error
    except TimeoutError as error:
        raise AIGenerationUnavailable("OpenAI API request timed out") from error

    code = _extract_openai_text(response_body).strip()
    if not code:
        raise AIGenerationUnavailable("OpenAI API returned an empty response")

    return AIGenerationResult(code=code, generated_by=f"openai:{model}")


def _extract_openai_text(response_body: str) -> str:
    payload = json.loads(response_body)
    choices = payload.get("choices", [])
    if not choices:
        return ""
    message = choices[0].get("message", {})
    content = message.get("content", "")
    # Strip markdown fences if the model wraps output anyway
    if content.startswith("```"):
        lines = content.split("\n")
        # Remove first line (```yaml) and last line (```)
        lines = [line for line in lines if not line.strip().startswith("```")]
        content = "\n".join(lines)
    return content


# ── Anthropic ───────────────────────────────────────────────────────────────


def _generate_with_anthropic(
    nodes: list[DiagramNode],
    edges: list[DiagramEdge],
    output_format: OutputFormat,
) -> AIGenerationResult:
    api_key = os.getenv("ANTHROPIC_API_KEY", "").strip()
    if not api_key:
        raise AIGenerationUnavailable("ANTHROPIC_API_KEY is not configured")

    model = os.getenv("ANTHROPIC_MODEL", DEFAULT_ANTHROPIC_MODEL).strip()
    prompt = _build_prompt(nodes, edges, output_format)
    payload = {
        "model": model,
        "max_tokens": 3000,
        "temperature": 0.2,
        "messages": [{"role": "user", "content": prompt}],
    }

    request = Request(
        ANTHROPIC_API_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "content-type": "application/json",
            "x-api-key": api_key,
            "anthropic-version": ANTHROPIC_VERSION,
        },
        method="POST",
    )

    try:
        with urlopen(request, timeout=30) as response:
            response_body = response.read().decode("utf-8")
    except HTTPError as error:
        message = error.read().decode("utf-8", errors="replace")
        raise AIGenerationUnavailable(
            f"Anthropic API returned {error.code}: {message}"
        ) from error
    except URLError as error:
        raise AIGenerationUnavailable(f"Anthropic API unavailable: {error}") from error
    except TimeoutError as error:
        raise AIGenerationUnavailable("Anthropic API request timed out") from error

    code = _extract_anthropic_text(response_body).strip()
    if not code:
        raise AIGenerationUnavailable("Anthropic API returned an empty response")

    return AIGenerationResult(code=code, generated_by=f"anthropic:{model}")


def _extract_anthropic_text(response_body: str) -> str:
    payload = json.loads(response_body)
    chunks = []

    for item in payload.get("content", []):
        if item.get("type") == "text":
            chunks.append(item.get("text", ""))

    return "\n".join(chunks)


# ── Shared ──────────────────────────────────────────────────────────────────


def _build_prompt(
    nodes: list[DiagramNode],
    edges: list[DiagramEdge],
    output_format: OutputFormat,
) -> str:
    file_name = "docker-compose.yml" if output_format == "docker" else "kubernetes.yaml"
    diagram = {
        "nodes": [node.model_dump() for node in nodes],
        "edges": [edge.model_dump() for edge in edges],
        "format": output_format,
    }

    return f"""
You are an expert DevOps engineer generating infrastructure configuration.

Create production-ready {output_format} YAML for this visual architecture.

Diagram JSON:
{json.dumps(diagram, indent=2)}

Rules:
- Output only raw YAML for {file_name}.
- Do not wrap the answer in markdown fences.
- Do not include prose before or after the YAML.
- Use stable service names from node.data.serviceName when present.
- Edges mean source depends on target.
- Use environment variables for secrets.
- Add health checks where the platform supports them.
- Add persistent volumes for databases and object storage.
- Prefer safe defaults suitable for a hackathon demo.
""".strip()
