"use client";
import React, { useState } from "react";
import { CandidateProvision } from "@/lib/types";
import { Badge, Button, Card } from "./ui/primitives";
import {
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  BookOpen,
  Scale,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export function ProvisionCard({
  provision,
  studyMode,
}: {
  provision: CandidateProvision;
  studyMode: boolean;
}) {
  const [showCases, setShowCases] = useState(true);
  const [showEli1, setShowEli1] = useState(false);

  return (
    <Card className="p-5 transition hover:border-[#C9A227]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={provision.jurisdiction === "TN" ? "brass" : "default"}>
              {provision.jurisdiction === "TN" ? "Tamil Nadu State Act" : "Central Act"}
            </Badge>
            <Badge variant="success">
              <CheckCircle2 className="h-3 w-3" /> Verified Source
            </Badge>
            <Badge variant="outline">
              Confidence: {Math.round(provision.confidence_score * 100)}%
            </Badge>
          </div>
          <h4 className="mt-2 text-lg font-bold text-[#1A1A4E] legal-serif">
            {provision.act_name} — {provision.section_number}
          </h4>
          <p className="text-xs font-medium text-[#1A1A4E]/70">
            {provision.marginal_note}
          </p>
        </div>

        <a
          href={provision.source_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9A227] bg-[#F7F3E8] px-3 py-1.5 text-xs font-semibold text-[#1A1A4E] hover:bg-[#C9A227]/20"
        >
          Verify in official source <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {provision.temporal_warning && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
          <div>
            <strong>Temporal Validity Alert:</strong> {provision.temporal_warning}
          </div>
        </div>
      )}

      <div className="mt-3 grid grid-cols-1 gap-2 rounded-lg bg-[#F7F3E8]/70 p-3 text-sm md:grid-cols-2">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A4E]/60">
            Plain English
          </span>
          <p className="mt-0.5 text-[#1A1A4E] legal-serif">{provision.plain_en}</p>
        </div>
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A4E]/60">
            எளிய தமிழ் விளக்கம் (Tamil)
          </span>
          <p className="mt-0.5 text-[#1A1A4E]">{provision.plain_ta}</p>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1A1A4E]/75">
        <span>
          <strong>Fact Trigger:</strong> {provision.fact_trigger}
        </span>
        <span className="italic">{provision.amendment_history}</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() => setShowCases((prev) => !prev)}
          className="h-8 px-3 text-xs"
        >
          <Scale className="h-3.5 w-3.5" />
          Case-Evidence Bridge ({provision.case_evidence.length})
          {showCases ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </Button>

        {(studyMode || provision.eli1_en) && (
          <Button
            variant="ghost"
            onClick={() => setShowEli1((prev) => !prev)}
            className="h-8 border border-[#1A1A4E]/15 px-3 text-xs"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Explain like I&apos;m a 1st-year (EN + TA)
          </Button>
        )}
      </div>

      {showEli1 && (provision.eli1_en || provision.eli1_ta) && (
        <div className="mt-3 rounded-lg border border-[#C9A227]/50 bg-[#C9A227]/10 p-3 text-xs">
          <div className="font-bold text-[#1A1A4E]">1st-Year Law Student Guide:</div>
          {provision.eli1_en && <p className="mt-1 text-[#1A1A4E]">{provision.eli1_en}</p>}
          {provision.eli1_ta && <p className="mt-1.5 text-[#1A1A4E]/90">{provision.eli1_ta}</p>}
        </div>
      )}

      {showCases && provision.case_evidence.length > 0 && (
        <div className="mt-3 space-y-2 border-t border-[#1A1A4E]/10 pt-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[#1A1A4E]/70">
            Madras HC / Supreme Court Case-Evidence Trail
          </div>
          {provision.case_evidence.map((c) => (
            <div
              key={c.case_id}
              className="rounded-lg border border-[#1A1A4E]/15 bg-white p-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#1A1A4E] legal-serif">
                  {c.case_name} — <span className="font-normal">{c.citation}</span>
                </span>
                <a
                  href={c.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#1A1A4E] underline decoration-[#C9A227]"
                >
                  {c.court} <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <p className="mt-1 text-[#1A1A4E]/85">
                <strong>Holding:</strong> {c.holding}
              </p>
              <p className="mt-1 text-[#1A1A4E]/70">
                <strong>Fact Alignment:</strong> {c.fact_alignment}
              </p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
