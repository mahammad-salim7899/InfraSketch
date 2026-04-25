# 🎯 InfraSketch — Judges Presentation Guide

> **24-Hour Hackathon Project** | Yenepoya School of Engineering & Technology

---

## 📋 Quick Setup (5 minutes before demo)

### Terminal 1: Backend API
```powershell
cd E:\InfraSketch
python -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

Expected output:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete
```

### Terminal 2: Frontend
```powershell
cd E:\InfraSketch\frontend
npm.cmd run dev
```

Expected output:
```
VITE v5.x.x  ready in xxx ms

Local:    http://localhost:5173/
```

### Terminal 3: (Optional) API Testing
Keep this ready to send sample requests manually.

---

## 🎬 Demo Script (15 minutes)

### **Part 1: The Problem (1 minute)**

**Say to judges:**

> "Infrastructure configuration is painful. Developers spend days writing Docker Compose and Kubernetes YAML files, and one small syntax error breaks everything. Non-DevOps developers don't even know where to start.
>
> We built **InfraSketch** — a visual drag-and-drop infrastructure designer that generates production-ready configs automatically."

---

### **Part 2: The Solution Demo (10 minutes)**

#### **Step 1: Open the Canvas** (30 seconds)
1. Open browser: `http://localhost:5173`
2. Show the empty white canvas
3. Show the component palette on the left:
   - Web App
   - API Server
   - Postgres Database
   - Redis Cache
   - RabbitMQ Queue
   - Object Storage

**Say:** "This is like Figma, but for infrastructure."

---

#### **Step 2: Build a Simple Architecture** (3 minutes)
Drag components onto the canvas:
1. **Web App** (top-left)
2. **API Server** (middle)
3. **Postgres Database** (right side)

Then draw connections (edges):
1. Click Web App → drag to API Server
2. Click API Server → drag to Postgres Database

**Say:** "Now we have a 3-tier architecture. The web app talks to the API, which talks to the database."

---

#### **Step 3: Choose Output Format** (20 seconds)
Show the toggle buttons:
- **Docker Compose** (default)
- **Kubernetes**

**Say:** "Users can choose their deployment format."

---

#### **Step 4: Click Generate** (30 seconds)
1. Click the **"🤖 Generate with AI"** button (or **"⚡ Generate Locally"**)
2. Show the code preview on the right side
3. Scroll through the generated YAML

**Expected output:**
```yaml
services:
  web:
    image: node:20-alpine
    ports:
      - "3000:3000"
    depends_on:
      - api
    networks:
      - infrasketch

  api:
    image: python:3.12-slim
    ports:
      - "8000:8000"
    depends_on:
      - db
    networks:
      - infrasketch

  db:
    image: postgres:16-alpine
    ports:
      - "5432:5432"
    volumes:
      - db-data:/var/lib/postgresql/data
    networks:
      - infrasketch

networks:
  infrasketch:

volumes:
  db-data:
```

**Say:** "This is production-ready Docker Compose in seconds. No manual YAML writing. No syntax errors."

---

#### **Step 5: Download the Config** (20 seconds)
1. Click **"📥 Download YAML"** button
2. Show that the file is downloaded

**Say:** "Users can immediately use this file with `docker-compose up`."

---

#### **Step 6: Switch to Kubernetes** (1 minute)
1. Toggle to **Kubernetes** format
2. Click **Generate** again
3. Show the Kubernetes manifests in the preview

**Expected output: Kubernetes Deployment, Service, PersistentVolumeClaim, etc.**

**Say:** "Same architecture, different deployment target. The tool handles the differences automatically."

---

### **Part 3: How the AI Works (3 minutes)**

#### **Without AI Key (Local Generator)**
If no Claude API key is set, the backend uses a **deterministic local generator**:
- Parses node types and connections
- Generates YAML based on templates
- Always produces valid, deployable configs
- **Fast** (instant response)

#### **With AI Key (Claude API)**
Set before starting the backend:
```powershell
$env:ANTHROPIC_API_KEY="sk-ant-..."
$env:ANTHROPIC_MODEL="claude-sonnet-4-20250514"
```

When the user clicks "Generate with AI":
1. Frontend sends diagram JSON to backend
2. Backend calls Claude API with the architecture description
3. Claude understands the components and generates optimized configs
4. Response is sent back to frontend

**Say to judges:**
> "The beauty is: we have **two modes**.
>
> **Mode 1 (Offline):** Fast, deterministic local generator — always works, no API calls.
>
> **Mode 2 (AI):** Claude API for smarter, more optimized configs — better UX, requires API key.
>
> The backend automatically falls back if the API is unavailable."

---

### **Part 4: What We Built (2 minutes)**

#### **Architecture**
```
Frontend (React + React Flow)
    ↓
    ↓ HTTP POST /generate
Backend (FastAPI)
    ├─ Local Generator (always available)
    └─ Claude API (optional, if key is set)
```

#### **Key Features**
- ✅ **Drag-and-drop canvas** — intuitive UI (React Flow)
- ✅ **Component palette** — 6 infrastructure types
- ✅ **Instant code generation** — local + AI modes
- ✅ **Docker Compose support** — ready to use with `docker-compose up`
- ✅ **Kubernetes support** — ready to use with `kubectl apply`
- ✅ **Download button** — save generated configs as files
- ✅ **Live code preview** — see what you're generating
- ✅ **Error handling** — AI fallback, validation

#### **Tech Stack**
- **Frontend:** React, React Flow, Vite, Tailwind CSS
- **Backend:** FastAPI, Python 3.12
- **AI:** Claude API (Anthropic) + local fallback
- **Deployment:** Docker Compose ready

---

## 🧪 Testing with Sample Payloads (Optional)

If judges want to see the backend API directly:

### **Test 1: Health Check**
```powershell
Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8000/health
```

Response:
```json
{"status": "ok", "service": "infrasketch-api"}
```

### **Test 2: Generate from Payload**
```powershell
$body = Get-Content -Raw samples\web-api-db-docker.json
Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8000/generate -Method POST -ContentType "application/json" -Body $body
```

Response: Generated Docker Compose YAML

---

## 📊 What We Accomplished in 24 Hours

| Component | Status | Details |
|-----------|--------|---------|
| **Frontend Canvas** | ✅ Complete | Drag-drop, 6 component types, responsive |
| **Backend API** | ✅ Complete | Health check, /generate endpoint, AI fallback |
| **Local Generator** | ✅ Complete | Deterministic YAML generation, always works |
| **AI Integration** | ✅ Complete | Claude API support with graceful fallback |
| **Docker Support** | ✅ Complete | Full Docker Compose generation |
| **Kubernetes Support** | ✅ Complete | Full Kubernetes manifest generation |
| **Documentation** | ✅ Complete | API contract, setup guides, system design |
| **Testing** | ✅ Started | Test suite ready, sample payloads included |

---

## 💡 Key Value Propositions for Judges

1. **Solves a Real Problem** — Developers waste time writing infra configs
2. **AI + Fallback** — Smart generation, but works without API keys too
3. **Multi-Format** — Docker Compose AND Kubernetes in one tool
4. **User-Friendly** — Non-DevOps developers can build complex architectures
5. **Production-Ready** — Generated code is immediately usable
6. **Extensible** — Easy to add more component types, providers, and deployment targets

---

## 🎤 Talking Points

**When judges ask "What's unique?"**
> "We combined visual design (like Figma) with infrastructure automation (like Terraform). Users don't need to be DevOps experts to generate production-ready configs."

**When judges ask "How does the AI work?"**
> "Claude understands the relationship between components and generates optimized configurations. But we also have a local fallback generator, so the app works offline too."

**When judges ask "What's next?"**
> "User accounts (Supabase), diagram storage, more component types (load balancers, CDNs), and one-click deployment to Azure/AWS."

---

## ⚠️ Known Limitations (Be Honest)

1. **Diagram persistence** — Currently saves to browser storage only (not cloud)
2. **Limited components** — 6 types now, but framework supports unlimited
3. **No advanced features** — Network policies, security configs, auto-scaling rules (planned)
4. **One-shot generation** — Doesn't yet iterate/refine based on feedback

**How to frame it:**
> "This is the MVP. In 24 hours, we focused on core features. The architecture is designed to be extensible — adding these features is straightforward."

---

## 🚀 Quick Fallback Plans

**If the AI button doesn't work:**
- Use the local generator instead
- Show both generate buttons working
- Explain the fallback mechanism

**If the frontend is slow:**
- Clear browser cache (Ctrl+F5)
- Restart the dev server

**If CORS errors appear:**
- Backend CORS is already configured for localhost:5173
- Show the CORS middleware in the code

**If npm is blocked:**
- Use `npm.cmd run dev` instead of `npm run dev`

---

## 🏆 Final Pitch (30 seconds)

> "InfraSketch makes infrastructure design accessible to every developer. No DevOps expertise required. With AI-powered code generation and a local fallback, we've solved the infrastructure automation problem in a way that's both powerful and user-friendly. It's production-ready today, and the future roadmap is clear."

---

Good luck with the judges! 🚀
