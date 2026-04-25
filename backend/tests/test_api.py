import os
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from backend.app.ai_generator import AIGenerationResult
from backend.app.main import app


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_health_endpoint(self):
        response = self.client.get("/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {"status": "ok", "service": "infrasketch-api"},
        )

    @patch.dict(os.environ, {}, clear=True)
    def test_generate_endpoint_returns_code(self):
        response = self.client.post(
            "/generate",
            json={
                "format": "docker",
                "nodes": [
                    {
                        "id": "web-1",
                        "data": {
                            "type": "web",
                            "serviceName": "web",
                            "image": "node:20-alpine",
                            "port": 3000,
                        },
                    }
                ],
                "edges": [],
            },
        )

        payload = response.json()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(payload["format"], "docker")
        self.assertEqual(payload["generated_by"], "local-generator")
        self.assertIsNotNone(payload["fallback_reason"])
        self.assertIn("services:", payload["code"])
        self.assertIn("  web:", payload["code"])

    @patch("backend.app.main.generate_with_ai")
    def test_generate_endpoint_uses_ai_when_available(self, mock_generate_with_ai):
        mock_generate_with_ai.return_value = AIGenerationResult(
            code="services:\n  web:",
            generated_by="anthropic:test-model",
        )

        response = self.client.post(
            "/generate",
            json={
                "format": "docker",
                "nodes": [{"id": "web-1", "data": {"type": "web"}}],
                "edges": [],
            },
        )

        payload = response.json()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(payload["code"], "services:\n  web:")
        self.assertEqual(payload["generated_by"], "anthropic:test-model")
        self.assertIsNone(payload["fallback_reason"])

    def test_generate_endpoint_rejects_unknown_format(self):
        response = self.client.post(
            "/generate",
            json={
                "format": "terraform",
                "nodes": [],
                "edges": [],
            },
        )

        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
