# InfraSketch Project Progress

## Current Goal

Build InfraSketch step by step as a visual infrastructure designer.

## Team Work Split

Frontend is being handled by a teammate.

This side of the project should focus on:

- Backend API
- YAML generation logic
- API contract
- Documentation
- Testing backend endpoints
- Later integration support

Frontend work already created in this repo can be used as a reference or temporary test client, but it should not block the teammate's frontend implementation.

The MVP should let users:

- Add infrastructure components to a visual canvas
- Connect components
- Select Docker Compose or Kubernetes output
- Generate YAML
- Preview generated YAML
- Download the generated file

## Step 1 Completed: Frontend MVP Screen

Created a React frontend inside:

```text
frontend/
```

Implemented:

- Vite React project setup
- React Flow canvas
- Component palette
- Initial sample diagram
- Connectable infrastructure nodes
- Docker Compose / Kubernetes format toggle
- Local YAML generator
- YAML preview panel
- Download button
- Basic responsive styling

Main files:

```text
frontend/src/App.jsx
frontend/src/App.css
frontend/src/index.css
frontend/src/main.jsx
frontend/package.json
frontend/eslint.config.js
```

## Components Added

The canvas currently supports:

- Web App
- API Server
- Postgres Database
- Redis Cache
- RabbitMQ Queue
- Object Storage

## Local Generator

The frontend currently generates YAML locally without a backend.

Supported formats:

- Docker Compose
- Kubernetes manifests

This keeps the demo usable before adding AI or backend services.

## Issue Found: Blank Browser Page

When opening:

```text
http://localhost:5173
```

the browser showed a blank white page.

Cause:

- `vite.config.js` was removed earlier to work around a sandbox startup issue.
- Without the React plugin, JSX compilation expected a global `React` object.
- The files only imported named React helpers, so the app crashed before rendering.

Fix:

- Added explicit `React` imports in:

```text
frontend/src/main.jsx
frontend/src/App.jsx
```

- Updated ESLint config to allow the required React import:

```text
frontend/eslint.config.js
```

## Monaco Editor Note

Monaco Editor was installed originally, but it was temporarily replaced with a plain code preview panel.

Reason:

- Monaco can add worker-loading complexity during early setup.
- The current priority is getting the first visible product screen stable.

Later, Monaco can be added back once the core app and backend are working.

## Verification

This command passes:

```powershell
cd E:\InfraSketch\frontend
npm.cmd run lint
```

To run the frontend:

```powershell
cd E:\InfraSketch\frontend
npm.cmd run dev
```

Then open:

```text
http://localhost:5173
```

If the page is still blank, hard refresh with:

```text
Ctrl + F5
```

## Known Environment Notes

PowerShell may block plain `npm` because script execution is disabled.

Use:

```powershell
npm.cmd
```

instead of:

```powershell
npm
```

Also, npm cache writes to the user directory caused permission issues in this environment, so a workspace-local cache was used:

```text
E:\InfraSketch\.npm-cache
```

The root `.gitignore` excludes generated files such as:

```text
.npm-cache/
node_modules/
dist/
.env
```

## Recommended Next Step

## Step 2 In Progress: Backend API

Created a FastAPI backend inside:

```text
backend/
```

Implemented:

- `GET /health`
- `POST /generate`
- Pydantic request/response models
- Deterministic Docker Compose generator
- Deterministic Kubernetes manifest generator
- CORS support for the Vite frontend
- Backend README with run instructions

Main files:

```text
backend/app/main.py
backend/app/models.py
backend/app/generator.py
backend/requirements.txt
backend/README.md
API_CONTRACT.md
```

Run backend:

```powershell
cd E:\InfraSketch
python -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

The frontend Generate button now calls:

```text
http://localhost:8000/generate
```

If the backend is not running, the frontend uses its local fallback generator.

Added API handoff documentation in:

```text
API_CONTRACT.md
```

## Remaining Step 2 Work

Completed backend reliability work:

- Improved Docker Compose output with an `infrasketch` network
- Added unique service naming for duplicate labels
- Added per-service volumes for database and storage nodes
- Added backend API tests
- Added backend generator tests

Backend test command:

```powershell
python -m unittest discover -s backend\tests -v
```

Current backend test status:

```text
7 tests passed
```

## Sample Payloads

Added reusable sample payloads for backend and frontend testing:

```text
samples/web-api-db-docker.json
samples/full-stack-kubernetes.json
samples/storage-heavy-docker.json
samples/README.md
```

These can be sent directly to `POST /generate`.

Added a backend test to make sure all sample payloads remain valid.

## Optional AI Generation

Added optional Anthropic AI generation behind a safe fallback.

Added local frontend save/load diagrams using browser local storage.

Behavior:

- If `ANTHROPIC_API_KEY` is configured, `/generate` tries Anthropic first
- If AI is not configured or fails, `/generate` uses the local generator
- Responses include `generated_by`
- Fallback responses include `fallback_reason`

Environment example:

```text
backend/.env.example
```

Remaining integration work:

- Test frontend-to-backend generation in the browser
- Decide whether to remove frontend fallback later or keep it for demo safety

## Earlier Recommended Next Step

Step 2 was the backend:

- Create `backend/`
- Add FastAPI
- Add `/health`
- Add `/generate`
- Move YAML generation logic from frontend into backend
- Connect frontend Generate button to backend

Suggested backend endpoints:

```text
GET  /health
POST /generate
```

Completed later steps:

- ~~Add Claude / AI generation with local fallback~~ (done in Step 2)
- Add Monaco Editor back (frontend teammate)
- ~~Add deployment setup~~ (done in Step 3)
- ~~Improve README~~ (done in Step 3)
- ~~Fix text encoding issues in the existing docs~~ (done in Step 3)

## Step 3 Completed: Deployment & DevOps

Added full deployment infrastructure:

### Docker

- `backend/Dockerfile` — Python 3.12 slim, non-root user, health check
- `frontend/Dockerfile` — multi-stage Node build + nginx serving
- `frontend/nginx.conf` — SPA routing, static asset caching
- `backend/.dockerignore` and `frontend/.dockerignore`
- `docker-compose.yml` (root) — runs full stack with one command

Run the full stack:

```powershell
docker compose up --build
```

### CI/CD

- `.github/workflows/ci.yml` — GitHub Actions pipeline
- Runs on push to `main` and pull requests
- Jobs: backend tests, backend lint (ruff), frontend lint (eslint), Docker build

### Railway

- `railway.toml` — deployment config with health check path

### Backend Improvements

- Configurable CORS origins via `ALLOWED_ORIGINS` env var
- Structured request logging with timing (ms)
- Global exception handler (clean 500 responses)
- Updated `.env.example` with all deployment variables

### Documentation

- Rewrote root `README.md` with architecture diagram, quick start, Docker, API docs, project structure
- Fixed `index.html` title from "frontend" to "InfraSketch — Visual Infrastructure Designer"
- Added SEO meta description
- Fixed CRLF line endings in `infrasketch_system_design.md`
- Updated `.gitignore` with Python cache, IDE files

### Backend Tests

All 11 tests pass after changes:

```powershell
python -m unittest discover -s backend\tests -v
```

## Remaining Work

- Frontend: Auth pages, Dashboard, Routing, Monaco Editor (teammate)
- Frontend: Supabase integration for auth and diagram storage (teammate)
- Frontend: Component config editing UI (teammate)
- Backend: Supabase integration endpoints if needed by frontend
- Polish: UI improvements, loading states, error handling
