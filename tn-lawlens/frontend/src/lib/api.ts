import { AnalyzeResponse } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function analyzeFactPattern(params: {
  fact_pattern: string;
  mode: "issue_spotter" | "study";
  jurisdiction_filter: "All" | "Central" | "TN";
  include_unverified_test_probe?: boolean;
}): Promise<AnalyzeResponse> {
  const res = await fetch(`${API_BASE}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error(`Analyze failed: ${res.status}`);
  return res.json();
}

export async function simulateFactChange(params: {
  original_fact_pattern: string;
  modified_fact_pattern: string;
  jurisdiction_filter: "All" | "Central" | "TN";
}) {
  const res = await fetch(`${API_BASE}/api/simulate-fact-change`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error(`Simulation failed: ${res.status}`);
  return res.json();
}

export async function runMootTurn(params: {
  fact_pattern: string;
  student_side: "Petitioner" | "Respondent";
  student_argument: string;
  cited_provisions: string[];
}) {
  const res = await fetch(`${API_BASE}/api/moot/turn`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error(`Moot turn failed: ${res.status}`);
  return res.json();
}

export async function exportMootMemorial(params: {
  title: string;
  fact_pattern: string;
  side: "Petitioner" | "Respondent";
  drill_completed: boolean;
  provisions: string[];
  arguments: string;
}) {
  const res = await fetch(`${API_BASE}/api/export/moot-memorial`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error(`Export failed: ${res.status}`);
  return res.json();
}

export async function fetchFeed() {
  const res = await fetch(`${API_BASE}/api/feed`);
  if (!res.ok) throw new Error("Feed fetch failed");
  return res.json();
}

export async function fetchGlossary() {
  const res = await fetch(`${API_BASE}/api/glossary`);
  if (!res.ok) throw new Error("Glossary fetch failed");
  return res.json();
}

export async function fetchExamples() {
  const res = await fetch(`${API_BASE}/api/examples`);
  if (!res.ok) throw new Error("Examples fetch failed");
  return res.json();
}

export async function fetchAuditLogs() {
  const res = await fetch(`${API_BASE}/api/audit-logs`);
  if (!res.ok) throw new Error("Audit logs fetch failed");
  return res.json();
}

export async function syncNewLaws() {
  const res = await fetch(`${API_BASE}/api/laws/sync`, { method: "POST" });
  if (!res.ok) throw new Error("Law sync failed");
  return res.json();
}

export async function fetchLawStatus() {
  const res = await fetch(`${API_BASE}/api/laws/status`);
  if (!res.ok) throw new Error("Law status failed");
  return res.json();
}
