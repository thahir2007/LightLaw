import { AnalyzeResponse } from "./types";

const HISTORY_KEY = "tn_lawlens_history_v1";
const MOOT_KEY = "tn_lawlens_moot_v1";
const STATS_KEY = "tn_lawlens_stats_v1";

export interface LocalSavedSession {
  id: string;
  createdAt: string;
  factPattern: string;
  mode: "issue_spotter" | "study";
  report: AnalyzeResponse;
}

export interface LocalMootEntry {
  id: string;
  createdAt: string;
  side: "Petitioner" | "Respondent";
  argument: string;
  rebuttal: string;
}

export interface LocalStats {
  analysesCount: number;
  drillsPassedCount: number;
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadLocalHistory(): LocalSavedSession[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as LocalSavedSession[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalSession(entry: LocalSavedSession): LocalSavedSession[] {
  const existing = loadLocalHistory();
  const updated = [entry, ...existing.filter((x) => x.id !== entry.id)].slice(0, 30);
  if (isBrowser()) {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function loadLocalMootHistory(): LocalMootEntry[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(MOOT_KEY);
    return raw ? (JSON.parse(raw) as LocalMootEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalMootEntry(entry: LocalMootEntry): LocalMootEntry[] {
  const existing = loadLocalMootHistory();
  const updated = [entry, ...existing].slice(0, 30);
  if (isBrowser()) {
    window.localStorage.setItem(MOOT_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function loadLocalStats(): LocalStats {
  if (!isBrowser()) return { analysesCount: 0, drillsPassedCount: 0 };
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    return raw ? (JSON.parse(raw) as LocalStats) : { analysesCount: 0, drillsPassedCount: 0 };
  } catch {
    return { analysesCount: 0, drillsPassedCount: 0 };
  }
}

export function saveLocalStats(stats: LocalStats): void {
  if (isBrowser()) {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  }
}

export function clearAllLocalData(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(HISTORY_KEY);
  window.localStorage.removeItem(MOOT_KEY);
  window.localStorage.removeItem(STATS_KEY);
}
