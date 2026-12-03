"use client";
import React from "react";
import { GraphEdge, GraphNode } from "@/lib/types";
import { Card, Badge } from "./ui/primitives";

export function IssueMapGraph({
  nodes,
  edges,
}: {
  nodes: GraphNode[];
  edges: GraphEdge[];
}) {
  const facts = nodes.filter((n) => n.type === "fact");
  const issues = nodes.filter((n) => n.type === "issue");
  const provisions = nodes.filter((n) => n.type === "provision");
  const cases = nodes.filter((n) => n.type === "case");

  const Column = ({
    title,
    titleTa,
    items,
    accent,
  }: {
    title: string;
    titleTa: string;
    items: GraphNode[];
    accent: string;
  }) => (
    <div className="flex flex-col gap-2.5">
      <div className="border-b border-[#1A1A4E]/15 pb-1">
        <div className="text-xs font-bold uppercase tracking-wider text-[#1A1A4E]">
          {title}
        </div>
        <div className="text-[11px] text-[#1A1A4E]/65">{titleTa}</div>
      </div>
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#1A1A4E]/20 p-3 text-xs text-[#1A1A4E]/50">
          No nodes
        </div>
      ) : (
        items.map((node) => (
          <div
            key={node.id}
            className={`rounded-lg border p-2.5 shadow-xs transition hover:shadow-md ${accent}`}
          >
            <div className="text-xs font-semibold text-[#1A1A4E] legal-serif">
              {node.label}
            </div>
            <div className="mt-1 flex items-center justify-between gap-2">
              {node.sublabel && (
                <span className="text-[11px] text-[#1A1A4E]/70">
                  {node.sublabel}
                </span>
              )}
              {typeof node.confidence === "number" && (
                <Badge variant="brass">
                  {Math.round(node.confidence * 100)}%
                </Badge>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );

  return (
    <Card className="p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[#1A1A4E]">
            Visual Issue Map (சட்ட சிக்கல் வரைபடம்)
          </h3>
          <p className="text-xs text-[#1A1A4E]/70">
            Fact Pattern → Ranked Issues → Verified Statutes → Madras HC / SC Case Bridge ({edges.length} verified links)
          </p>
        </div>
        <Badge variant="outline">Zero-Hallucination Verified Graph</Badge>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Column
          title="1. Fact Input"
          titleTa="நிகழ்வு"
          items={facts}
          accent="border-[#1A1A4E]/30 bg-[#F7F3E8]"
        />
        <Column
          title="2. Candidate Issues"
          titleTa="சட்ட சிக்கல்கள்"
          items={issues}
          accent="border-[#C9A227] bg-[#C9A227]/10"
        />
        <Column
          title="3. Verified Statutes"
          titleTa="சட்டப் பிரிவுகள்"
          items={provisions}
          accent="border-[#1A1A4E]/25 bg-indigo-50/50"
        />
        <Column
          title="4. Case Evidence"
          titleTa="நீதிமன்றத் தீர்ப்புகள்"
          items={cases}
          accent="border-emerald-300 bg-emerald-50/50"
        />
      </div>
    </Card>
  );
}
