"use client";
import React, { useEffect, useState } from "react";
import { fetchFeed, syncNewLaws } from "@/lib/api";
import { Badge, Button, Card } from "./ui/primitives";
import { ExternalLink, Newspaper, MapPin, RefreshCw } from "lucide-react";

export function CurrentLawFeed() {
  const [data, setData] = useState<{
    feed: {
      weekly_digest?: { week_label?: string; summary?: string; action_items?: string[] };
      items?: Array<{
        id: string;
        category: string;
        date: string;
        title: string;
        summary: string;
        impact_tn: string;
        source_url: string;
      }>;
    };
    procedures: Array<{
      id: string;
      title: string;
      title_ta: string;
      authority: string;
      statute_ref: string;
      steps: string[];
      dlsa_note: string;
    }>;
  } | null>(null);
  const [syncMsg, setSyncMsg] = useState<string>("");
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    fetchFeed().then(setData).catch(() => setData(null));
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await syncNewLaws();
      setSyncMsg(
        `Synced (Feed ${res.feed_version}): ${res.total_statutes} verified statutes & ${res.total_cases} cases active.`
      );
    } catch {
      setSyncMsg("Could not reach backend to sync laws.");
    } finally {
      setSyncing(false);
    }
  };

  if (!data) {
    return (
      <Card className="p-6 text-sm text-[#1A1A4E]/70">
        Loading TN Current-Law Lens &amp; Local Procedures (ensure FastAPI backend is running on port 8000)...
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="text-xs text-[#1A1A4E]">
          <strong>Auto-Updating Law Index:</strong> Checks verified India Code / TN Gazette updates without storing any user chats in the cloud.
          {syncMsg && <div className="mt-1 font-semibold text-emerald-700">{syncMsg}</div>}
        </div>
        <Button variant="brass" onClick={handleSync} disabled={syncing}>
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "Checking..." : "Check for New Laws & Amendments"}
        </Button>
      </Card>

      {data.feed.weekly_digest && (
        <Card className="border-[#C9A227] bg-[#1A1A4E] p-5 text-[#F7F3E8]">
          <div className="flex items-center gap-2 text-[#C9A227]">
            <Newspaper className="h-4 w-4" />
            <span className="text-xs font-bold uppercase tracking-wider">
              {data.feed.weekly_digest.week_label}
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed legal-serif">
            {data.feed.weekly_digest.summary}
          </p>
          <ul className="mt-3 space-y-1 text-xs text-[#F7F3E8]/90">
            {(data.feed.weekly_digest.action_items || []).map((it, idx) => (
              <li key={idx}>• {it}</li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {(data.feed.items || []).map((item) => (
          <Card key={item.id} className="p-4">
            <div className="flex items-center justify-between gap-2">
              <Badge variant={item.category.includes("Madras") ? "brass" : "default"}>
                {item.category}
              </Badge>
              <span className="text-xs text-[#1A1A4E]/60">{item.date}</span>
            </div>
            <h4 className="mt-2 font-bold text-[#1A1A4E] legal-serif">{item.title}</h4>
            <p className="mt-1 text-xs text-[#1A1A4E]/85">{item.summary}</p>
            <p className="mt-2 rounded bg-[#F7F3E8] p-2 text-xs text-[#1A1A4E]">
              <strong>TN Impact:</strong> {item.impact_tn}
            </p>
            <a
              href={item.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1A1A4E] underline decoration-[#C9A227]"
            >
              Read Official Source <ExternalLink className="h-3 w-3" />
            </a>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <h3 className="flex items-center gap-2 text-base font-bold text-[#1A1A4E]">
          <MapPin className="h-4 w-4 text-[#C9A227]" /> Tamil Nadu Local Procedure Pathways (தமிழ்நாடு உள்ளூர் நடைமுறைகள்)
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {data.procedures.map((proc) => (
            <div
              key={proc.id}
              className="rounded-lg border border-[#1A1A4E]/15 bg-[#F7F3E8]/60 p-3.5 text-xs"
            >
              <div className="font-bold text-[#1A1A4E]">{proc.title}</div>
              <div className="text-[11px] text-[#1A1A4E]/70">{proc.title_ta}</div>
              <div className="mt-1 font-medium text-[#1A1A4E]/80">{proc.statute_ref}</div>
              <ol className="mt-2 list-decimal space-y-1 pl-4 text-[#1A1A4E]/85">
                {proc.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
              <div className="mt-2 rounded bg-white p-2 text-[11px] text-[#1A1A4E]">
                <strong>DLSA Checkpoint:</strong> {proc.dlsa_note}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
