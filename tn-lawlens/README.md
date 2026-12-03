# TN LawLens (தமிழ்நாடு சட்ட நுண்ணோக்கி)

**A Bilingual (English + Tamil) Legal Information & Law-Student Study AI for Tamil Nadu**

> **Regulatory Notice:** TN LawLens provides **legal information and academic study support only — never legal advice**. Layperson outputs are labeled **"Legal Information Report — Not Legal Advice"** and route users to the Tamil Nadu State Legal Services Authority (TNSLSA / DLSA) or a qualified Advocate.

---

## Key Features
1. **Fact Pattern Studio (English + Tamil):** Accepts messy English, Tamil, or code-mixed fact patterns with one-click TN example chips.
2. **Issue-Spotter Mode (6-Part Report):**
   - Restated facts
   - Ranked candidate legal issues with confidence
   - Candidate provisions (exact Act, Section, EN/TA one-liner, official India Code / TN Gazette `source_url`, confidence score, fact trigger)
   - Case-evidence bridge (1–3 Madras High Court / Supreme Court annotations per provision)
   - Missing facts checklist
   - Next-step map (Evidence → Local Authority e.g. Taluk Survey → Civil/Criminal Remedy → Advocate/DLSA Checkpoint)
3. **Interactive Issue Map:** Visual node graph (`Fact → Issue → Statute Provision → Case Law`).
4. **Study Mode:**
   - Transparent reasoning trace (why Provision A ranked above B)
   - **Fact-Change Simulator** (toggle/edit one fact and watch rankings shift live)
   - **"Explain like I'm a 1st-year"** (English + Tamil)
   - **Mandatory Verification Drill** (confirm section number & case holding before unlocking *Export to Moot Memorial*)
5. **Moot Court Arena:** Two-panel debate where the student argues one side and AI generates opposing counsel rebuttals and bench judge questions with live citation verification.
6. **TN Current-Law Lens & Progress Dashboard:** Madras HC/SC updates, TN state amendments, local procedure reminders, weekly "What changed" digest, Tamil legal glossary, and immutable retrieval/verification audit log.

---

## Quick Start (Docker Compose)
```bash
cp .env.example .env
# Optional: set GEMINI_API_KEY in .env for live Gemini 3 Pro reasoning (deterministic fallback works offline)
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API & Swagger Docs: `http://localhost:8000/docs`
- Qdrant Dashboard: `http://localhost:6333/dashboard`

## Local Development (Without Docker)
### Backend
```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
### Run Tests & Evaluation
```bash
PYTHONPATH=backend python3 -m unittest discover -s backend/tests -v
PYTHONPATH=backend python3 backend/scripts/evaluate.py
```
### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Repository Structure
- `docs/ADR.md` — Architecture Decision Record
- `docs/EVALUATION_REPORT.md` — Benchmark results on 10 TN fact patterns
- `docs/DEPLOYMENT.md` — Law-college lab & low-cost cloud deployment guide
- `docs/UI_ARTIFACTS.md` — UI/UX design system & screen specifications
- `docs/INGESTION_TODO.md` — Pending full-text gazette extractions
- `data/` — Verified statutes, Madras HC/SC cases, TN procedures, study annotations, Tamil glossary, demo dataset
- `backend/` — FastAPI app, hybrid BM25 + dense retrieval, verification gate, Gemini 3 Pro agentic loop, tests
- `frontend/` — Next.js + TypeScript + Tailwind + shadcn-style UI
