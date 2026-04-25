# 🚀 InfraSketch

> Visual Infrastructure Designer powered by AI

InfraSketch is a **drag-and-drop system design tool** that allows developers to visually create infrastructure architecture and instantly generate **production-ready Docker Compose and Kubernetes YAML configurations** using AI.

Built for the **Open Loop 24-Hour Hackathon** at Yenepoya School of Engineering & Technology.

---

## ✅ Features

- 🎨 Drag-and-drop canvas (React Flow) — design like Figma
- 🔗 Connect components to define dependencies
- 🤖 AI-powered code generation (Claude API) with local fallback
- 📄 Docker Compose & Kubernetes YAML output
- 💾 Save/load diagrams in browser local storage
- 📥 One-click download of generated config files
- 🖥️ Code preview panel

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────┐
│              USER BROWSER               │
│                                         │
│   React Flow Canvas  →  Code Preview    │
│           │                  │          │
│   ┌───────▼──────────────────▼───────┐  │
│   │        React App (Vite)          │  │
│   └──────────────┬───────────────────┘  │
└──────────────────│──────────────────────┘
                   │  POST /generate
                   ▼
┌──────────────────────────────────────────┐
│            FASTAPI BACKEND               │
│                                          │
│  GET /health    POST /generate           │
│                                          │
│  ┌─────────────┐   ┌─────────────────┐   │
│  │ Local YAML  │   │  Claude API     │   │
│  │ Generator   │   │  (if configured)│   │
│  └─────────────┘   └─────────────────┘   │
└──────────────────────────────────────────┘
```

---

## ⚡ Quick Start

### Prerequisites

- **Python 3.12+**
- **Node.js 20+**
- **npm**

### Backend

```bash
cd backend
pip install -r requirements.txt

# Run from project root
cd ..
python -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

The API will be available at `http://localhost:8000`.

API docs (auto-generated): `http://localhost:8000/docs`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Optional: AI Generation

To enable Claude-powered generation, set environment variables before starting the backend:

```bash
export AI_PROVIDER=anthropic
export ANTHROPIC_API_KEY=your_key_here
export ANTHROPIC_MODEL=claude-sonnet-4-20250514
```

Without these, the `/generate` endpoint uses the local deterministic generator.

---

## 🐳 Docker

Run the full stack with Docker Compose:

```bash
docker compose up --build
```

- **Frontend**: http://localhost
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

To pass your AI key:

```bash
ANTHROPIC_API_KEY=your_key docker compose up --build
```

---

## 📡 API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health check |
| `POST` | `/generate` | Generate infrastructure YAML |

See [API_CONTRACT.md](API_CONTRACT.md) for full request/response details.

---

## 🧪 Testing

### Backend Tests

```bash
python -m unittest discover -s backend/tests -v
```

### Frontend Lint

```bash
cd frontend
npm run lint
```

### Sample Payloads

Pre-built test payloads are in the `samples/` directory. See [samples/README.md](samples/README.md).

---

## 🚀 Deployment

### Railway

The project includes a `railway.toml` for one-click Railway deployment:

```bash
npm install -g @railway/cli
railway login
railway init
railway up
```

Set environment variables in Railway dashboard:
- `ANTHROPIC_API_KEY`
- `ALLOWED_ORIGINS` (your frontend URL)

### CI/CD

GitHub Actions runs automatically on push to `main`:
- Backend tests
- Backend lint (ruff)
- Frontend lint (eslint)
- Docker build verification

---

## 📂 Project Structure

```
InfraSketch/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app, routes, middleware
│   │   ├── models.py          # Pydantic request/response models
│   │   ├── generator.py       # Local YAML generator
│   │   └── ai_generator.py    # Claude API integration
│   ├── tests/                 # Backend test suite
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.jsx            # Main app component
│   │   ├── App.css            # Styles
│   │   ├── index.css          # Global styles
│   │   └── main.jsx           # Entry point
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── samples/                   # Sample API payloads
├── .github/workflows/ci.yml   # CI/CD pipeline
├── docker-compose.yml         # Full stack deployment
├── railway.toml               # Railway deploy config
├── API_CONTRACT.md            # API documentation
├── infrasketch_system_design.md
└── PROJECT_PROGRESS.md
```

---

## 👥 Team

Built collaboratively for **Open Loop Hackathon @ Yenepoya School of Engineering & Technology**.

| Area | Owner |
|------|-------|
| Frontend (React) | Teammate |
| Backend (FastAPI) | Backend team |
| Supabase (Auth + DB) | Teammate |
| AI Integration | Backend team |
| DevOps & Deployment | Backend team |