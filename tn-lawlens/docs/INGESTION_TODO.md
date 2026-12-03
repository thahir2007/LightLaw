# Ingestion & Gazette Verification TODOs

Per TN LawLens anti-hallucination policy, sections whose complete verbatim Gazette PDFs require offline PDF parsing or live portal session tokens are marked below rather than invented from memory. All seed provisions currently carry verified India Code / NCRB / PRS source URLs and verified statutory summaries.

- [ ] **TN Private Clinical Establishments (Regulation) Act, 1997** — Fetch full Act PDF from Tamil Nadu Health & Family Welfare Department / TN Gazette (not indexed in full text on India Code search).
- [ ] **TN Lokayukta Act, 2018 (Act 33 of 2018)** — Parse full section-by-section text from India Code Tamil Nadu handle (`123456789/2507`).
- [ ] **TN Town and Country Planning Act, 1971** — Extract Sections 47, 49, 56, and 57 (unauthorized development & lock-and-seal) verbatim from India Code TN repository.
- [ ] **TN Panchayats Act, 1994 (Act 21 of 1994)** — Extract Grama Sabha and encroachment removal provisions verbatim.
- [ ] **TN Catering Establishments Act, 1958 (Act 13 of 1958)** — Extract working hours, leave, and inspectorate powers verbatim.
- [ ] **Full BNS / BNSS / BSA 2023 Bulk Ingestion** — Run `backend/scripts/ingest_indiacode.py` in a networked environment to index all 358 BNS, 531 BNSS, and 170 BSA sections.
