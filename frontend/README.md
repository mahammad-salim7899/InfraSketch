# InfraSketch Frontend

The frontend is a Vite + React app that provides the visual canvas and local diagram workflow for InfraSketch.

## What it does

- Renders a drag-and-drop infrastructure canvas with React Flow
- Lets users add Web, API, Database, Cache, Queue, and Storage components
- Connects nodes with edges to define dependencies
- Sends `POST /generate` requests to the backend API
- Falls back to local YAML generation when the backend is unavailable
- Saves and loads diagrams in browser local storage
- Shows generated YAML in a preview panel and allows downloading it

## Development

Use PowerShell and `npm.cmd` if your environment blocks plain `npm`.

```powershell
cd E:\InfraSketch\frontend
npm.cmd install
npm.cmd run dev
```

Open the app at:

```text
http://localhost:5173
```

## Build

```powershell
cd E:\InfraSketch\frontend
npm.cmd run build
```

## Environment

The frontend reads the backend URL from:

```text
VITE_API_URL=http://localhost:8000
```

If not set, it defaults to `http://localhost:8000`.

## Notes

The frontend currently uses a local browser storage save/load feature for diagrams. Backend generation is optional and the app will fall back to local YAML generation if the API is unavailable.
