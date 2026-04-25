from .models import DiagramEdge, DiagramNode, OutputFormat


DEFAULT_IMAGES = {
    "web": "node:20-alpine",
    "api": "python:3.12-slim",
    "database": "postgres:16-alpine",
    "cache": "redis:7-alpine",
    "queue": "rabbitmq:3-management-alpine",
    "storage": "minio/minio:latest",
}

DEFAULT_PORTS = {
    "web": 3000,
    "api": 8000,
    "database": 5432,
    "cache": 6379,
    "queue": 5672,
    "storage": 9000,
}


def generate_infra_code(
    nodes: list[DiagramNode],
    edges: list[DiagramEdge],
    output_format: OutputFormat,
) -> str:
    if not nodes:
        return "# Add components to the canvas before generating infrastructure."

    if output_format == "kubernetes":
        return generate_kubernetes(nodes)

    return generate_docker_compose(nodes, edges)


def generate_docker_compose(nodes: list[DiagramNode], edges: list[DiagramEdge]) -> str:
    service_names = _service_names(nodes)
    services = [_compose_service(node, nodes, edges, service_names) for node in nodes]
    volumes = _compose_volumes(nodes, service_names)

    sections = ["services:", "\n\n".join(services), "\nnetworks:", "  infrasketch:"]
    if volumes:
        sections.append(f"volumes:\n{volumes}")

    return "\n".join(sections)


def _compose_service(
    node: DiagramNode,
    nodes: list[DiagramNode],
    edges: list[DiagramEdge],
    service_names: dict[str, str],
) -> str:
    node_type = _node_type(node)
    service_name = service_names[node.id]
    image = _image(node)
    port = _port(node)
    dependencies = _dependencies(node, nodes, edges, service_names)

    lines = [
        f"  {service_name}:",
        f"    image: {image}",
        "    restart: unless-stopped",
        "    networks:",
        "      - infrasketch",
    ]

    if port:
        lines.extend(["    ports:", f'      - "{port}:{port}"'])

    if node_type == "database":
        lines.extend(
            [
                "    environment:",
                "      POSTGRES_DB: app",
                "      POSTGRES_USER: app",
                "      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-change-me}",
                "    volumes:",
                f"      - {service_name}_data:/var/lib/postgresql/data",
                "    healthcheck:",
                '      test: ["CMD-SHELL", "pg_isready -U app -d app"]',
                "      interval: 10s",
                "      timeout: 5s",
                "      retries: 5",
            ]
        )

    if node_type == "cache":
        lines.extend(
            [
                "    healthcheck:",
                '      test: ["CMD", "redis-cli", "ping"]',
                "      interval: 10s",
                "      timeout: 5s",
                "      retries: 5",
            ]
        )

    if node_type == "storage":
        lines.extend(
            [
                '    command: server /data --console-address ":9001"',
                "    volumes:",
                f"      - {service_name}_data:/data",
            ]
        )

    if dependencies:
        lines.append("    depends_on:")
        lines.extend(f"      - {dependency}" for dependency in dependencies)

    return "\n".join(lines)


def _compose_volumes(nodes: list[DiagramNode], service_names: dict[str, str]) -> str:
    volume_names = []
    for node in nodes:
        if _node_type(node) in {"database", "storage"}:
            volume_names.append(f"  {service_names[node.id]}_data:")

    return "\n".join(volume_names)


def generate_kubernetes(nodes: list[DiagramNode]) -> str:
    manifests = []
    service_names = _service_names(nodes)

    for node in nodes:
        app = service_names[node.id]
        port = _port(node) or 80
        image = _image(node)

        manifests.append(
            f"""apiVersion: apps/v1
kind: Deployment
metadata:
  name: {app}
spec:
  replicas: 1
  selector:
    matchLabels:
      app: {app}
  template:
    metadata:
      labels:
        app: {app}
    spec:
      containers:
        - name: {app}
          image: {image}
          ports:
            - containerPort: {port}
---
apiVersion: v1
kind: Service
metadata:
  name: {app}
spec:
  selector:
    app: {app}
  ports:
    - port: {port}
      targetPort: {port}
"""
        )

    return "---\n".join(manifests)


def _dependencies(
    node: DiagramNode,
    nodes: list[DiagramNode],
    edges: list[DiagramEdge],
    service_names: dict[str, str],
) -> list[str]:
    nodes_by_id = {item.id: item for item in nodes}
    dependency_names = []

    for edge in edges:
        if edge.source != node.id:
            continue

        target_node = nodes_by_id.get(edge.target)
        if target_node:
            dependency_names.append(service_names[target_node.id])

    return dependency_names


def _service_names(nodes: list[DiagramNode]) -> dict[str, str]:
    used_names: dict[str, int] = {}
    names_by_id = {}

    for node in nodes:
        base_name = _service_name(node)
        count = used_names.get(base_name, 0) + 1
        used_names[base_name] = count
        names_by_id[node.id] = base_name if count == 1 else f"{base_name}-{count}"

    return names_by_id


def _node_type(node: DiagramNode) -> str:
    return str(node.data.get("type") or node.type or "service")


def _service_name(node: DiagramNode) -> str:
    raw_name = str(node.data.get("serviceName") or node.data.get("label") or node.id)
    return _slugify(raw_name)


def _image(node: DiagramNode) -> str:
    node_type = _node_type(node)
    return str(node.data.get("image") or DEFAULT_IMAGES.get(node_type, "nginx:alpine"))


def _port(node: DiagramNode) -> int | None:
    node_type = _node_type(node)
    raw_port = node.data.get("port") or DEFAULT_PORTS.get(node_type)

    try:
        return int(raw_port)
    except (TypeError, ValueError):
        return None


def _slugify(value: str) -> str:
    normalized = []

    for character in value.lower():
        if character.isalnum():
            normalized.append(character)
        elif character in {" ", "_", "-"}:
            normalized.append("-")

    slug = "".join(normalized).strip("-")
    while "--" in slug:
        slug = slug.replace("--", "-")

    return slug or "service"
