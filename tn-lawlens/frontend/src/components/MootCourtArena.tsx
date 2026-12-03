"use client";
import React, { useState } from "react";
import { runMootTurn } from "@/lib/api";
import { Badge, Button, Card } from "./ui/primitives";
import { Gavel, CheckCircle2, XCircle } from "lucide-react";

export function MootCourtArena({ defaultFacts }: { defaultFacts: string }) {
  const [facts, setFacts] = useState(
    defaultFacts ||
      "Landlord filed an eviction petition under Section 21(2)(a) of the TNRRRLT Act, 2017 because no written tenancy agreement was registered."
  );
  const [side, setSide] = useState<"Petitioner" | "Respondent">("Respondent");
  const [argument, setArgument] = useState(
    "May it please Your Lordship. The Respondent-tenant repeatedly sent draft agreements via WhatsApp, and the landlord refused to execute registration under Section 4(2)."
  );
  const [citationsInput, setCitationsInput] = useState(
    "S. Srinivasan v. G. Sridhar, TNRRRLT Act 2017 Section 21(2)(a)"
  );
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    opposing_counsel_rebuttal: string;
    bench_judge_questions: string[];
    live_citation_checks: Array<{ query: string; verified: boolean; matched_act?: string; matched_case?: string; reason?: string }>;
  } | null>(null);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const cited = citationsInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await runMootTurn({
        fact_pattern: facts,
        student_side: side,
        student_argument: argument,
        cited_provisions: cited,
      });
      setResult(res);
    } catch {
      setResult({
        opposing_counsel_rebuttal:
          "[Opposing Counsel]: Backend offline — start FastAPI on port 8000 for live Madras HC/SC moot simulation.",
        bench_judge_questions: ["Bench Question: Please start the backend API to run live citation checks."],
        live_citation_checks: [],
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Left Panel: Student Counsel */}
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#1A1A4E]">
            <Gavel className="h-4 w-4 text-[#C9A227]" /> Student Counsel Podium (வாதாடும் பக்கம்)
          </h3>
          <div className="flex gap-1.5">
            {(["Petitioner", "Respondent"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSide(s)}
                className={`rounded-md px-3 py-1 text-xs font-semibold ${
                  side === s
                    ? "bg-[#1A1A4E] text-[#F7F3E8]"
                    : "border border-[#1A1A4E]/20 text-[#1A1A4E]"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <label className="mt-3 block text-xs font-semibold text-[#1A1A4E]/75">
          Moot Proposition / Facts
        </label>
        <textarea
          value={facts}
          onChange={(e) => setFacts(e.target.value)}
          rows={3}
          className="mt-1 w-full rounded-lg border border-[#1A1A4E]/20 bg-[#F7F3E8]/50 p-2.5 text-xs text-[#1A1A4E]"
        />

        <label className="mt-3 block text-xs font-semibold text-[#1A1A4E]/75">
          Your Oral Submission ({side})
        </label>
        <textarea
          value={argument}
          onChange={(e) => setArgument(e.target.value)}
          rows={4}
          className="mt-1 w-full rounded-lg border border-[#1A1A4E]/20 bg-white p-2.5 text-sm text-[#1A1A4E] legal-serif"
        />

        <label className="mt-3 block text-xs font-semibold text-[#1A1A4E]/75">
          Citations Relied Upon (comma-separated for live verification)
        </label>
        <input
          value={citationsInput}
          onChange={(e) => setCitationsInput(e.target.value)}
          className="mt-1 w-full rounded-lg border border-[#1A1A4E]/20 bg-white px-3 py-2 text-xs text-[#1A1A4E]"
        />

        <div className="mt-4">
          <Button variant="primary" onClick={handleSubmit} disabled={loading}>
            {loading ? "Bench Reviewing..." : "Submit Oral Argument & Verify Citations"}
          </Button>
        </div>
      </Card>

      {/* Right Panel: Opposing Counsel & Bench */}
      <Card className="p-5">
        <h3 className="text-base font-bold text-[#1A1A4E]">
          Opposing Counsel &amp; Bench Questions (எதிர் வாதம் &amp; நீதிபதி கேள்விகள்)
        </h3>
        {!result ? (
          <div className="mt-6 rounded-lg border border-dashed border-[#1A1A4E]/25 bg-[#F7F3E8]/60 p-6 text-center text-xs text-[#1A1A4E]/70">
            Submit your oral argument on the left to trigger Opposing Counsel&apos;s rebuttal, Madras HC/SC Bench questions, and live citation verification.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="rounded-lg border border-[#C9A227] bg-[#F7F3E8] p-3.5 text-sm text-[#1A1A4E] legal-serif">
              {result.opposing_counsel_rebuttal}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#1A1A4E]/70">
                Bench Judge Questions
              </div>
              {result.bench_judge_questions.map((q, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-[#1A1A4E]/15 bg-indigo-50/40 p-2.5 text-xs text-[#1A1A4E]"
                >
                  {q}
                </div>
              ))}
            </div>

            {result.live_citation_checks.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#1A1A4E]/70">
                  Live Citation Verification Gate
                </div>
                {result.live_citation_checks.map((chk, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-lg border border-[#1A1A4E]/15 bg-white p-2 text-xs"
                  >
                    <span className="font-medium text-[#1A1A4E]">
                      {chk.matched_act || chk.matched_case || chk.query}
                    </span>
                    {chk.verified ? (
                      <Badge variant="success">
                        <CheckCircle2 className="h-3 w-3" /> Verified
                      </Badge>
                    ) : (
                      <Badge variant="danger">
                        <XCircle className="h-3 w-3" /> Unverified
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
