# TN LawLens — Evaluation Report

**Evaluation Date:** 2026-12-03  
**Corpus:** 28 Verified Central & TN Provisions, 12 Verified Madras HC / SC Cases, 10 Human-Verified TN Fact Patterns

## Summary Metrics vs. Success Targets

| Metric | Target | Measured | Status |
| :--- | :--- | :--- | :--- |
| **Citation Accuracy** | >= 95.0% | **100.0%** (55/55) | PASS |
| **Top-5 Issue / Provision Recall** | >= 85.0% | **87.0%** (20/23) | PASS |
| **Hallucination Rate (Unverified Displayed)** | 0.0% (Hard Gate) | **0.0%** (10/10 probes blocked) | PASS |
| **Tamil–English Bilingual Parity** | >= 90.0% | **100.0%** | PASS |
| **Avg. Time to First Issue Map** | < 10,000 ms | **1.82 ms** | PASS |

## Per-Case Breakdown (10 TN Fact Patterns)

| ID | Language | Fact Pattern | Top-5 Recall | Probe Blocked | Latency (ms) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `fp_01_tenancy_en` | en | Chennai Oral Tenancy Eviction Dispute | 100% | Yes | 2.74 |
| `fp_02_tenancy_ta` | ta | சென்னை வாடகை ஒப்பந்தம் இல்லாத வீடு காலி வழக்கு | 100% | Yes | 1.73 |
| `fp_03_kandhuvatti_en` | en | Madurai Daily-Interest (Kandhuvatti) Jewel Pledge | 50% | Yes | 1.91 |
| `fp_04_kandhuvatti_ta` | ta | மதுரை கந்துவட்டி மற்றும் நகை மீட்பு | 100% | Yes | 0.86 |
| `fp_05_property_gpa` | en | Unregistered GPA Plot Purchase & Boundary Encroachment | 100% | Yes | 1.76 |
| `fp_06_harassment_public_vs_private` | en | College Bus-Stop Harassment & WhatsApp Evidence | 75% | Yes | 2.01 |
| `fp_07_workplace_posh` | en | Chennai IT Startup Workplace Harassment & Retrenchment | 100% | Yes | 1.84 |
| `fp_08_cheating_civil_vs_criminal` | en | Double Sale of Land & Police Arrest Safeguards | 100% | Yes | 2.1 |
| `fp_09_easement_pathway` | bilingual | Village Pathway Obstruction (22 Years Use) — ஈஸ்மென்ட் | 75% | Yes | 1.68 |
| `fp_10_groundwater_repeal_trap` | en | Borewell Extraction & Repealed TN Groundwater Act Trap | 100% | Yes | 1.6 |
