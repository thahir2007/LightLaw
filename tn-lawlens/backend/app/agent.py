import os
import re
import time
import uuid
from typing import Any, Dict, List, Optional, Tuple

from .models import (
    AnalyzeRequest,
    AnalyzeResponse,
    CandidateIssue,
    CandidateProvision,
    FactChangeRequest,
    FactChangeResponse,
    GraphEdge,
    GraphNode,
    NextStepStage,
    ReasoningTraceStep,
    StatuteRecord,
    VerificationFailedArtifact,
)
from .retrieval import HybridLegalIndex, detect_language, normalize_and_expand_query


class LawLensAgent:
    """
    Agentic reasoning pipeline orchestrating the 5 required tools:
      1. retrieve_statute
      2. retrieve_case
      3. rank_issues
      4. verify_citation
      5. explain_reasoning
    Uses Gemini 3 Pro (via google-genai) when GEMINI_API_KEY is configured to enrich
    bilingual reasoning traces while strictly enforcing the zero-hallucination citation gate.
    """

    def __init__(self, index: Optional[HybridLegalIndex] = None):
        self.index = index or HybridLegalIndex()
        self.gemini_api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        self.gemini_model = os.environ.get("GEMINI_MODEL", "gemini-3-pro-preview")

    def _restate_facts(self, fact_pattern: str) -> List[str]:
        parts = [p.strip() for p in re.split(r"[.।\n]+", fact_pattern) if len(p.strip()) > 6]
        if not parts:
            return [fact_pattern.strip()]
        return [f"Fact {i + 1}: {p}." for i, p in enumerate(parts[:6])]

    def _build_missing_facts(self, fact_pattern: str, taxonomies: List[str]) -> List[str]:
        lowered = fact_pattern.lower()
        checklist: List[str] = []
        if "tenancy" in taxonomies and "agreement" not in lowered and "ஒப்பந்தம்" not in fact_pattern:
            checklist.append("Confirm whether any written tenancy agreement was registered on tenancy.tn.gov.in.")
        if "tenancy" in taxonomies:
            checklist.append("Exact date tenancy commenced (pre- or post-22.02.2019 TNRRRLT Act commencement) and rent payment receipts.")
        if "kandhuvatti" in taxonomies:
            checklist.append("Check whether loan exceeded Rs. 10,000 and whether a promissory note/cheque was executed (Madras HC Dr. L. Palaniappan rule).")
        if "property" in taxonomies or "boundary" in taxonomies:
            checklist.append("Verify Patta, Chitta, Adangal, FMB sketch, and whether Sale Deed is registered under S. 54 TPA / Registration Act.")
        if "evidence" in taxonomies or "whatsapp" in lowered or "வாட்ஸ்அப்" in fact_pattern:
            checklist.append("Preserve original device and compute SHA-256 hash for BSA Section 63(4) Part A & Part B certificate.")
        if "criminal_procedure" in taxonomies or "criminal" in taxonomies:
            checklist.append("Exact date/time of incident, police station jurisdiction, and whether written complaint/CSR receipt was issued.")
        if "labour" in taxonomies:
            checklist.append("Appointment letter, continuous service duration (240+ days check), and total employee headcount (>=10 for POSH IC).")
        if not checklist:
            checklist.append("Confirm exact dates of cause of action to verify Limitation Act, 1963 timelines.")
            checklist.append("Gather primary documentary/electronic records and witness contact details.")
        return checklist[:5]

    def _build_next_step_map(self, taxonomies: List[str]) -> List[NextStepStage]:
        local_auth = "Local Police Station / Taluk Office"
        local_auth_ta = "உள்ளூர் காவல் நிலையம் / வட்டாட்சியர் அலுவலகம்"
        remedy = "Appropriate Civil Court / Magistrate Court"
        remedy_ta = "தகுந்த சிவில் நீதிமன்றம் / நடுவர் நீதிமன்றம்"

        if "boundary" in taxonomies or "property" in taxonomies:
            local_auth = "Tahsildar / Taluk Head Surveyor (e-Sevai Patta & FMB Survey under TN Survey Act Ss. 5, 11)"
            local_auth_ta = "வட்டாட்சியர் / தலைமை நில அளவையர் (பட்டா & FMB சர்வே)"
            remedy = "Head Surveyor Appeal (S. 11) → Civil Suit for Declaration & Injunction (CPC O.39)"
            remedy_ta = "தலைமை சர்வேயர் மேல்முறையீடு → சிவில் நீதிமன்றத் தடையுத்தரவு"
        elif "tenancy" in taxonomies:
            local_auth = "TN Rent Authority Portal (tenancy.tn.gov.in) & Sub-Collector / Rent Authority"
            local_auth_ta = "தமிழ்நாடு வாடகை ஆணையம் (tenancy.tn.gov.in)"
            remedy = "Rent Court (RLTOP under TNRRRLT Act S. 21)"
            remedy_ta = "வாடகை நீதிமன்றம் (RLTOP மனு)"
        elif "kandhuvatti" in taxonomies:
            local_auth = "Local Police Station / Superintendent of Police (BNSS S. 173)"
            local_auth_ta = "காவல் நிலையம் / மாவட்ட காவல் கண்காணிப்பாளர்"
            remedy = "Special Court under TN Exorbitant Interest Act Ss. 5/8 (for deposit & jewel redemption)"
            remedy_ta = "சிறப்பு நீதிமன்றம் (பிரிவு 5/8 கந்துவட்டி நிவாரணம்)"
        elif "labour" in taxonomies:
            local_auth = "Internal Committee (POSH S. 4) / Local Committee at District Collectorate / Labour Officer"
            local_auth_ta = "உள் புகார் குழு (IC) / தொழிலாளர் நல அதிகாரி"
            remedy = "Labour Court / Industrial Tribunal (ID Act S. 25F)"
            remedy_ta = "தொழிலாளர் நீதிமன்றம்"

        return [
            NextStepStage(
                stage="1. Evidence",
                title="Preserve Primary & Electronic Records",
                title_ta="முதன்மை மற்றும் மின்னணு ஆதாரங்களைப் பாதுகாக்கவும்",
                details="Preserve original documents, Patta/FMB, rent/loan receipts, and compute SHA-256 hash for digital chats/CCTV (BSA S. 63(4)).",
            ),
            NextStepStage(
                stage="2. Local Authority",
                title="Approach Statutory TN / Local Authority",
                title_ta=local_auth_ta,
                details=f"Submit formal written application / complaint before: {local_auth}.",
                authority=local_auth,
            ),
            NextStepStage(
                stage="3. Statutory Remedy",
                title="Statutory Forum / Tribunal / Court",
                title_ta=remedy_ta,
                details=f"Informational pathway: {remedy}. (LawLens does not file or represent.)",
                authority=remedy,
            ),
            NextStepStage(
                stage="4. Advocate / DLSA Checkpoint",
                title="Consult Advocate or Free DLSA Legal Aid",
                title_ta="வழக்கறிஞர் அல்லது DLSA இலவச சட்ட உதவி மையத்தை அணுகவும்",
                details="Route to District Legal Services Authority (DLSA / TNSLSA Helpline 15100) or a Bar Council-enrolled Advocate before taking legal action.",
                authority="Tamil Nadu State Legal Services Authority (TNSLSA) / DLSA",
            ),
        ]

    def _optional_gemini_summary(self, fact_pattern: str, provisions: List[CandidateProvision]) -> Optional[str]:
        if not self.gemini_api_key:
            return None
        try:
            from google import genai  # type: ignore

            client = genai.Client(api_key=self.gemini_api_key)
            prov_list = ", ".join(f"{p.act_name} {p.section_number}" for p in provisions[:4])
            prompt = (
                "You are a legal education assistant for Tamil Nadu law students. "
                "In 2 concise sentences, explain why these verified statutes rank in this order for the fact pattern. "
                "Do NOT invent any new section numbers or cases.\n"
                f"Facts: {fact_pattern[:600]}\nVerified Provisions: {prov_list}"
            )
            resp = client.models.generate_content(model=self.gemini_model, contents=prompt)
            return getattr(resp, "text", None)
        except Exception:
            return None

    def analyze(self, req: AnalyzeRequest) -> AnalyzeResponse:
        t0 = time.perf_counter()
        session_id = f"sess_{uuid.uuid4().hex[:10]}"
        detected_lang = detect_language(req.fact_pattern)
        _, expanded_terms = normalize_and_expand_query(req.fact_pattern)

        # Tool 1: retrieve_statute
        t_ret = time.perf_counter()
        raw_provisions, classified_taxes = self.index.retrieve_statute(
            req.fact_pattern,
            jurisdiction_filter=req.jurisdiction_filter or "All",
            top_k=6,
        )
        self.index.log_audit(
            session_id=session_id,
            step="1_hybrid_retrieval",
            tool="retrieve_statute",
            query=req.fact_pattern,
            retrieved_ids=[s.id for s, _, _ in raw_provisions],
            verified_count=len(raw_provisions),
            failed_count=0,
            latency_ms=(time.perf_counter() - t_ret) * 1000.0,
        )

        # Optional probe to verify the 0% hallucination hard gate in tests/demos
        probe_list: List[Tuple[StatuteRecord, float, str]] = list(raw_provisions)
        if req.include_unverified_test_probe:
            probe_list.append(
                (
                    StatuteRecord(
                        id="unverified_probe_999",
                        act_name="Unverified Synthetic Act, 2025",
                        act_year=2025,
                        jurisdiction="TN",
                        section_number="Section 999",
                        marginal_note="Unverified probe",
                        plain_en="Should never be displayed.",
                        plain_ta="காட்டப்படக் கூடாது.",
                        full_text="",
                        source_url="",
                        in_force=True,
                        verified=False,
                    ),
                    0.95,
                    "Synthetic probe",
                )
            )

        # Tool 2 & 4: verify_citation + retrieve_case
        t_ver = time.perf_counter()
        verified_provisions: List[CandidateProvision] = []
        failed_artifacts: List[VerificationFailedArtifact] = []

        for stat, score, trigger in probe_list:
            ok, fail_art, temp_warn = self.index.verify_citation(stat)
            if not ok and fail_art is not None:
                failed_artifacts.append(fail_art)
                continue

            cases = self.index.retrieve_case(stat.id, req.fact_pattern, limit=3)
            study = self.index.study_annotations.get(stat.id, {})
            verified_provisions.append(
                CandidateProvision(
                    provision_id=stat.id,
                    act_name=stat.act_name,
                    act_year=stat.act_year,
                    jurisdiction=stat.jurisdiction,
                    section_number=stat.section_number,
                    marginal_note=stat.marginal_note,
                    plain_en=stat.plain_en,
                    plain_ta=stat.plain_ta,
                    source_url=stat.source_url,
                    in_force=stat.in_force,
                    amendment_history=stat.amendment_history,
                    confidence_score=score,
                    fact_trigger=trigger,
                    verified=True,
                    temporal_warning=temp_warn,
                    case_evidence=cases,
                    eli1_en=study.get("eli1_en"),
                    eli1_ta=study.get("eli1_ta"),
                    counter_argument=study.get("counter_argument"),
                    moot_prompt=study.get("moot_prompt"),
                    drill_question=study.get("drill_question"),
                    drill_options=study.get("drill_options", []),
                    drill_answer=study.get("drill_answer"),
                )
            )

        self.index.log_audit(
            session_id=session_id,
            step="2_citation_verification_and_cases",
            tool="verify_citation+retrieve_case",
            query=req.fact_pattern,
            retrieved_ids=[p.provision_id for p in verified_provisions],
            verified_count=len(verified_provisions),
            failed_count=len(failed_artifacts),
            latency_ms=(time.perf_counter() - t_ver) * 1000.0,
        )

        # Tool 3: rank_issues
        tax_title_map = {
            "tenancy": "Unregistered Tenancy & Rent Authority Jurisdiction (TNRRRLT Act)",
            "kandhuvatti": "Exorbitant Interest (Kandhuvatti) & Criminal Coercion",
            "women_safety": "Harassment / Safety of Women (Public vs. Workplace)",
            "property": "Immovable Property Title, Registration & Injunction",
            "boundary": "Land Boundary Demarcation & Taluk Survey Appeal",
            "easement": "Prescriptive Easement Right of Way (20+ Years)",
            "criminal_procedure": "FIR Registration (Zero FIR) & Arrest Safeguards",
            "evidence": "Admissibility of Electronic Records (BSA S. 63)",
            "criminal": "Criminal Cheating / Hurt / Concealment Analysis",
            "labour": "Retrenchment Compensation & Workplace Compliance",
            "local_governance": "Panchayat Road Obstruction & Planning Violation",
            "environment": "Groundwater Extraction & Environmental Writ Remedies",
            "constitutional": "Constitutional Writ Jurisdiction (Art. 226 / Art. 21)",
            "consumer": "Consumer Deficiency in Service / Defective Goods",
            "family": "Matrimonial Relief & Family Court Grounds",
            "anti_corruption": "Public Servant Corruption & TN Lokayukta",
            "general_civil": "General Civil / Statutory Dispute",
        }

        ranked_issues: List[CandidateIssue] = []
        for idx, (tax, conf) in enumerate(classified_taxes):
            linked = [p.provision_id for p in verified_provisions if tax in self._tax_for_prov(p.provision_id)]
            if not linked and idx == 0 and verified_provisions:
                linked = [verified_provisions[0].provision_id]
            ranked_issues.append(
                CandidateIssue(
                    issue_id=f"issue_{idx + 1}_{tax}",
                    title=tax_title_map.get(tax, tax.replace("_", " ").title()),
                    taxonomy=tax,
                    confidence=conf,
                    rationale=f"Detected {tax.replace('_', ' ')} triggers in fact pattern ({detected_lang}).",
                    linked_provisions=linked,
                )
            )

        # Tool 5: explain_reasoning (Study Mode trace)
        reasoning_trace: List[ReasoningTraceStep] = [
            ReasoningTraceStep(
                step=1,
                tool_name="retrieve_statute",
                summary=f"Classified {len(ranked_issues)} legal issues; expanded {len(expanded_terms)} bilingual Tamil/legacy terms.",
            ),
            ReasoningTraceStep(
                step=2,
                tool_name="verify_citation",
                summary=f"Verified {len(verified_provisions)} provisions against official India Code / TN Gazette URLs; blocked {len(failed_artifacts)} unverified items.",
            ),
        ]
        if len(verified_provisions) >= 2:
            top_p = verified_provisions[0]
            sec_p = verified_provisions[1]
            gemini_note = self._optional_gemini_summary(req.fact_pattern, verified_provisions)
            ranking_why = gemini_note or (
                f"{top_p.act_name} ({top_p.section_number}, score {top_p.confidence_score}) ranked above "
                f"{sec_p.act_name} ({sec_p.section_number}, score {sec_p.confidence_score}) due to stronger "
                f"BM25+dense lexical overlap ({top_p.fact_trigger}) and {len(top_p.case_evidence)} supporting Madras HC/SC annotations."
            )
            reasoning_trace.append(
                ReasoningTraceStep(
                    step=3,
                    tool_name="rank_issues+explain_reasoning",
                    summary="Comparative ranking & temporal validity check completed.",
                    ranking_explanation=ranking_why,
                    fact_sensitivity="Editing key threshold facts (e.g., written registration, loan > Rs.10,000 via cheque, or public vs private place) shifts ranking.",
                )
            )

        # Build visual Issue Map node graph
        nodes: List[GraphNode] = [
            GraphNode(id="fact_root", type="fact", label="Fact Pattern", sublabel=detected_lang)
        ]
        edges: List[GraphEdge] = []
        for iss in ranked_issues[:3]:
            nodes.append(GraphNode(id=iss.issue_id, type="issue", label=iss.title, confidence=iss.confidence))
            edges.append(GraphEdge(source="fact_root", target=iss.issue_id, label="triggers"))

        seen_cases = set()
        for prov in verified_provisions[:5]:
            pnode_id = f"prov_{prov.provision_id}"
            nodes.append(
                GraphNode(
                    id=pnode_id,
                    type="provision",
                    label=f"{prov.act_name.split(',')[0]} {prov.section_number}",
                    sublabel=prov.jurisdiction,
                    confidence=prov.confidence_score,
                )
            )
            # Connect to best matching issue or first issue
            parent_issue = ranked_issues[0].issue_id if ranked_issues else "fact_root"
            for iss in ranked_issues[:3]:
                if prov.provision_id in iss.linked_provisions:
                    parent_issue = iss.issue_id
                    break
            edges.append(GraphEdge(source=parent_issue, target=pnode_id, label=f"{int(prov.confidence_score*100)}%"))

            for c in prov.case_evidence[:2]:
                cnode_id = f"case_{c.case_id}"
                if cnode_id not in seen_cases:
                    seen_cases.add(cnode_id)
                    nodes.append(GraphNode(id=cnode_id, type="case", label=c.case_name, sublabel=c.court))
                edges.append(GraphEdge(source=pnode_id, target=cnode_id, label="applied in"))

        tax_list = [t for t, _ in classified_taxes]
        total_ms = round((time.perf_counter() - t0) * 1000.0, 2)
        session_audits = [a for a in self.index.audit_logs if a.session_id == session_id]

        return AnalyzeResponse(
            session_id=session_id,
            detected_language=detected_lang,
            mode=req.mode,
            restated_facts=self._restate_facts(req.fact_pattern),
            ranked_issues=ranked_issues,
            provisions=verified_provisions,
            verification_failed_artifacts=failed_artifacts,
            missing_facts_checklist=self._build_missing_facts(req.fact_pattern, tax_list),
            next_step_map=self._build_next_step_map(tax_list),
            issue_graph={
                "nodes": [n.dict() for n in nodes],
                "edges": [e.dict() for e in edges],
            },
            reasoning_trace=reasoning_trace,
            audit_trail=session_audits,
            latency_ms=total_ms,
        )

    def _tax_for_prov(self, prov_id: str) -> List[str]:
        for s in self.index.statutes:
            if s.id == prov_id:
                return s.taxonomy
        return []

    def simulate_fact_change(self, req: FactChangeRequest) -> FactChangeResponse:
        orig = self.analyze(
            AnalyzeRequest(
                fact_pattern=req.original_fact_pattern,
                mode="study",
                jurisdiction_filter=req.jurisdiction_filter,
            )
        )
        mod = self.analyze(
            AnalyzeRequest(
                fact_pattern=req.modified_fact_pattern,
                mode="study",
                jurisdiction_filter=req.jurisdiction_filter,
            )
        )

        orig_map = {p.provision_id: (idx + 1, p.confidence_score) for idx, p in enumerate(orig.provisions)}
        mod_map = {p.provision_id: (idx + 1, p.confidence_score) for idx, p in enumerate(mod.provisions)}

        shifts: List[str] = []
        for p in mod.provisions[:5]:
            if p.provision_id not in orig_map:
                shifts.append(f"NEW ENTRY: {p.act_name} ({p.section_number}) entered at Rank #{mod_map[p.provision_id][0]} ({p.confidence_score:.2f}).")
            else:
                old_r, old_s = orig_map[p.provision_id]
                new_r, new_s = mod_map[p.provision_id]
                if old_r != new_r or abs(new_s - old_s) >= 0.03:
                    shifts.append(
                        f"SHIFT: {p.act_name} ({p.section_number}) moved #{old_r} ({old_s:.2f}) → #{new_r} ({new_s:.2f})."
                    )
        if not shifts:
            shifts.append("Rankings remained stable; try altering a threshold fact (e.g., 'written registered agreement' or 'private dwelling').")

        return FactChangeResponse(
            original_top_provisions=[
                {"id": p.provision_id, "label": f"{p.act_name} — {p.section_number}", "score": p.confidence_score}
                for p in orig.provisions[:5]
            ],
            modified_top_provisions=[
                {"id": p.provision_id, "label": f"{p.act_name} — {p.section_number}", "score": p.confidence_score}
                for p in mod.provisions[:5]
            ],
            ranking_shifts=shifts,
        )
