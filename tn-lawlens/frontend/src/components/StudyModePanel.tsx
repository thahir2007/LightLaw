"use client";
import React, { useState } from "react";
import { AnalyzeResponse } from "@/lib/types";
import { exportMootMemorial, simulateFactChange } from "@/lib/api";
import { Badge, Button, Card } from "./ui/primitives";
import { CheckCircle2, FileDown, FlaskConical, ShieldCheck } from "lucide-react";

export function StudyModePanel({
  report,
  originalFacts,
  onDrillPassed,
}: {
  report: AnalyzeResponse;
  originalFacts: string;
  onDrillPassed: () => void;
}) {
  const [modifiedFacts, setModifiedFacts] = useState(originalFacts);
  const [simResult, setSimResult] = useState<{
    ranking_shifts: string[];
  } | null>(null);
  const [simLoading, setSimLoading] = useState(false);

  // Mandatory Verification Drill
  const drillProv = report.provisions.find((p) => p.drill_question);
  const [selectedOpt, setSelectedOpt] = useState("");
  const [drillPassed, setDrillPassed] = useState(false);
  const [drillFeedback, setDrillFeedback] = useState("");
  const [memorialText, setMemorialText] = useState<string | null>(null);

  const handleSimulate = async () => {
    setSimLoading(true);
    try {
      const res = await simulateFactChange({
        original_fact_pattern: originalFacts,
        modified_fact_pattern: modifiedFacts,
        jurisdiction_filter: "All",
      });
      setSimResult(res);
    } catch {
      setSimResult({
        ranking_shifts: ["Backend offline — start FastAPI on port 8000 to run live simulation."],
      });
    } finally {
      setSimLoading(false);
    }
  };

  const handleCheckDrill = () => {
    if (!drillProv) {
      setDrillPassed(true);
      onDrillPassed();
      return;
    }
    if (selectedOpt === drillProv.drill_answer) {
      setDrillPassed(true);
      setDrillFeedback("Verified! You confirmed the statutory section and holding. Moot Memorial export unlocked.");
      onDrillPassed();
    } else {
      setDrillFeedback("Not quite — re-check the Provision Card & Case-Evidence Bridge above before exporting.");
    }
  };

  const handleExport = async () => {
    try {
      const res = await exportMootMemorial({
        title: `TN LawLens Moot Memorial — ${report.ranked_issues[0]?.title || "Legal Issue"}`,
        fact_pattern: originalFacts,
        side: "Petitioner",
        drill_completed: drillPassed,
        provisions: report.provisions.map((p) => `${p.act_name} — ${p.section_number}`),
        arguments: report.reasoning_trace.map((r) => r.ranking_explanation || r.summary).join("\n\n"),
      });
      if (res.unlocked && res.markdown_content) {
        setMemorialText(res.markdown_content);
      }
    } catch {
      setMemorialText(
        `# DRAFT FOR REVIEW — ACADEMIC MOOT MEMORIAL ONLY\n\nFacts: ${originalFacts}\n\nProvisions: ${report.provisions
          .map((p) => `${p.act_name} ${p.section_number}`)
          .join(", ")}`
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Transparent Reasoning Trace */}
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#1A1A4E]">
            Study Mode: Transparent Reasoning Trace (கற்றல் தடம்)
          </h3>
          <Badge variant="brass">LL.B. / LL.M. Study Lens</Badge>
        </div>
        <div className="mt-3 space-y-2.5">
          {report.reasoning_trace.map((step) => (
            <div
              key={step.step}
              className="rounded-lg border border-[#1A1A4E]/15 bg-[#F7F3E8]/70 p-3 text-xs"
            >
              <div className="font-bold text-[#1A1A4E]">
                Step {step.step}: {step.tool_name}
              </div>
              <p className="mt-0.5 text-[#1A1A4E]/85">{step.summary}</p>
              {step.ranking_explanation && (
                <p className="mt-1.5 rounded bg-white p-2 text-[#1A1A4E]">
                  <strong>Why Provision A ranked above B:</strong> {step.ranking_explanation}
                </p>
              )}
              {step.fact_sensitivity && (
                <p className="mt-1 text-[#1A1A4E]/75">
                  <strong>Fact Sensitivity:</strong> {step.fact_sensitivity}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Counter-Arguments */}
        <div className="mt-4">
          <div className="text-xs font-bold uppercase tracking-wider text-[#1A1A4E]/70">
            Counter-Arguments (Opposing Counsel Lens)
          </div>
          <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
            {report.provisions
              .filter((p) => p.counter_argument)
              .slice(0, 2)
              .map((p) => (
                <div
                  key={p.provision_id}
                  className="rounded-lg border border-[#C9A227]/40 bg-white p-3 text-xs"
                >
                  <div className="font-bold text-[#1A1A4E]">
                    {p.act_name} ({p.section_number})
                  </div>
                  <p className="mt-1 text-[#1A1A4E]/80">{p.counter_argument}</p>
                </div>
              ))}
          </div>
        </div>
      </Card>

      {/* Fact-Change Simulator */}
      <Card className="p-5">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-[#C9A227]" />
          <h3 className="text-base font-bold text-[#1A1A4E]">
            Fact-Change Simulator (நிகழ்வு மாற்றப் பரிசோதனை)
          </h3>
        </div>
        <p className="mt-1 text-xs text-[#1A1A4E]/70">
          Edit one threshold fact (e.g., change &quot;no written agreement&quot; to &quot;registered written agreement&quot;, or &quot;bus stop&quot; to &quot;private dwelling&quot;) and watch the statutory ranking shift.
        </p>
        <textarea
          value={modifiedFacts}
          onChange={(e) => setModifiedFacts(e.target.value)}
          rows={3}
          className="mt-2 w-full rounded-lg border border-[#1A1A4E]/25 bg-white p-3 text-sm text-[#1A1A4E] focus:border-[#C9A227] focus:outline-none"
        />
        <div className="mt-2 flex items-center gap-3">
          <Button variant="brass" onClick={handleSimulate} disabled={simLoading}>
            {simLoading ? "Simulating..." : "Simulate Ranking Shift"}
          </Button>
        </div>
        {simResult && (
          <div className="mt-3 space-y-1.5 rounded-lg bg-[#1A1A4E] p-3 text-xs text-[#F7F3E8]">
            {simResult.ranking_shifts.map((s, idx) => (
              <div key={idx}>• {s}</div>
            ))}
          </div>
        )}
      </Card>

      {/* Mandatory Verification Drill + Export to Moot Memorial */}
      <Card className="p-5 border-[#C9A227]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#C9A227]" />
            <h3 className="text-base font-bold text-[#1A1A4E]">
              Mandatory Verification Drill (சரிபார்ப்புப் பயிற்சி)
            </h3>
          </div>
          {drillPassed && (
            <Badge variant="success">
              <CheckCircle2 className="h-3 w-3" /> Drill Passed
            </Badge>
          )}
        </div>

        {drillProv ? (
          <div className="mt-3 space-y-2 text-sm">
            <p className="font-medium text-[#1A1A4E]">{drillProv.drill_question}</p>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {(drillProv.drill_options || []).map((opt) => (
                <label
                  key={opt}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-xs ${
                    selectedOpt === opt
                      ? "border-[#1A1A4E] bg-[#C9A227]/20 font-semibold"
                      : "border-[#1A1A4E]/20 bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="drill"
                    checked={selectedOpt === opt}
                    onChange={() => setSelectedOpt(opt)}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </div>
        ) : (
          <p className="mt-2 text-xs text-[#1A1A4E]/75">
            Confirm you have verified the statutory section numbers and official source links above.
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button variant="primary" onClick={handleCheckDrill}>
            Verify Answer
          </Button>
          <Button
            variant="brass"
            disabled={!drillPassed}
            onClick={handleExport}
          >
            <FileDown className="h-4 w-4" />
            Export to Moot Memorial (Draft for Review)
          </Button>
        </div>
        {drillFeedback && (
          <p className="mt-2 text-xs font-medium text-[#1A1A4E]">{drillFeedback}</p>
        )}
        {memorialText && (
          <pre className="mt-3 max-h-60 overflow-auto rounded-lg border border-[#1A1A4E]/20 bg-[#F7F3E8] p-3 text-xs text-[#1A1A4E]">
            {memorialText}
          </pre>
        )}
      </Card>
    </div>
  );
}
