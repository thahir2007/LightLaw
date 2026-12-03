import { AnalyzeResponse } from "./types";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Exports the Legal Information Report directly on the user's device using
 * a print-formatted window (Save as PDF), ensuring zero cloud upload.
 */
export function exportReportToPdf(report: AnalyzeResponse, factPattern: string): void {
  if (typeof window === "undefined") return;

  const issuesHtml = report.ranked_issues
    .map(
      (iss, i) =>
        `<li><strong>#${i + 1} ${escapeHtml(iss.title)}</strong> (${Math.round(
          iss.confidence * 100
        )}%) — ${escapeHtml(iss.rationale)}</li>`
    )
    .join("");

  const provsHtml = report.provisions
    .map(
      (p) => `
      <div class="card">
        <div class="meta">${escapeHtml(p.jurisdiction)} • Confidence ${Math.round(
        p.confidence_score * 100
      )}%</div>
        <h4>${escapeHtml(p.act_name)} — ${escapeHtml(p.section_number)}</h4>
        <p><em>${escapeHtml(p.marginal_note)}</em></p>
        <p><strong>EN:</strong> ${escapeHtml(p.plain_en)}</p>
        <p><strong>TA:</strong> ${escapeHtml(p.plain_ta)}</p>
        <p><strong>Official Source:</strong> ${escapeHtml(p.source_url)}</p>
        ${
          p.temporal_warning
            ? `<p class="warn"><strong>Temporal Alert:</strong> ${escapeHtml(
                p.temporal_warning
              )}</p>`
            : ""
        }
        ${
          p.case_evidence.length > 0
            ? `<ul>${p.case_evidence
                .map(
                  (c) =>
                    `<li><strong>${escapeHtml(c.case_name)}</strong> (${escapeHtml(
                      c.citation
                    )}): ${escapeHtml(c.holding)}</li>`
                )
                .join("")}</ul>`
            : ""
        }
      </div>`
    )
    .join("");

  const missingHtml = report.missing_facts_checklist
    .map((m) => `<li>${escapeHtml(m)}</li>`)
    .join("");

  const nextHtml = report.next_step_map
    .map(
      (s) =>
        `<li><strong>${escapeHtml(s.stage)} — ${escapeHtml(s.title)}:</strong> ${escapeHtml(
          s.details
        )}</li>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>TN LawLens — Legal Information Report</title>
  <style>
    body { font-family: Georgia, serif; color: #1A1A4E; background: #fff; margin: 28px; line-height: 1.5; }
    .banner { background: #1A1A4E; color: #F7F3E8; padding: 12px 16px; border-left: 6px solid #C9A227; margin-bottom: 18px; font-family: sans-serif; font-size: 12px; }
    h1 { margin: 0 0 4px 0; font-size: 22px; }
    h2 { border-bottom: 1px solid #C9A227; padding-bottom: 4px; margin-top: 20px; font-size: 16px; }
    .card { border: 1px solid #d5d0c3; background: #F7F3E8; padding: 12px; margin-bottom: 12px; border-radius: 6px; page-break-inside: avoid; }
    .card h4 { margin: 4px 0; font-size: 14px; }
    .meta { font-family: sans-serif; font-size: 11px; color: #555; }
    .warn { color: #991b1b; background: #fee2e2; padding: 6px; border-radius: 4px; }
    .footer { margin-top: 24px; font-size: 11px; color: #555; border-top: 1px solid #ccc; padding-top: 8px; }
  </style>
</head>
<body>
  <div class="banner">
    <strong>${escapeHtml(report.regulatory_banner)}</strong><br/>
    ${escapeHtml(report.disclaimer_detail)}
  </div>
  <h1>TN LawLens — Legal Information &amp; Case Bridge Report</h1>
  <div class="meta">Generated locally on device • Language: ${escapeHtml(
    report.detected_language
  )} • Mode: ${escapeHtml(report.mode)}</div>

  <h2>1. Input &amp; Restated Facts</h2>
  <p>${escapeHtml(factPattern)}</p>
  <ul>${report.restated_facts.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>

  <h2>2. Ranked Candidate Legal Issues</h2>
  <ul>${issuesHtml}</ul>

  <h2>3 &amp; 4. Verified Statutory Provisions &amp; Madras HC / SC Case Bridge</h2>
  ${provsHtml}

  <h2>5. Missing Facts Checklist</h2>
  <ul>${missingHtml}</ul>

  <h2>6. Next-Step Map (Evidence → Authority → Remedy → Advocate / DLSA)</h2>
  <ul>${nextHtml}</ul>

  <div class="footer">
    Exported directly from device localStorage (zero cloud storage). For legal advice or representation, contact a Bar Council-enrolled Advocate or TNSLSA/DLSA Helpline 15100.
  </div>
</body>
</html>`;

  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 250);
}
