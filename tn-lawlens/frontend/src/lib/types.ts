export interface CaseEvidence {
  case_id: string;
  case_name: string;
  court: string;
  year: number;
  citation: string;
  source_url: string;
  holding: string;
  ratio_snippet: string;
  fact_alignment: string;
  verified: boolean;
}

export interface CandidateProvision {
  provision_id: string;
  act_name: string;
  act_year: number;
  jurisdiction: "Central" | "TN";
  section_number: string;
  marginal_note: string;
  plain_en: string;
  plain_ta: string;
  source_url: string;
  in_force: boolean;
  amendment_history: string;
  confidence_score: number;
  fact_trigger: string;
  verified: boolean;
  temporal_warning?: string | null;
  case_evidence: CaseEvidence[];
  eli1_en?: string | null;
  eli1_ta?: string | null;
  counter_argument?: string | null;
  moot_prompt?: string | null;
  drill_question?: string | null;
  drill_options?: string[];
  drill_answer?: string | null;
}

export interface VerificationFailedArtifact {
  provision_id: string;
  act_name: string;
  section_number: string;
  reason: string;
  status: string;
  action: string;
}

export interface CandidateIssue {
  issue_id: string;
  title: string;
  taxonomy: string;
  confidence: number;
  rationale: string;
  linked_provisions: string[];
}

export interface NextStepStage {
  stage: string;
  title: string;
  title_ta: string;
  details: string;
  authority?: string | null;
}

export interface ReasoningTraceStep {
  step: number;
  tool_name: string;
  summary: string;
  ranking_explanation?: string | null;
  fact_sensitivity?: string | null;
}

export interface GraphNode {
  id: string;
  type: "fact" | "issue" | "provision" | "case";
  label: string;
  sublabel?: string;
  confidence?: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  label: string;
}

export interface AuditLogEntry {
  timestamp: string;
  session_id: string;
  step: string;
  tool: string;
  query: string;
  retrieved_ids: string[];
  verified_count: number;
  failed_count: number;
  latency_ms: number;
}

export interface AnalyzeResponse {
  session_id: string;
  regulatory_banner: string;
  disclaimer_detail: string;
  detected_language: string;
  mode: "issue_spotter" | "study";
  restated_facts: string[];
  ranked_issues: CandidateIssue[];
  provisions: CandidateProvision[];
  verification_failed_artifacts: VerificationFailedArtifact[];
  missing_facts_checklist: string[];
  next_step_map: NextStepStage[];
  issue_graph: {
    nodes: GraphNode[];
    edges: GraphEdge[];
  };
  reasoning_trace: ReasoningTraceStep[];
  audit_trail: AuditLogEntry[];
  latency_ms: number;
}
