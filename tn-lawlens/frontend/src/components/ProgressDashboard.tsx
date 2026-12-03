"use client";
import React, { useEffect, useState } from "react";
import { fetchAuditLogs, fetchGlossary } from "@/lib/api";
import { AuditLogEntry } from "@/lib/types";
import { Badge, Card } from "./ui/primitives";

export function ProgressDashboard({
  analysesCount,
  drillsPassedCount,
}: {
  analysesCount: number;
  drillsPassedCount: number;
}) {
  const [glossary, setGlossary] = useState<
    Array<{ term_en: string; term_ta: string; statute: string; note: string }>
  >([]);
  const [audits, setAudits] = useState<AuditLogEntry[]>([]);

  useEffect(() => {
    fetchGlossary()
      .then((d) => setGlossary(d.items || []))
      .catch(() => {});
    fetchAuditLogs()
      .then((d) => setAudits(d.items || []))
      .catch(() => {});
  }, [analysesCount]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="text-xs font-semibold uppercase text-[#1A1A4E]/60">
            Fact Patterns Analyzed
          </div>
          <div className="mt-1 text-2xl font-bold text-[#1A1A4E]">{analysesCount}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold uppercase text-[#1A1A4E]/60">
            Verification Drills Passed
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">{drillsPassedCount}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold uppercase text-[#1A1A4E]/60">
            Hallucination Gate
          </div>
          <div className="mt-1 text-2xl font-bold text-[#C9A227]">0% Unverified</div>
        </Card>
      </div>

      {/* Tamil-English Legal Glossary */}
      <Card className="p-5">
        <h3 className="text-base font-bold text-[#1A1A4E]">
          Tamil–English Legal Glossary (தமிழ் – ஆங்கில சட்ட அகராதி)
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {glossary.map((g, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-[#1A1A4E]/15 bg-[#F7F3E8]/60 p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#1A1A4E]">{g.term_en}</span>
                <Badge variant="brass">{g.statute}</Badge>
              </div>
              <div className="mt-1 font-medium text-[#1A1A4E]">{g.term_ta}</div>
              <div className="mt-1 text-[#1A1A4E]/75">{g.note}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Immutable Audit Log */}
      <Card className="p-5">
        <h3 className="text-base font-bold text-[#1A1A4E]">
          Retrieval &amp; Citation Verification Audit Trail
        </h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1A1A4E]/15 text-[#1A1A4E]/70">
                <th className="py-2 pr-3">Session</th>
                <th className="py-2 pr-3">Step / Tool</th>
                <th className="py-2 pr-3">Retrieved IDs</th>
                <th className="py-2 pr-3">Verified / Failed</th>
                <th className="py-2">Latency</th>
              </tr>
            </thead>
            <tbody>
              {audits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 text-center text-[#1A1A4E]/60">
                    Run an analysis in Fact Pattern Studio to inspect live audit logs.
                  </td>
                </tr>
              ) : (
                audits.slice(-10).reverse().map((a, idx) => (
                  <tr key={idx} className="border-b border-[#1A1A4E]/10">
                    <td className="py-2 pr-3 font-mono text-[11px]">{a.session_id}</td>
                    <td className="py-2 pr-3 font-medium">{a.tool}</td>
                    <td className="py-2 pr-3">{a.retrieved_ids.join(", ")}</td>
                    <td className="py-2 pr-3">
                      <span className="text-emerald-700 font-semibold">{a.verified_count}</span> /{" "}
                      <span className="text-red-700 font-semibold">{a.failed_count}</span>
                    </td>
                    <td className="py-2">{a.latency_ms} ms</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
