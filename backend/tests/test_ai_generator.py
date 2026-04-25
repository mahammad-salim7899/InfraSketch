import json
import os
import unittest
from unittest.mock import patch

from backend.app.ai_generator import (
    AIGenerationUnavailable,
    _extract_anthropic_text,
    _extract_openai_text,
    generate_with_ai,
)
from backend.app.models import DiagramNode


class AIGeneratorTests(unittest.TestCase):
    @patch.dict(os.environ, {}, clear=True)
    def test_ai_generation_requires_api_key(self):
        with self.assertRaises(AIGenerationUnavailable):
            generate_with_ai(
                [DiagramNode(id="web-1", data={"type": "web"})],
                [],
                "docker",
            )

    def test_extract_anthropic_text(self):
        response_body = json.dumps(
            {
                "content": [
                    {"type": "text", "text": "services:"},
                    {"type": "text", "text": "  web:"},
                ]
            }
        )

        self.assertEqual(_extract_anthropic_text(response_body), "services:\n  web:")

    def test_extract_openai_text(self):
        response_body = json.dumps(
            {
                "choices": [
                    {
                        "message": {
                            "role": "assistant",
                            "content": "services:\n  web:\n    image: node:20-alpine",
                        }
                    }
                ]
            }
        )

        self.assertEqual(
            _extract_openai_text(response_body),
            "services:\n  web:\n    image: node:20-alpine",
        )

    def test_extract_openai_text_strips_markdown_fences(self):
        response_body = json.dumps(
            {
                "choices": [
                    {
                        "message": {
                            "role": "assistant",
                            "content": "```yaml\nservices:\n  web:\n```",
                        }
                    }
                ]
            }
        )

        result = _extract_openai_text(response_body)
        self.assertNotIn("```", result)
        self.assertIn("services:", result)

    @patch.dict(os.environ, {"OPENAI_API_KEY": "test-key", "AI_PROVIDER": ""}, clear=True)
    def test_auto_detects_openai_when_key_set(self):
        # Should attempt OpenAI (will fail on network, but proves detection works)
        with self.assertRaises(AIGenerationUnavailable) as ctx:
            generate_with_ai(
                [DiagramNode(id="web-1", data={"type": "web"})],
                [],
                "docker",
            )
        # Should be an OpenAI error, not "no provider configured"
        self.assertNotIn("No AI provider configured", str(ctx.exception))

    @patch.dict(os.environ, {"AI_PROVIDER": "openai"}, clear=True)
    def test_openai_provider_requires_key(self):
        with self.assertRaises(AIGenerationUnavailable) as ctx:
            generate_with_ai(
                [DiagramNode(id="web-1", data={"type": "web"})],
                [],
                "docker",
            )
        self.assertIn("OPENAI_API_KEY", str(ctx.exception))


if __name__ == "__main__":
    unittest.main()
