# InfraSketch API Contract

This file defines the contract between the frontend and backend teams.

## Backend Base URL

Local development:

```text
http://localhost:8000
```

Frontend should keep this configurable through an environment variable:

```text
VITE_API_URL=http://localhost:8000
```

## Health Check

```text
GET /health
```

Response:

```json
{
  "status": "ok",
  "service": "infrasketch-api"
}
```

## Generate Infrastructure Code

```text
POST /generate
```

Request:

```json
{
  "format": "docker",
  "nodes": [
    {
      "id": "web-1",
      "type": "infraNode",
      "data": {
        "type": "web",
        "label": "Web App",
        "serviceName": "web",
        "image": "node:20-alpine",
        "port": 3000
      }
    },
    {
      "id": "db-1",
      "type": "infraNode",
      "data": {
        "type": "database",
        "label": "Postgres",
        "serviceName": "db",
        "image": "postgres:16-alpine",
        "port": 5432
      }
    }
  ],
  "edges": [
    {
      "id": "web-db",
      "source": "web-1",
      "target": "db-1"
    }
  ]
}
```

Response:

```json
{
  "code": "services:\n  web:\n    image: node:20-alpine",
  "format": "docker",
  "generated_by": "local-generator",
  "fallback_reason": "ANTHROPIC_API_KEY is not configured"
}
```

When AI generation is configured and succeeds, `generated_by` can look like:

```text
anthropic:claude-sonnet-4-20250514
```

When local generation is used normally, `generated_by` is:

```text
local-generator
```

When the backend falls back from AI to local generation, `fallback_reason` explains why.

## Supported Formats

```text
docker
kubernetes
```

## Supported Node Data

The backend accepts flexible node data, but the frontend should send these fields when possible:

```json
{
  "type": "web",
  "label": "Web App",
  "serviceName": "web",
  "image": "node:20-alpine",
  "port": 3000
}
```

Supported component types:

- `web`
- `api`
- `database`
- `cache`
- `queue`
- `storage`

## Connection Meaning

Edges should mean:

```text
source depends on target
```

Example:

```json
{
  "source": "api-1",
  "target": "db-1"
}
```

means:

```text
api depends on db
```

For Docker Compose, this becomes:

```yaml
depends_on:
  - db
```

## Frontend Integration Example

```js
const response = await fetch(`${import.meta.env.VITE_API_URL}/generate`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    nodes,
    edges,
    format: 'docker',
  }),
})

const result = await response.json()
console.log(result.code)
```

## Backend Run Command

```powershell
cd E:\InfraSketch
python -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```
