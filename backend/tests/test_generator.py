import unittest

from backend.app.generator import generate_infra_code
from backend.app.models import DiagramEdge, DiagramNode


class GeneratorTests(unittest.TestCase):
    def test_docker_compose_includes_dependencies_network_and_volume(self):
        nodes = [
            DiagramNode(
                id="api-1",
                data={
                    "type": "api",
                    "serviceName": "api",
                    "image": "python:3.12-slim",
                    "port": 8000,
                },
            ),
            DiagramNode(
                id="db-1",
                data={
                    "type": "database",
                    "serviceName": "db",
                    "image": "postgres:16-alpine",
                    "port": 5432,
                },
            ),
        ]
        edges = [DiagramEdge(source="api-1", target="db-1")]

        code = generate_infra_code(nodes, edges, "docker")

        self.assertIn("services:", code)
        self.assertIn("  api:", code)
        self.assertIn("      - db", code)
        self.assertIn("networks:", code)
        self.assertIn("  infrasketch:", code)
        self.assertIn("  db_data:", code)

    def test_duplicate_service_names_are_made_unique(self):
        nodes = [
            DiagramNode(id="db-1", data={"type": "database", "serviceName": "db"}),
            DiagramNode(id="db-2", data={"type": "database", "serviceName": "db"}),
        ]

        code = generate_infra_code(nodes, [], "docker")

        self.assertIn("  db:", code)
        self.assertIn("  db-2:", code)
        self.assertIn("  db_data:", code)
        self.assertIn("  db-2_data:", code)

    def test_kubernetes_output_contains_deployment_and_service(self):
        nodes = [
            DiagramNode(
                id="web-1",
                data={
                    "type": "web",
                    "serviceName": "web",
                    "image": "node:20-alpine",
                    "port": 3000,
                },
            )
        ]

        code = generate_infra_code(nodes, [], "kubernetes")

        self.assertIn("kind: Deployment", code)
        self.assertIn("kind: Service", code)
        self.assertIn("name: web", code)
        self.assertIn("containerPort: 3000", code)

    def test_empty_diagram_returns_helpful_comment(self):
        code = generate_infra_code([], [], "docker")

        self.assertEqual(
            code,
            "# Add components to the canvas before generating infrastructure.",
        )


if __name__ == "__main__":
    unittest.main()
