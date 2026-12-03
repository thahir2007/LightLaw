import json
import math
import os
import re
import time
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np

from .models import (
    AuditLogEntry,
    CandidateIssue,
    CandidateProvision,
    CaseEvidenceAnnotation,
    CaseRecord,
    StatuteRecord,
    VerificationFailedArtifact,
)

# Bilingual Tamil -> English legal concept bridge for >=90% Tamil-English parity
TAMIL_LEGAL_BRIDGE: Dict[str, List[str]] = {
    "வாடகை": ["rent", "tenancy", "landlord", "tenant", "eviction", "tnrrlt", "agreement"],
    "வீட்டு உரிமையாளர்": ["landlord", "tenancy", "eviction", "tnrrlt"],
    "குடியிருப்போர்": ["tenant", "tenancy", "tnrrlt"],
    "காலி": ["eviction", "vacate", "tnrrlt"],
    "ஒப்பந்தம்": ["agreement", "contract", "written", "registered"],
    "மின்சாரம்": ["electricity", "utility", "disconnection"],
    "கந்துவட்டி": ["exorbitant", "interest", "kandhuvatti", "loan", "moneylender"],
    "மீட்டர் வட்டி": ["exorbitant", "interest", "kandhuvatti"],
    "அதிக வட்டி": ["exorbitant", "interest", "kandhuvatti"],
    "நகை": ["jewel", "gold", "pledge", "redeem"],
    "அடகு": ["pledge", "pawn", "jewel"],
    "கடன்": ["loan", "debtor", "interest"],
    "மிரட்டு": ["threat", "molest", "harass", "criminal"],
    "சர்வே": ["survey", "boundary", "fmb", "patta", "taluk"],
    "நில அளவை": ["survey", "boundary", "taluk"],
    "பட்டா": ["patta", "survey", "property", "boundary"],
    "எல்லை": ["boundary", "encroachment", "survey"],
    "ஆக்கிரமிப்பு": ["encroachment", "obstruction", "panchayat", "injunction"],
    "நடைபாதை": ["pathway", "easement", "way", "obstruction"],
    "வழிப்பாதை": ["pathway", "easement", "way"],
    "பெண்": ["woman", "harassment", "modesty", "posh"],
    "துன்புறுத்தல்": ["harassment", "eve-teasing", "cruelty", "stalking"],
    "பேருந்து": ["bus", "public", "place"],
    "புகார்": ["complaint", "fir", "police", "report"],
    "காவல்": ["police", "fir", "arrest", "bnss"],
    "கைது": ["arrest", "bail", "bnss"],
    "முன்ஜாமீன்": ["anticipatory", "bail", "bnss"],
    "வாட்ஸ்அப்": ["whatsapp", "electronic", "digital", "hash", "bsa"],
    "மின்னணு": ["electronic", "digital", "certificate", "bsa"],
    "மோசடி": ["cheating", "fraud", "dishonest", "bns"],
    "ஏமாற்று": ["cheating", "deceive", "fraud"],
    "பத்திரப்பதிவு": ["registered", "sale", "deed", "property", "gpa"],
    "சொத்து": ["property", "immovable", "sale", "injunction"],
    "தொழிலாளர்": ["workman", "labour", "retrenchment", "employment"],
    "பணிநீக்கம்": ["retrenchment", "termination", "notice", "compensation"],
    "விவாகரத்து": ["divorce", "marriage", "cruelty", "desertion"],
    "நுகர்வோர்": ["consumer", "deficiency", "service", "goods"],
    "நிலத்தடி நீர்": ["groundwater", "borewell", "water", "repealed"],
    "தண்ணீர்": ["water", "groundwater", "pollution"],
    "ஊராட்சி": ["panchayat", "village", "road", "encroachment"],
    "அங்கீகாரம்": ["planning", "permission", "unauthorized", "building", "cmda"],
    "ஊழல்": ["corruption", "lokayukta", "public", "servant"],
    "உணவகம்": ["catering", "restaurant", "hotel", "working", "hours"],
}

TAXONOMY_RULES: Dict[str, List[str]] = {
    "tenancy": ["rent", "landlord", "tenant", "eviction", "rltop", "tenancy", "lease", "vacate", "tnrrlt"],
    "kandhuvatti": ["kandhuvatti", "exorbitant", "interest", "usury", "jewel", "pledge", "moneylender", "meter vatti"],
    "women_safety": ["woman", "harassment", "eve-teasing", "stalked", "modesty", "bus stop", "posh", "internal committee", "inappropriate"],
    "property": ["plot", "land", "sale deed", "gpa", "power of attorney", "agreement to sell", "title", "immovable", "encroachment", "compound wall"],
    "boundary": ["survey", "surveyor", "patta", "fmb", "boundary", "demarcation", "taluk"],
    "easement": ["pathway", "easement", "right of way", "light", "air", "20 years", "22 years"],
    "criminal_procedure": ["fir", "police", "station", "jurisdiction", "zero fir", "arrest", "notice of appearance", "anticipatory bail", "remand"],
    "evidence": ["whatsapp", "screenshot", "cctv", "electronic", "voice note", "digital", "hash", "certificate", "65b", "63"],
    "criminal": ["cheating", "fraud", "concealed", "double sale", "hurt", "assault", "threatened", "ipc", "420"],
    "labour": ["employee", "workman", "terminated", "retrenchment", "notice", "240 days", "catering", "restaurant", "salary", "ic"],
    "local_governance": ["panchayat", "public road", "planning permission", "unauthorized", "cmda", "dtcp", "lock and seal"],
    "environment": ["groundwater", "borewell", "tanker", "effluent", "pollution", "water"],
    "constitutional": ["writ", "high court", "mandamus", "article 21", "article 226", "fundamental right"],
    "consumer": ["consumer", "defective", "deficiency", "service", "refund", "warranty"],
    "family": ["divorce", "marriage", "cruelty", "desertion", "spouse", "maintenance"],
    "anti_corruption": ["bribe", "corruption", "lokayukta", "public servant", "official"],
}

ALLOWED_OFFICIAL_DOMAINS = (
    "indiacode.nic.in",
    "ncrb.mha.gov.in",
    "prsindia.org",
    "indiankanoon.org",
    "casemine.com",
    "onecourt.in",
    "mhc.tn.gov.in",
)


def resolve_data_dir() -> Path:
    env_dir = os.environ.get("DATA_DIR")
    if env_dir and Path(env_dir).exists():
        return Path(env_dir)
    # Default relative to backend/app/retrieval.py -> ../../data
    candidate = Path(__file__).resolve().parents[2] / "data"
    if candidate.exists():
        return candidate
    return Path("data")


def detect_language(text: str) -> str:
    has_tamil = bool(re.search(r"[\u0B80-\u0BFF]", text))
    has_latin = bool(re.search(r"[A-Za-z]", text))
    if has_tamil and has_latin:
        return "Bilingual (Tamil + English)"
    if has_tamil:
        return "Tamil (தமிழ்)"
    return "English"


def normalize_and_expand_query(text: str) -> Tuple[str, List[str]]:
    expanded_terms: List[str] = []
    lowered = text.lower()
    for ta_key, en_terms in TAMIL_LEGAL_BRIDGE.items():
        if ta_key in text:
            expanded_terms.extend(en_terms)
    # Also handle legacy IPC/CrPC/IEA mentions to map to BNS/BNSS/BSA
    if "420" in lowered or "ipc" in lowered:
        expanded_terms.extend(["cheating", "bns", "318"])
    if "154" in lowered or "crpc" in lowered:
        expanded_terms.extend(["fir", "bnss", "173"])
    if "65b" in lowered or "evidence act" in lowered:
        expanded_terms.extend(["electronic", "bsa", "63", "hash"])
    expanded_text = f"{text} {' '.join(expanded_terms)}".strip()
    return expanded_text, list(dict.fromkeys(expanded_terms))


def tokenize(text: str) -> List[str]:
    # Keeps alphanumeric words + Tamil Unicode sequences
    return re.findall(r"[a-z0-9]+|[\u0B80-\u0BFF]+", text.lower())


class HybridLegalIndex:
    def __init__(self, data_dir: Optional[Path] = None):
        self.data_dir = data_dir or resolve_data_dir()
        self.statutes: List[StatuteRecord] = []
        self.cases: List[CaseRecord] = []
        self.study_annotations: Dict[str, Dict[str, Any]] = {}
        self.procedures: List[Dict[str, Any]] = []
        self.glossary: List[Dict[str, Any]] = []
        self.feed: Dict[str, Any] = {}
        self.demo_patterns: List[Dict[str, Any]] = []
        self.audit_logs: List[AuditLogEntry] = []

        self._bm25_corpus_tokens: List[List[str]] = []
        self._bm25_doc_freqs: Counter = Counter()
        self._bm25_avgdl: float = 1.0
        self._tfidf_matrix: Optional[np.ndarray] = None
        self._vocab: Dict[str, int] = {}
        self._idf: Optional[np.ndarray] = None

        self._load_all()
        self._build_index()

    def _load_json(self, filename: str, default: Any) -> Any:
        path = self.data_dir / filename
        if not path.exists():
            return default
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)

    def _load_all(self) -> None:
        raw_statutes = self._load_json("statutes.json", [])
        self.statutes = [StatuteRecord(**item) for item in raw_statutes]

        raw_cases = self._load_json("cases.json", [])
        self.cases = [CaseRecord(**item) for item in raw_cases]

        raw_study = self._load_json("study_annotations.json", [])
        self.study_annotations = {item["provision_id"]: item for item in raw_study}

        self.procedures = self._load_json("tn_procedures.json", [])
        self.glossary = self._load_json("tamil_glossary.json", [])
        self.feed = self._load_json("current_law_feed.json", {"weekly_digest": {}, "items": []})
        self.demo_patterns = self._load_json("demo_fact_patterns.json", [])

    def _statute_doc_text(self, s: StatuteRecord) -> str:
        return " ".join(
            [
                s.act_name,
                s.section_number,
                s.marginal_note,
                s.plain_en,
                s.plain_ta,
                s.full_text,
                " ".join(s.taxonomy),
                " ".join(s.keywords_ta),
            ]
        )

    def _build_index(self) -> None:
        docs = [self._statute_doc_text(s) for s in self.statutes]
        self._bm25_corpus_tokens = [tokenize(d) for d in docs]
        N = max(len(self._bm25_corpus_tokens), 1)
        self._bm25_avgdl = sum(len(t) for t in self._bm25_corpus_tokens) / N

        df: Counter = Counter()
        vocab: Dict[str, int] = {}
        for tokens in self._bm25_corpus_tokens:
            unique_tokens = set(tokens)
            for tok in unique_tokens:
                df[tok] += 1
                if tok not in vocab:
                    vocab[tok] = len(vocab)
        self._bm25_doc_freqs = df
        self._vocab = vocab

        V = max(len(vocab), 1)
        idf = np.zeros(V, dtype=np.float32)
        for tok, idx in vocab.items():
            idf[idx] = math.log((N + 1.0) / (df[tok] + 1.0)) + 1.0
        self._idf = idf

        mat = np.zeros((N, V), dtype=np.float32)
        for i, tokens in enumerate(self._bm25_corpus_tokens):
            counts = Counter(tokens)
            for tok, cnt in counts.items():
                if tok in vocab:
                    mat[i, vocab[tok]] = (1.0 + math.log(cnt)) * idf[vocab[tok]]
            norm = np.linalg.norm(mat[i])
            if norm > 0:
                mat[i] /= norm
        self._tfidf_matrix = mat

    def log_audit(
        self,
        session_id: str,
        step: str,
        tool: str,
        query: str,
        retrieved_ids: List[str],
        verified_count: int,
        failed_count: int,
        latency_ms: float,
    ) -> AuditLogEntry:
        entry = AuditLogEntry(
            timestamp=datetime.now(timezone.utc).isoformat(),
            session_id=session_id,
            step=step,
            tool=tool,
            query=query[:200],
            retrieved_ids=retrieved_ids,
            verified_count=verified_count,
            failed_count=failed_count,
            latency_ms=round(latency_ms, 2),
        )
        self.audit_logs.append(entry)
        return entry

    def classify_issues(self, text: str) -> List[Tuple[str, float]]:
        expanded_text, _ = normalize_and_expand_query(text)
        lowered = expanded_text.lower()
        scores: List[Tuple[str, float]] = []
        for tax, keywords in TAXONOMY_RULES.items():
            hits = sum(1 for kw in keywords if kw in lowered)
            if hits > 0:
                conf = min(0.97, 0.52 + 0.11 * hits)
                scores.append((tax, round(conf, 3)))
        scores.sort(key=lambda x: x[1], reverse=True)
        if not scores:
            scores.append(("general_civil", 0.55))
        return scores[:5]

    def _bm25_scores(self, query_tokens: List[str], k1: float = 1.5, b: float = 0.75) -> np.ndarray:
        N = len(self._bm25_corpus_tokens)
        scores = np.zeros(N, dtype=np.float32)
        q_counts = Counter(query_tokens)
        for i, doc_tokens in enumerate(self._bm25_corpus_tokens):
            dl = max(len(doc_tokens), 1)
            d_counts = Counter(doc_tokens)
            s = 0.0
            for qtok in q_counts:
                if qtok not in d_counts:
                    continue
                tf = d_counts[qtok]
                df = self._bm25_doc_freqs.get(qtok, 0)
                idf = math.log((N - df + 0.5) / (df + 0.5) + 1.0)
                denom = tf + k1 * (1.0 - b + b * (dl / max(self._bm25_avgdl, 1.0)))
                s += idf * ((tf * (k1 + 1.0)) / max(denom, 1e-6))
            scores[i] = s
        if scores.max() > 0:
            scores = scores / scores.max()
        return scores

    def _dense_scores(self, query_tokens: List[str]) -> np.ndarray:
        if self._tfidf_matrix is None or self._idf is None:
            return np.zeros(len(self.statutes), dtype=np.float32)
        q_vec = np.zeros(len(self._vocab), dtype=np.float32)
        q_counts = Counter(query_tokens)
        for tok, cnt in q_counts.items():
            if tok in self._vocab:
                idx = self._vocab[tok]
                q_vec[idx] = (1.0 + math.log(cnt)) * self._idf[idx]
        q_norm = np.linalg.norm(q_vec)
        if q_norm == 0:
            return np.zeros(len(self.statutes), dtype=np.float32)
        q_vec /= q_norm
        sims = self._tfidf_matrix @ q_vec
        if sims.max() > 0:
            sims = sims / sims.max()
        return sims

    def retrieve_statute(
        self,
        fact_pattern: str,
        jurisdiction_filter: Optional[str] = "All",
        top_k: int = 6,
    ) -> Tuple[List[Tuple[StatuteRecord, float, str]], List[Tuple[str, float]]]:
        expanded_query, _ = normalize_and_expand_query(fact_pattern)
        q_tokens = tokenize(expanded_query)
        classified_taxonomies = self.classify_issues(fact_pattern)
        top_tax_map = {t: c for t, c in classified_taxonomies}

        bm25 = self._bm25_scores(q_tokens)
        dense = self._dense_scores(q_tokens)

        ranked: List[Tuple[StatuteRecord, float, str]] = []
        for idx, stat in enumerate(self.statutes):
            if jurisdiction_filter and jurisdiction_filter != "All":
                if stat.jurisdiction != jurisdiction_filter:
                    continue

            hybrid = 0.55 * float(bm25[idx]) + 0.45 * float(dense[idx])
            tax_boost = 0.0
            matched_taxes = [t for t in stat.taxonomy if t in top_tax_map]
            if matched_taxes:
                tax_boost = 0.25 * max(top_tax_map[t] for t in matched_taxes)

            # Case-evidence rerank boost
            linked_cases = [c for c in self.cases if stat.id in c.statute_links and c.verified and not c.overruled]
            case_boost = 0.08 * min(len(linked_cases), 2)

            total_score = min(0.99, round(hybrid * 0.68 + tax_boost + case_boost, 3))
            if total_score < 0.22:
                continue

            # Determine specific fact trigger
            doc_toks = set(tokenize(self._statute_doc_text(stat)))
            overlap = [t for t in q_tokens if t in doc_toks and len(t) > 2][:5]
            trigger = (
                f"Matched concepts: {', '.join(dict.fromkeys(overlap))}"
                if overlap
                else f"Taxonomy match: {', '.join(matched_taxes or stat.taxonomy[:2])}"
            )
            ranked.append((stat, total_score, trigger))

        ranked.sort(key=lambda x: x[1], reverse=True)
        return ranked[:top_k], classified_taxonomies

    def retrieve_case(self, provision_id: str, fact_pattern: str, limit: int = 3) -> List[CaseEvidenceAnnotation]:
        q_tokens = set(tokenize(normalize_and_expand_query(fact_pattern)[0]))
        candidates = [c for c in self.cases if provision_id in c.statute_links and not c.overruled]
        annotations: List[CaseEvidenceAnnotation] = []
        for c in candidates[:limit]:
            case_toks = set(tokenize(c.fact_pattern_summary + " " + c.holding))
            shared = len(q_tokens & case_toks)
            alignment = (
                f"Fact alignment ({shared} shared legal elements): {c.fact_pattern_summary}"
                if shared > 0
                else f"Statutory precedent: {c.fact_pattern_summary}"
            )
            annotations.append(
                CaseEvidenceAnnotation(
                    case_id=c.id,
                    case_name=c.case_name,
                    court=c.court,
                    year=c.year,
                    citation=c.citation,
                    source_url=c.source_url,
                    holding=c.holding,
                    ratio_snippet=c.ratio_snippet,
                    fact_alignment=alignment,
                    verified=c.verified,
                )
            )
        return annotations

    def verify_citation(self, stat: StatuteRecord) -> Tuple[bool, Optional[VerificationFailedArtifact], Optional[str]]:
        url_ok = any(dom in (stat.source_url or "") for dom in ALLOWED_OFFICIAL_DOMAINS)
        if not stat.verified or not stat.source_url or not url_ok:
            artifact = VerificationFailedArtifact(
                provision_id=stat.id,
                act_name=stat.act_name,
                section_number=stat.section_number,
                reason="Missing verified official India Code / TN Gazette source_url or failed verification flag.",
            )
            return False, artifact, None

        temporal_warning = None
        if not stat.in_force:
            temporal_warning = (
                f"TEMPORAL VALIDITY ALERT: {stat.act_name} is NOT in force ({stat.amendment_history}). "
                "Do not rely on this repealed statute as active law."
            )
        return True, None, temporal_warning

    def verify_citation_text(self, citation_query: str) -> Dict[str, Any]:
        q = citation_query.lower().strip()
        for s in self.statutes:
            if s.id == q or (s.section_number.lower() in q and s.act_name.split(",")[0].lower()[:12] in q):
                return {
                    "query": citation_query,
                    "verified": s.verified,
                    "in_force": s.in_force,
                    "matched_act": f"{s.act_name} — {s.section_number}",
                    "source_url": s.source_url,
                }
        for c in self.cases:
            if c.case_name.lower() in q or c.citation.lower() in q or any(tok in q for tok in tokenize(c.case_name)[:2] if len(tok) > 3):
                return {
                    "query": citation_query,
                    "verified": c.verified,
                    "in_force": not c.overruled,
                    "matched_case": f"{c.case_name} ({c.citation})",
                    "source_url": c.source_url,
                }
        return {
            "query": citation_query,
            "verified": False,
            "in_force": False,
            "reason": "Citation not found in verified India Code / Madras HC / SC index.",
        }

    def sync_new_laws(self, remote_payload: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Checks for newly notified Central/TN statutes & Madras HC/SC cases from
        data/law_updates.json (or a configured official LAW_UPDATE_FEED_URL),
        enforces the zero-hallucination verify_citation gate on every incoming item,
        merges verified updates, and hot-rebuilds the BM25 + dense index.
        """
        t0 = time.perf_counter()
        payload = remote_payload
        if payload is None:
            feed_url = os.environ.get("LAW_UPDATE_FEED_URL", "").strip()
            if feed_url:
                try:
                    import httpx
                    resp = httpx.get(feed_url, timeout=8.0)
                    if resp.status_code == 200:
                        payload = resp.json()
                except Exception:
                    payload = None
            if payload is None:
                payload = self._load_json("law_updates.json", {"new_statutes": [], "new_cases": []})

        existing_stat_ids = {s.id for s in self.statutes}
        existing_case_ids = {c.id for c in self.cases}
        added_statutes: List[str] = []
        rejected_statutes: List[str] = []
        added_cases: List[str] = []

        for raw_s in payload.get("new_statutes", []):
            stat = StatuteRecord(**raw_s)
            ok, _, _ = self.verify_citation(stat)
            if not ok:
                rejected_statutes.append(stat.id)
                continue
            if stat.id not in existing_stat_ids:
                self.statutes.append(stat)
                existing_stat_ids.add(stat.id)
                added_statutes.append(stat.id)

        for raw_c in payload.get("new_cases", []):
            case = CaseRecord(**raw_c)
            url_ok = any(dom in (case.source_url or "") for dom in ALLOWED_OFFICIAL_DOMAINS)
            if case.verified and url_ok and case.id not in existing_case_ids:
                self.cases.append(case)
                existing_case_ids.add(case.id)
                added_cases.append(case.id)

        if added_statutes:
            self._build_index()

        elapsed = (time.perf_counter() - t0) * 1000.0
        self.log_audit(
            session_id="law_sync",
            step="hot_sync_new_laws",
            tool="sync_new_laws",
            query=f"feed_version={payload.get('feed_version', 'local')}",
            retrieved_ids=added_statutes + added_cases,
            verified_count=len(added_statutes) + len(added_cases),
            failed_count=len(rejected_statutes),
            latency_ms=elapsed,
        )
        return {
            "status": "synced",
            "feed_version": payload.get("feed_version", "local"),
            "added_statutes": added_statutes,
            "rejected_unverified": rejected_statutes,
            "added_cases": added_cases,
            "total_statutes": len(self.statutes),
            "total_cases": len(self.cases),
            "synced_at": datetime.now(timezone.utc).isoformat(),
        }
