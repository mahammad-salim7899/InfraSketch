import json
import unittest
from pathlib import Path

from backend.app.generator import generate_infra_code
from backend.app.models import GenerateRequest


class SamplePayloadTests(unittest.TestCase):
    def test_all_sample_payloads_generate_code(self):
        sample_paths = sorted(Path("samples").glob("*.json"))

        self.assertGreater(len(sample_paths), 0)

        for path in sample_paths:
            with self.subTest(sample=path.name):
                payload = json.loads(path.read_text())
                request = GenerateRequest(**payload)
                code = generate_infra_code(request.nodes, request.edges, request.format)

                self.assertGreater(len(code), 100)


if __name__ == "__main__":
    unittest.main()
