# InfraSketch Backend

FastAPI backend for InfraSketch.

## Setup

From the project root:

```powershell
cd E:\InfraSketch\backend
python -m pip install -r requirements.txt
```

## Run

```powershell
cd E:\InfraSketch
python -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

The API will run at:

```text
http://localhost:8000
```

## Optional AI Generation

The backend works without an AI key. If no key is configured, `/generate` uses the local deterministic generator.

To enable Anthropic generation, set these environment variables before running the backend:

```powershell
$env:AI_PROVIDER="anthropic"
$env:ANTHROPIC_API_KEY="your_key_here"
$env:ANTHROPIC_MODEL="claude-sonnet-4-20250514"
```

Then start the backend normally:

```powershell
python -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

If the AI request fails, the API falls back to local generation and includes `fallback_reason` in the response.

## Endpoints

```text
GET  /health
POST /generate
```

## Test

From the project root:

```powershell
python -m unittest discover -s backend\tests -v
```

The test suite also validates the sample payloads in:

```text
samples/
```

## Generate Request

```json
{
  "nodes": [],
  "edges": [],
  "format": "docker"
}
```

Supported formats:

- `docker`
- `kubernetes`
