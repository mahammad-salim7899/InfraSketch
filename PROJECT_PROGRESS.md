# InfraSketch Project Progress

## Current Goal

Build InfraSketch step by step as a visual infrastructure designer.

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

## Step 2 In Progress: Fuller Frontend Flow

Expanded the frontend from a single MVP editor screen into a fuller demo product flow:

- Demo login/signup screen
- Dashboard of saved diagrams
- Browser-history paths for `/login`, `/dashboard`, and `/editor/:id`
- Local browser storage for saved diagrams until Supabase is added
- Create, open, duplicate, delete, and save diagram actions
- Upgraded editor toolbar
- Drag from component palette onto the React Flow canvas
- Click-to-add component fallback
- Node inspector for label, service name, image, and port
- Monaco Editor restored for YAML preview
- Existing Docker Compose / Kubernetes generation and download remain available

Updated files:

```text
frontend/index.html
frontend/src/App.jsx
frontend/src/App.css
```

Verification note:

- `npm.cmd run lint` and `npm.cmd run build` are currently blocked in this environment before the app code is read.
- Error: Node tries to inspect `C:\Users\moham` and fails with `EPERM: operation not permitted`.
- Retried after granting parent-folder read access and through `cmd /c`; the same Node startup error remains.
- This appears to be a local Windows/sandbox runtime permission issue, not a frontend source error.

## Recommended Next Step

Step 3 should be the backend:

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

Later steps:

- Add Claude / AI generation with local fallback
- Add save/load diagrams
- Add Monaco Editor back
- Add deployment setup
- Improve README
- Fix text encoding issues in the existing docs
