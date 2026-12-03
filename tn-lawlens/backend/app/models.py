from typing import List, Optional, Dict, Any, Literal
from pydantic import BaseModel, Field


class StatuteRecord(BaseModel):
    id: str
    act_name: str
    act_year: int
    jurisdiction: Literal["Central", "TN"]
    section_number: str
    marginal_note: str
    plain_en: str
    plain_ta: str
    full_text: str
    source_url: str
    in_force: bool = True
    effective_date: Optional[str] = None
    amendment_history: str = ""
    taxonomy: List[str] = Field(default_factory=list)
    keywords_ta: List[str] = Field(default_factory=list)
    verified: bool = True


class CaseRecord(BaseModel):
    id: str
    case_name: str
    court: str
    year: int
    citation: str
    source_url: str
    statute_links: List[str] = Field(default_factory=list)
    fact_pattern_summary: str
    holding: str
    ratio_snippet: str
    overruled: bool = False
    verified: bool = True


class CaseEvidenceAnnotation(BaseModel):
    case_id: str
    case_name: str
    court: str
    year: int
    citation: str
    source_url: str
    holding: str
    ratio_snippet: str
    fact_alignment: str
    verified: bool


class CandidateProvision(BaseModel):
    provision_id: str
    act_name: str
    act_year: int
    jurisdiction: Literal["Central", "TN"]
    section_number: str
    marginal_note: str
    plain_en: str
    plain_ta: str
    source_url: str
    in_force: bool
    amendment_history: str
    confidence_score: float
    fact_trigger: str
    verified: bool
    temporal_warning: Optional[str] = None
    case_evidence: List[CaseEvidenceAnnotation] = Field(default_factory=list)
    eli1_en: Optional[str] = None
    eli1_ta: Optional[str] = None
    counter_argument: Optional[str] = None
    moot_prompt: Optional[str] = None
    drill_question: Optional[str] = None
    drill_options: List[str] = Field(default_factory=list)
    drill_answer: Optional[str] = None


class VerificationFailedArtifact(BaseModel):
    provision_id: str
    act_name: str
    section_number: str
    reason: str
    status: Literal["VERIFICATION_FAILED"] = "VERIFICATION_FAILED"
    action: str = "Suppressed from high-confidence display; verify in India Code / TN Gazette."


class CandidateIssue(BaseModel):
    issue_id: str
    title: str
    taxonomy: str
    confidence: float
    rationale: str
    linked_provisions: List[str] = Field(default_factory=list)


class NextStepStage(BaseModel):
    stage: str
    title: str
    title_ta: str
    details: str
    authority: Optional[str] = None


class ReasoningTraceStep(BaseModel):
    step: int
    tool_name: str
    summary: str
    ranking_explanation: Optional[str] = None
    fact_sensitivity: Optional[str] = None


class GraphNode(BaseModel):
    id: str
    type: Literal["fact", "issue", "provision", "case"]
    label: str
    sublabel: Optional[str] = None
    confidence: Optional[float] = None


class GraphEdge(BaseModel):
    source: str
    target: str
    label: str


class AuditLogEntry(BaseModel):
    timestamp: str
    session_id: str
    step: str
    tool: str
    query: str
    retrieved_ids: List[str]
    verified_count: int
    failed_count: int
    latency_ms: float


class AnalyzeRequest(BaseModel):
    fact_pattern: str = Field(..., min_length=10)
    mode: Literal["issue_spotter", "study"] = "issue_spotter"
    jurisdiction_filter: Optional[Literal["All", "Central", "TN"]] = "All"
    include_unverified_test_probe: bool = False


class AnalyzeResponse(BaseModel):
    session_id: str
    regulatory_banner: str = "Legal Information Report — Not Legal Advice"
    disclaimer_detail: str = (
        "TN LawLens provides legal information and academic study support only. "
        "It is not a lawyer, does not give legal advice, and cannot file court documents. "
        "Consult a Bar Council-enrolled Advocate or Tamil Nadu State Legal Services Authority (TNSLSA / DLSA, Helpline 15100)."
    )
    detected_language: str
    mode: Literal["issue_spotter", "study"]
    restated_facts: List[str]
    ranked_issues: List[CandidateIssue]
    provisions: List[CandidateProvision]
    verification_failed_artifacts: List[VerificationFailedArtifact] = Field(default_factory=list)
    missing_facts_checklist: List[str]
    next_step_map: List[NextStepStage]
    issue_graph: Dict[str, Any]
    reasoning_trace: List[ReasoningTraceStep] = Field(default_factory=list)
    audit_trail: List[AuditLogEntry] = Field(default_factory=list)
    latency_ms: float


class FactChangeRequest(BaseModel):
    original_fact_pattern: str
    modified_fact_pattern: str
    jurisdiction_filter: Optional[Literal["All", "Central", "TN"]] = "All"


class FactChangeResponse(BaseModel):
    original_top_provisions: List[Dict[str, Any]]
    modified_top_provisions: List[Dict[str, Any]]
    ranking_shifts: List[str]


class MootTurnRequest(BaseModel):
    fact_pattern: str
    student_side: Literal["Petitioner", "Respondent"]
    student_argument: str
    cited_provisions: List[str] = Field(default_factory=list)


class MootTurnResponse(BaseModel):
    opposing_counsel_rebuttal: str
    bench_judge_questions: List[str]
    live_citation_checks: List[Dict[str, Any]]
    verified_citations_used: List[str]


class MootMemorialExportRequest(BaseModel):
    title: str
    fact_pattern: str
    side: Literal["Petitioner", "Respondent"]
    drill_completed: bool
    provisions: List[str]
    arguments: str


class MootMemorialExportResponse(BaseModel):
    unlocked: bool
    watermark: str
    markdown_content: Optional[str] = None
    message: str
