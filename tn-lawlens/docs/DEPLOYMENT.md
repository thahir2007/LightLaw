# Deployment Guide — TN LawLens

This guide covers two deployment profiles:
1. **Tamil Nadu Law-College Lab (On-Premise / Offline-Capable Docker Compose)**
2. **Low-Cost Cloud Deployment (Fly.io / Render / Railway + Neon + Qdrant Cloud)**

---

## Option 1: Law-College Computer Lab (Docker Compose)
Ideal for a local server or lab PC (8 GB RAM, 4 vCPU, Ubuntu/Windows WSL2/macOS) serving 30–60 LL.B./LL.M. students over LAN.

### Prerequisites
- Docker Engine & Docker Compose v2
- (Optional) `GEMINI_API_KEY` for live Gemini 3 Pro reasoning; without a key, TN LawLens runs its deterministic bilingual hybrid retrieval & structured reasoning engine offline.

### Steps
1. Unzip `tn-lawlens.zip` and enter the project folder:
   ```bash
   unzip tn-lawlens.zip && cd tn-lawlens
   cp .env.example .env
   ```
2. Start PostgreSQL (`pgvector`), Qdrant, FastAPI backend, and Next.js frontend:
   ```bash
   docker compose up --build -d
   ```
3. Verify services:
   - Backend health: `http://localhost:8000/health` (should report `28` statutes, `12` cases, `10` demo patterns)
   - Frontend UI: `http://localhost:3000`
   - Qdrant UI: `http://localhost:6333/dashboard`
4. Run the verification & evaluation suite inside the backend container:
   ```bash
   docker compose exec backend python3 -m unittest discover -s tests -v
   docker compose exec backend python3 scripts/evaluate.py
   ```

---

## Option 2: Low-Cost Cloud (~$5–$15/month)
- **Database:** Neon (Free/Starter PostgreSQL with `pgvector`)
- **Vector Store:** Qdrant Cloud (1 GB Free Tier) or embedded in-memory hybrid index on the backend container
- **Backend (FastAPI):** Render / Fly.io (`512 MB` RAM, Python 3.11) — set `DATA_DIR=/app/data`, `GEMINI_API_KEY`, `DATABASE_URL`, `QDRANT_URL`
- **Frontend (Next.js):** Vercel (Hobby/Free) or Cloudflare Pages — set `NEXT_PUBLIC_API_URL=https://your-backend-url`

---

## Regulatory & Academic Lab Checklist
- Confirm the `"Legal Information Report — Not Legal Advice"` banner is visible on all lab terminals.
- Ensure TNSLSA / DLSA Helpline (`15100`) is displayed in Next-Step Maps.
- Periodically run `scripts/evaluate.py` after adding new Tamil Nadu Gazette PDFs to confirm **0% unverified provision display**.
