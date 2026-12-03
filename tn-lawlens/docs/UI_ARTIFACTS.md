# TN LawLens — UI/UX & Artifact Specification

## Visual Design System
- **Primary Indigo:** `#1A1A4E` (headers, primary buttons, regulatory banner, legal authority emphasis)
- **Warm Brass:** `#C9A227` (Tamil Nadu State Act badges, active mode highlight, verification drill border, accents)
- **Parchment Surface:** `#F7F3E8` (main background with subtle inline SVG **Kolam** dot-and-diamond grid)
- **Typography:**
  - `Source Serif 4` (`legal-serif`) for statutory provisions, case holdings, and oral submissions
  - `Inter` for controls, navigation, confidence badges, and audit tables

## Key Screens Implemented (`frontend/src/components/` & `frontend/src/app/page.tsx`)
1. **Fact Pattern Studio (`page.tsx`):**
   - Regulatory notice banner (`Legal Information Report — Not Legal Advice` + TNSLSA/DLSA Helpline `15100`)
   - Bilingual English / தமிழ் textarea + 1-click TN example chips
   - `Issue-Spotter` vs. `Study Mode` toggle & Jurisdiction filter (`All` | `Central` | `TN`)
   - 6-Part Output: Restated Facts, Ranked Issues, Verified Provisions, Case-Evidence Bridge, Missing Facts Checklist, Next-Step Map
2. **Visual Issue Map (`IssueMapGraph.tsx`):**
   - 4-column node graph: `Fact Input → Candidate Issues → Verified Statutes → Madras HC / SC Case Evidence`
3. **Provision Card (`ProvisionCard.tsx`):**
   - Confidence badge, `"Verify in official source"` external link button, Temporal Validity Alert (for repealed Acts such as TN Groundwater Act 2003), Case-Evidence Trail drawer, and `"Explain like I'm a 1st-year"` (English + Tamil) toggle
4. **Study Mode Panel (`StudyModePanel.tsx`):**
   - Step-by-step reasoning trace (`Why Provision A ranked above B`)
   - Counter-arguments (Opposing Counsel Lens)
   - **Fact-Change Simulator** (live ranking shift comparison)
   - **Mandatory Verification Drill** gating `"Export to Moot Memorial (Draft for Review)"`
5. **Moot Court Arena (`MootCourtArena.tsx`):**
   - Two-panel debate (Student Counsel vs. Opposing Counsel & Bench Judge questions) with live citation verification badges
6. **TN Current-Law Lens (`CurrentLawFeed.tsx`) & Progress Dashboard (`ProgressDashboard.tsx`):**
   - Weekly "What Changed" digest, Madras HC/SC updates, TN local procedure pathways (Taluk Survey, Rent Authority, Kandhuvatti Special Court, DLSA), Tamil–English Legal Glossary, and Retrieval/Verification Audit Trail table.
