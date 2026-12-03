# Architecture Decision Record (ADR): TN LawLens

**Status:** Accepted  
**Date:** 2026-12-03  
**Architect:** Senior Full-Stack Engineer & Legal-Tech Architect (Gemini 3 Pro)  
**Target Users:** LL.B. / LL.M. students in Tamil Nadu law colleges & laypersons seeking legal information (never legal advice).

---

## 1. Context & Regulatory Guardrails
TN LawLens is a bilingual (English + Tamil) legal-information and legal-study platform tailored to Tamil Nadu and Central Indian law. Because unauthorized practice of law and legal hallucinations pose severe real-world risks, the architecture enforces three non-negotiable invariants:
1. **Information, Never Advice:** Every layperson report is stamped `"Legal Information Report — Not Legal Advice"`, avoids directive litigation strategy, and routes users to the **Tamil Nadu State Legal Services Authority (TNSLSA) / District Legal Services Authority (DLSA)** or a **Bar Council-enrolled Advocate**.
2. **Zero Unverified Provision Display (Hard Gate):** No statutory section or case citation is ever generated from model memory. Every provision must pass `verify_citation` against the ingested index with a verified `source_url` (India Code, NCRB Sankalan, or TN Gazette/PRS) and `in_force` temporal check. If verification fails, a structured `VerificationFailedArtifact` is returned instead.
3. **Full Auditability:** Every retrieval, reranking, temporal check, and verification step is persisted to an immutable `audit_logs` store surfaced in the UI.

---

## 2. Technology Stack Decisions

| Layer | Choice | Rationale |
| :--- | :--- | :--- |
| **Frontend** | Next.js 14 (App Router) + TypeScript + Tailwind CSS + shadcn/ui | Type-safe component architecture, SSR/CSR flexibility, rapid accessible UI primitives, clean bilingual (English + Tamil Unicode) rendering with `Source Serif 4` (legal text) and `Inter` (UI). |
| **Backend API** | FastAPI (Python 3.11) + Pydantic | High-performance async REST API, strict schema validation for legal artifacts, native compatibility with Python NLP/retrieval libraries and `google-genai`. |
| **Primary Relational DB** | PostgreSQL 16 + `pgvector` | Stores structured `statutes`, `cases`, `tn_procedures`, `study_annotations`, `audit_logs`, and user study progress with ACID guarantees. |
| **Vector Search** | Qdrant (Docker) + Pure-Python Hybrid BM25/Dense Fallback | Qdrant provides filtered dense vector search (`jurisdiction`, `in_force`, `taxonomy`); an embedded pure-Python BM25 + TF-IDF dense engine ensures zero-dependency execution in law-college labs or CI environments without external downloads. |
| **Reasoning Model** | Gemini 3 Pro (`gemini-3-pro-preview` / `google-genai`) | Long-context bilingual (English + Tamil) reasoning for issue spotting, counter-arguments, and moot court simulation, paired with a deterministic structured-reasoning fallback when `GEMINI_API_KEY` is absent. |
| **Agentic Loop** | Custom Typed Agentic Loop (LangGraph-compatible state machine) | Explicit 5-tool pipeline: `retrieve_statute`, `retrieve_case`, `rank_issues`, `verify_citation`, `explain_reasoning` with deterministic audit logging at every node. |

---

## 3. Retrieval & Verification Pipeline
1. **Bilingual Normalization & Issue Classification:** Detects English, Tamil (`தமிழ்`), or Tanglish/code-mixed input; maps Tamil legal terms (e.g., *கந்துவட்டி / Kandhuvatti*, *பட்டா / Patta*, *நில அளவை / Survey*, *வாடகை ஒப்பந்தம் / Tenancy*) to canonical taxonomy tags before retrieval.
2. **Jurisdiction-Constrained Hybrid Retrieval:** Combines Okapi BM25 lexical matching (exact section numbers, Act names, Tamil keywords) with dense semantic similarity, filtered by `jurisdiction` (`Central` | `TN`) and `taxonomy`.
3. **Case-Evidence Reranking:** Boosts provisions supported by verified Madras High Court or Supreme Court annotations whose `fact_pattern_summary` aligns with the input facts.
4. **Temporal Validity Check:** Flags repealed/superseded enactments (e.g., *TN Groundwater (Development and Management) Act, 2003* repealed by *Act 23 of 2013*; *IPC/CrPC/IEA* superseded by *BNS/BNSS/BSA 2023* effective 1 July 2024).
5. **Citation Verification Gate:** Validates `source_url`, `section_number`, `act_name`, and `verified` status. Unverified candidates are stripped from high-confidence output and emitted as `VerificationFailedArtifact`.

---

## 4. Ingestion Sources & Statute Shortlist
- **Official Statute Sources:**
  - [India Code (indiacode.nic.in)](https://www.indiacode.nic.in/) — Central & Tamil Nadu State Acts
  - [NCRB Sankalan Portal (ncrb.mha.gov.in)](https://www.ncrb.mha.gov.in/uploads/SankalanPortal/ChaptersBNSS.html) — BNS, BNSS, BSA 2023 text
  - [PRS Legislative Research / TN Gazette (prsindia.org)](https://prsindia.org/) — Tamil Nadu Acts & Repeal Acts
- **Case Law Sources:**
  - [Indian Kanoon (indiankanoon.org)](https://indiankanoon.org/) & Madras High Court (`mhc.tn.gov.in/judis`)
- **Central Statute Shortlist:** BNS 2023, BNSS 2023, BSA 2023, Indian Contract Act 1872, Transfer of Property Act 1882, Indian Easements Act 1882, Hindu Marriage Act 1955, Special Marriage Act 1954, CPC 1908, Limitation Act 1963, Industrial Disputes Act 1947, Consumer Protection Act 2019, POCSO Act 2012, POSH Act 2013, Constitution of India (Arts. 14, 21, 226).
- **Tamil Nadu State Statute Shortlist:** TN Regulation of Rights and Responsibilities of Landlords and Tenants Act 2017, TN Prohibition of Charging Exorbitant Interest Act 2003, TN Prohibition of Eve-Teasing / Harassment of Woman Act 1998, TN Lokayukta Act 2018, TN Private Clinical Establishments (Regulation) Act 1997, TN Groundwater (Development and Management) Act 2003 (Repealed 2013), TN Catering Establishments Act 1958, TN Town and Country Planning Act 1971, TN Panchayats Act 1994, TN Survey and Boundaries Act 1923.
