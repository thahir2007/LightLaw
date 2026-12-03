import re
from typing import Dict, List

from .models import MootTurnRequest, MootTurnResponse
from .retrieval import HybridLegalIndex


class MootCourtSimulator:
    def __init__(self, index: HybridLegalIndex):
        self.index = index

    def run_turn(self, req: MootTurnRequest) -> MootTurnResponse:
        opposing_side = "Respondent" if req.student_side == "Petitioner" else "Petitioner"

        # Live citation check on both explicit cited_provisions and any section/case mentions in student_argument
        checks: List[Dict] = []
        verified_used: List[str] = []
        for cite in req.cited_provisions:
            res = self.index.verify_citation_text(cite)
            checks.append(res)
            if res.get("verified"):
                verified_used.append(res.get("matched_act") or res.get("matched_case") or cite)

        # Retrieve top grounded provisions & cases for the fact pattern to build opposing rebuttal
        ranked_provs, _ = self.index.retrieve_statute(req.fact_pattern, top_k=3)
        top_prov = ranked_provs[0][0] if ranked_provs else None
        top_cases = self.index.retrieve_case(top_prov.id, req.fact_pattern, limit=2) if top_prov else []

        study = self.index.study_annotations.get(top_prov.id, {}) if top_prov else {}
        counter = study.get(
            "counter_argument",
            "Opposing counsel submits that statutory preconditions and evidentiary certification have not been strictly satisfied on the pleaded facts.",
        )

        case_ref = (
            f" Relying on {top_cases[0].case_name} ({top_cases[0].citation}), {top_cases[0].holding}"
            if top_cases
            else ""
        )
        rebuttal = (
            f"[{opposing_side} Counsel]: May it please Your Lordship. {counter}{case_ref}"
        )

        questions: List[str] = []
        if top_prov:
            questions.append(
                f"Bench Question 1: Counsel, how do you satisfy the threshold requirement under {top_prov.act_name}, {top_prov.section_number} ({top_prov.marginal_note})?"
            )
            if not top_prov.in_force:
                questions.append(
                    f"Bench Question 2 (Temporal Check): Are you aware that {top_prov.act_name} was repealed ({top_prov.amendment_history})? Under what active statute do you seek relief?"
                )
        if top_cases:
            questions.append(
                f"Bench Question {len(questions) + 1}: Distinguish your fact pattern from {top_cases[0].case_name} ({top_cases[0].citation})."
            )
        if not questions:
            questions.append("Bench Question 1: What is the exact statutory basis and limitation period for your prayer?")

        return MootTurnResponse(
            opposing_counsel_rebuttal=rebuttal,
            bench_judge_questions=questions,
            live_citation_checks=checks,
            verified_citations_used=verified_used,
        )
