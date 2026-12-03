"use client";
import React, { useEffect, useState } from "react";
import { analyzeFactPattern, fetchExamples, syncNewLaws } from "@/lib/api";
import { AnalyzeResponse } from "@/lib/types";
import {
  clearAllLocalData,
  loadLocalHistory,
  loadLocalStats,
  LocalSavedSession,
  saveLocalSession,
  saveLocalStats,
} from "@/lib/localStorage";
import { exportReportToPdf } from "@/lib/pdfExport";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { IssueMapGraph } from "@/components/IssueMapGraph";
import { ProvisionCard } from "@/components/ProvisionCard";
import { StudyModePanel } from "@/components/StudyModePanel";
import { MootCourtArena } from "@/components/MootCourtArena";
import { CurrentLawFeed } from "@/components/CurrentLawFeed";
import { ProgressDashboard } from "@/components/ProgressDashboard";
import {
  Scale,
  ShieldAlert,
  Sparkles,
  BookOpen,
  Gavel,
  Newspaper,
  BarChart3,
  AlertOctagon,
  HardDrive,
  Trash2,
  FileDown,
  RefreshCw,
} from "lucide-react";

const FALLBACK_CHIPS = [
  {
    id: "fp_01_tenancy_en",
    title: "Chennai Oral Tenancy (EN)",
    fact_pattern:
      "Arun has been living in a rented flat in Adyar, Chennai since 2021 paying Rs. 18,000/month via UPI. There is no written or registered rental agreement. His landlord now demands Rs. 28,000/month and threatened to cut electricity unless he vacates in 10 days.",
  },
  {
    id: "fp_04_kandhuvatti_ta",
    title: "மதுரை கந்துவட்டி (Tamil)",
    fact_pattern:
      "மீனா மதுரையில் உள்ள ஒரு நிதி நிறுவனத்திடம் நகை அடகு வைத்து ரூ.8,000 கடன் வாங்கினார். வாரத்திற்கு 10% கந்துவட்டி கேட்கிறார்கள். அசல் பணத்தை திருப்பித் தரச் சென்றபோது ரூ.35,000 கேட்டு மிரட்டி நகையைத் தர மறுக்கிறார்கள்.",
  },
  {
    id: "fp_06_harassment",
    title: "Bus-Stop Harassment + WhatsApp (BSA 63)",
    fact_pattern:
      "A college student in Coimbatore was repeatedly stalked and verbally harassed by a stranger at the Gandhipuram bus stop, and also received threatening WhatsApp voice notes. She took screenshots of the WhatsApp messages and wants to file an FIR, but the local police station refused to register it saying it happened outside their jurisdiction.",
  },
  {
    id: "fp_10_groundwater_repeal_trap",
    title: "TN Groundwater Repeal Trap (2003 vs 2013)",
    fact_pattern:
      "A packaged drinking water unit in Tiruvallur is extracting deep groundwater for commercial tankers, drying up neighbouring village wells. A student wants to invoke the Tamil Nadu Groundwater (Development and Management) Act, 2003 and file a writ in Madras High Court.",
  },
];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<"studio" | "moot" | "feed" | "progress">("studio");
  const [mode, setMode] = useState<"issue_spotter" | "study">("issue_spotter");
  const [jurisdiction, setJurisdiction] = useState<"All" | "Central" | "TN">("All");
  const [factPattern, setFactPattern] = useState(FALLBACK_CHIPS[0].fact_pattern);
  const [examples, setExamples] = useState(FALLBACK_CHIPS);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<AnalyzeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 100% Device-Local State (Zero Cloud Storage)
  const [localHistory, setLocalHistory] = useState<LocalSavedSession[]>([]);
  const [analysesCount, setAnalysesCount] = useState(0);
  const [drillsPassedCount, setDrillsPassedCount] = useState(0);
  const [lawIndexInfo, setLawIndexInfo] = useState<string>("Checking for law updates...");

  useEffect(() => {
    setLocalHistory(loadLocalHistory());
    const st = loadLocalStats();
    setAnalysesCount(st.analysesCount);
    setDrillsPassedCount(st.drillsPassedCount);

    fetchExamples()
      .then((d) => {
        if (d.items && d.items.length > 0) setExamples(d.items.slice(0, 6));
      })
      .catch(() => {});

    // Automatically check for newly notified laws on load
    syncNewLaws()
      .then((res) => {
        setLawIndexInfo(`${res.total_statutes} statutes • ${res.total_cases} cases (auto-synced)`);
      })
      .catch(() => {
        setLawIndexInfo("Offline / Local index");
      });
  }, []);

  const handleAnalyze = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await analyzeFactPattern({
        fact_pattern: factPattern,
        mode,
        jurisdiction_filter: jurisdiction,
      });
      setReport(res);
      const nextCount = analysesCount + 1;
      setAnalysesCount(nextCount);
      saveLocalStats({ analysesCount: nextCount, drillsPassedCount });

      const updated = saveLocalSession({
        id: res.session_id,
        createdAt: new Date().toISOString(),
        factPattern,
        mode,
        report: res,
      });
      setLocalHistory(updated);
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? `${e.message}. Ensure FastAPI backend is running on http://localhost:8000.`
          : "Analysis failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClearLocal = () => {
    clearAllLocalData();
    setLocalHistory([]);
    setReport(null);
    setAnalysesCount(0);
    setDrillsPassedCount(0);
  };

  const handleDrillPassed = () => {
    const nextDrills = drillsPassedCount + 1;
    setDrillsPassedCount(nextDrills);
    saveLocalStats({ analysesCount, drillsPassedCount: nextDrills });
  };

  return (
    <div className="min-h-screen">
      {/* Top Header */}
      <header className="border-b border-[#C9A227]/40 bg-[#1A1A4E] text-[#F7F3E8] shadow-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#C9A227] bg-[#C9A227]/15">
              <Scale className="h-5 w-5 text-[#C9A227]" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight legal-serif">
                TN LawLens <span className="text-sm font-normal text-[#C9A227]">| தமிழ்நாடு சட்ட நுண்ணோக்கி</span>
              </h1>
              <p className="text-xs text-[#F7F3E8]/75">
                Device-Local Privacy • Auto-Updating TN &amp; Central Law Index ({lawIndexInfo})
              </p>
            </div>
          </div>

          <nav className="flex flex-wrap gap-1.5">
            {[
              { id: "studio", label: "Fact Pattern Studio", icon: Sparkles },
              { id: "moot", label: "Moot Court Arena", icon: Gavel },
              { id: "feed", label: "TN Current-Law Feed", icon: Newspaper },
              { id: "progress", label: "Progress & Glossary", icon: BarChart3 },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? "bg-[#C9A227] text-[#1A1A4E]"
                      : "text-[#F7F3E8]/85 hover:bg-white/10"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Mandatory Regulatory Banner + Device-Local Privacy Indicator */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9A227] bg-[#1A1A4E]/95 px-4 py-3 text-xs text-[#F7F3E8]">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#C9A227]" />
            <span>
              <strong className="text-[#C9A227]">Legal Information Report — Not Legal Advice:</strong>{" "}
              Never stored in Google Cloud Storage. Chats stay in your device&apos;s browser storage. For legal advice, contact an Advocate or{" "}
              <strong>TNSLSA / DLSA (15100)</strong>.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="brass">
              <HardDrive className="h-3 w-3" /> Device-Only Storage
            </Badge>
          </div>
        </div>

        {/* Local Storage History Bar */}
        <Card className="mb-5 flex flex-wrap items-center justify-between gap-3 p-3.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#1A1A4E]">
            <span className="font-bold">Saved on This Device ({localHistory.length}):</span>
            {localHistory.length === 0 ? (
              <span className="text-[#1A1A4E]/60">No local sessions yet.</span>
            ) : (
              localHistory.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setFactPattern(item.factPattern);
                    setMode(item.mode);
                    setReport(item.report);
                    setActiveTab("studio");
                  }}
                  className="max-w-[200px] truncate rounded-md border border-[#1A1A4E]/20 bg-[#F7F3E8] px-2.5 py-1 text-[11px] hover:border-[#C9A227]"
                  title={item.factPattern}
                >
                  {item.factPattern}
                </button>
              ))
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {report && (
              <Button
                variant="brass"
                onClick={() => exportReportToPdf(report, factPattern)}
                className="h-8 px-3 text-xs"
              >
                <FileDown className="h-3.5 w-3.5" /> Export Report as PDF
              </Button>
            )}
            <Button
              variant="outline"
              onClick={handleClearLocal}
              disabled={localHistory.length === 0 && !report}
              className="h-8 px-3 text-xs text-red-700 border-red-200 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear Local Chats
            </Button>
          </div>
        </Card>

        {activeTab === "studio" && (
          <div className="space-y-6">
            <Card className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#1A1A4E] legal-serif">
                    Fact Pattern Studio (நிகழ்வு ஆய்வுக் கூடம்)
                  </h2>
                  <p className="text-xs text-[#1A1A4E]/70">
                    Enter a messy fact pattern in English, Tamil (தமிழ்), or bilingual Tanglish.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-[#1A1A4E]/20 bg-[#F7F3E8] p-0.5 text-xs">
                    <button
                      onClick={() => setMode("issue_spotter")}
                      className={`rounded-md px-3 py-1 font-semibold ${
                        mode === "issue_spotter"
                          ? "bg-[#1A1A4E] text-[#F7F3E8]"
                          : "text-[#1A1A4E]"
                      }`}
                    >
                      Issue-Spotter
                    </button>
                    <button
                      onClick={() => setMode("study")}
                      className={`inline-flex items-center gap-1 rounded-md px-3 py-1 font-semibold ${
                        mode === "study"
                          ? "bg-[#C9A227] text-[#1A1A4E]"
                          : "text-[#1A1A4E]"
                      }`}
                    >
                      <BookOpen className="h-3 w-3" /> Study Mode
                    </button>
                  </div>

                  <select
                    value={jurisdiction}
                    onChange={(e) => setJurisdiction(e.target.value as typeof jurisdiction)}
                    className="rounded-lg border border-[#1A1A4E]/20 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1A1A4E]"
                  >
                    <option value="All">All Jurisdictions (Central + TN)</option>
                    <option value="TN">Tamil Nadu State Acts Only</option>
                    <option value="Central">Central Acts Only</option>
                  </select>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {examples.map((ex) => (
                  <button
                    key={ex.id}
                    onClick={() => setFactPattern(ex.fact_pattern)}
                    className="rounded-full border border-[#C9A227]/60 bg-[#F7F3E8] px-3 py-1 text-xs font-medium text-[#1A1A4E] transition hover:bg-[#C9A227]/20"
                  >
                    {ex.title}
                  </button>
                ))}
              </div>

              <textarea
                value={factPattern}
                onChange={(e) => setFactPattern(e.target.value)}
                rows={4}
                placeholder="Describe the dispute in English or தமிழ்..."
                className="mt-3 w-full rounded-xl border border-[#1A1A4E]/25 bg-white p-3.5 text-sm text-[#1A1A4E] legal-serif focus:border-[#C9A227] focus:outline-none"
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Button variant="primary" onClick={handleAnalyze} disabled={loading}>
                    <Sparkles className="h-4 w-4 text-[#C9A227]" />
                    {loading ? "Retrieving & Verifying Citations..." : "Analyze Fact Pattern"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      syncNewLaws()
                        .then((r) =>
                          setLawIndexInfo(`${r.total_statutes} statutes • ${r.total_cases} cases (synced)`)
                        )
                        .catch(() => {})
                    }
                    className="text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Sync New Laws
                  </Button>
                </div>
                {report && (
                  <span className="text-xs text-[#1A1A4E]/70">
                    Detected: <strong>{report.detected_language}</strong> • Latency:{" "}
                    <strong>{report.latency_ms} ms</strong>
                  </span>
                )}
              </div>

              {error && (
                <div className="mt-3 rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-800">
                  {error}
                </div>
              )}
            </Card>

            {report && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <Card className="p-5">
                    <h3 className="text-base font-bold text-[#1A1A4E]">
                      1. Restated Facts (தொகுக்கப்பட்ட நிகழ்வுகள்)
                    </h3>
                    <ul className="mt-2.5 space-y-1.5 text-sm text-[#1A1A4E]/90 legal-serif">
                      {report.restated_facts.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </Card>

                  <Card className="p-5">
                    <h3 className="text-base font-bold text-[#1A1A4E]">
                      2. Ranked Candidate Legal Issues
                    </h3>
                    <div className="mt-2.5 space-y-2">
                      {report.ranked_issues.map((iss, idx) => (
                        <div
                          key={iss.issue_id}
                          className="flex items-start justify-between gap-2 rounded-lg border border-[#1A1A4E]/15 bg-[#F7F3E8]/70 p-2.5"
                        >
                          <div>
                            <div className="text-sm font-bold text-[#1A1A4E]">
                              #{idx + 1} {iss.title}
                            </div>
                            <div className="text-xs text-[#1A1A4E]/75">{iss.rationale}</div>
                          </div>
                          <Badge variant="brass">{Math.round(iss.confidence * 100)}%</Badge>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>

                <IssueMapGraph
                  nodes={report.issue_graph.nodes}
                  edges={report.issue_graph.edges}
                />

                <div className="space-y-4">
                  <h3 className="text-base font-bold text-[#1A1A4E]">
                    3 &amp; 4. Verified Statutory Provisions &amp; Madras HC / SC Case Bridge
                  </h3>
                  {report.verification_failed_artifacts.length > 0 && (
                    <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-xs text-red-900">
                      <div className="flex items-center gap-2 font-bold">
                        <AlertOctagon className="h-4 w-4" /> Verification Failed Artifacts (Blocked from Display)
                      </div>
                      {report.verification_failed_artifacts.map((fa) => (
                        <div key={fa.provision_id} className="mt-1">
                          • {fa.act_name} ({fa.section_number}): {fa.reason}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="space-y-4">
                    {report.provisions.map((prov) => (
                      <ProvisionCard
                        key={prov.provision_id}
                        provision={prov}
                        studyMode={mode === "study"}
                      />
                    ))}
                  </div>
                </div>

                {mode === "study" && (
                  <StudyModePanel
                    report={report}
                    originalFacts={factPattern}
                    onDrillPassed={handleDrillPassed}
                  />
                )}

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <Card className="p-5">
                    <h3 className="text-base font-bold text-[#1A1A4E]">
                      5. Missing Facts Checklist (விடுபட்ட விவரங்கள்)
                    </h3>
                    <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-[#1A1A4E]/90">
                      {report.missing_facts_checklist.map((m, idx) => (
                        <li key={idx}>{m}</li>
                      ))}
                    </ul>
                  </Card>

                  <Card className="p-5">
                    <h3 className="text-base font-bold text-[#1A1A4E]">
                      6. Next-Step Map (அடுத்தகட்ட வழிமுறை)
                    </h3>
                    <div className="mt-2.5 space-y-2.5">
                      {report.next_step_map.map((st, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-[#1A1A4E]/15 bg-[#F7F3E8]/70 p-3 text-xs"
                        >
                          <div className="font-bold text-[#1A1A4E]">
                            {st.stage}: {st.title}
                          </div>
                          <div className="text-[11px] text-[#1A1A4E]/70">{st.title_ta}</div>
                          <p className="mt-1 text-[#1A1A4E]/85">{st.details}</p>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "moot" && <MootCourtArena defaultFacts={factPattern} />}
        {activeTab === "feed" && <CurrentLawFeed />}
        {activeTab === "progress" && (
          <ProgressDashboard
            analysesCount={analysesCount}
            drillsPassedCount={drillsPassedCount}
          />
        )}
      </main>
    </div>
  );
}
