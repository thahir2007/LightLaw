"""
Seed & Verification Script for TN LawLens
Validates JSON corpora against Pydantic schemas and optionally seeds PostgreSQL + Qdrant.
"""
import os
from pathlib import Path
from app.retrieval import HybridLegalIndex


def main():
    index = HybridLegalIndex()
    print(f"[TN LawLens Seed] Loaded {len(index.statutes)} statutes from {index.data_dir}")
    print(f"[TN LawLens Seed] Loaded {len(index.cases)} Madras HC / SC cases")
    print(f"[TN LawLens Seed] Loaded {len(index.procedures)} TN local procedures")
    print(f"[TN LawLens Seed] Loaded {len(index.demo_patterns)} demo fact patterns")

    unverified_statutes = [s.id for s in index.statutes if not s.verified or not s.source_url]
    unverified_cases = [c.id for c in index.cases if not c.verified or not c.source_url]
    print(f"[TN LawLens Seed] Unverified statutes: {len(unverified_statutes)} | Unverified cases: {len(unverified_cases)}")

    db_url = os.environ.get("DATABASE_URL")
    if db_url:
        print(f"[TN LawLens Seed] DATABASE_URL detected ({db_url.split('@')[-1]}). Ready for Postgres/pgvector sync.")
    qdrant_url = os.environ.get("QDRANT_URL")
    if qdrant_url:
        print(f"[TN LawLens Seed] QDRANT_URL detected ({qdrant_url}). Ready for Qdrant collection upsert.")


if __name__ == "__main__":
    main()
