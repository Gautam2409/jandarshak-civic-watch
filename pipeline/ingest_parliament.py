#!/usr/bin/env python3
"""
JanDarshak Parliamentary Watch Ingestion Script
-----------------------------------------------
Filters Lok Sabha / Rajya Sabha Q&A records (from OpenSansad CSV/JSONL exports
or Digital Sansad dumps) for configured districts and computes a transparent
local relevance score (0-100) so incidental mentions of "Jaipur" in 30-city
national tables do not flood the citizen feed.

Usage:
  python3 pipeline/ingest_parliament.py --input path/to/opensansad.jsonl --out pipeline/out/parliament_candidates.json
  python3 pipeline/ingest_parliament.py --demo
"""

from __future__ import annotations

import argparse
import csv
import json
from datetime import date
from pathlib import Path
from typing import Any

CONFIG_PATH = Path(__file__).parent / "config" / "districts.json"


def load_config() -> dict[str, Any]:
    return json.loads(CONFIG_PATH.read_text(encoding="utf-8"))


def score_record(record: dict[str, Any], config: dict[str, Any]) -> dict[str, Any] | None:
    """Score a parliamentary question/debate for local relevance across configured districts."""
    title = str(record.get("subject") or record.get("title") or "").lower()
    body = str(record.get("question_text") or record.get("answer_text") or "").lower()
    member = str(record.get("member") or record.get("mp_name") or "").lower()
    full_text = f"{title} {body}"

    matched_districts: list[str] = []
    reasons: list[str] = []
    score = 0

    for district_id, dcfg in config["districts"].items():
        d_score = 0
        # 1. Asked by a local Lok Sabha MP
        for ls in dcfg["lok_sabha_seats"]:
            if ls["mp"].lower() in member and member:
                d_score += 45
                reasons.append(f"Raised by {ls['mp']} ({ls['name']} LS)")
                break

        # 2. High-signal hyper-local place/project keyword in title or body
        high_hits_title = [kw for kw in dcfg["high_signal_keywords"] if kw in title]
        high_hits_body = [kw for kw in dcfg["high_signal_keywords"] if kw in body]
        if high_hits_title:
            d_score += 55
            reasons.append(f"Direct local subject match: {', '.join(high_hits_title[:3])}")
        elif high_hits_body:
            d_score += 38
            reasons.append(f"Local keyword in text: {', '.join(high_hits_body[:3])}")

        # 3. Broad keyword (e.g., 'jaipur' alone) — penalize if buried in huge state-wise annexure
        broad_hits_title = [kw for kw in dcfg["broad_keywords"] if kw in title]
        broad_hits_body = [kw for kw in dcfg["broad_keywords"] if kw in body]
        if broad_hits_title and not high_hits_title:
            d_score += 35
            reasons.append(f"District keyword in title: {', '.join(broad_hits_title[:2])}")
        elif broad_hits_body and not high_hits_body:
            # Guardrail against 30-city national tables
            is_pan_india_table = ("state-wise" in full_text or "all states" in full_text) and len(body) > 2000
            d_score += 12 if is_pan_india_table else 22

        if d_score >= 35:
            matched_districts.append(district_id)
            score = max(score, min(99, d_score))

    if not matched_districts:
        return None

    return {
        "id": f"ingested-{record.get('question_no', 'item')}-{record.get('date', date.today().isoformat())}",
        "house": record.get("house", "Lok Sabha"),
        "date": record.get("date", date.today().isoformat()),
        "member": record.get("member", ""),
        "ministry": record.get("ministry", ""),
        "title_raw": record.get("subject") or record.get("title") or "",
        "districts": matched_districts,
        "relevance_score": score,
        "relevance_reasons": list(dict.fromkeys(reasons)),
        "source_url": record.get("pdf_url") or "https://sansad.in/ls/questions/questions-and-answers",
        "retrieved_at": date.today().isoformat(),
        "needs_bilingual_summary": True,
    }


def read_records(path: Path) -> list[dict[str, Any]]:
    if path.suffix.lower() == ".jsonl":
        return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    if path.suffix.lower() == ".json":
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else data.get("items", [])
    if path.suffix.lower() == ".csv":
        with path.open("r", encoding="utf-8", newline="") as f:
            return list(csv.DictReader(f))
    raise ValueError(f"Unsupported input format: {path.suffix}")


def run_demo(config: dict[str, Any]) -> list[dict[str, Any]]:
    sample_inputs = [
        {
            "question_no": "UQ-2411",
            "house": "Lok Sabha",
            "date": "2026-08-07",
            "member": "Manju Sharma",
            "ministry": "Housing & Urban Affairs",
            "subject": "Underground electric cabling in Jaipur Parkota Walled City under Smart City",
            "question_text": "Details of funds released for underground wires in Parkota, Jaipur.",
        },
        {
            "question_no": "UQ-2412",
            "house": "Lok Sabha",
            "date": "2026-08-08",
            "member": "Some National MP",
            "ministry": "Civil Aviation",
            "subject": "State-wise list of airports across all states in India",
            "question_text": ("State-wise airport list including Mumbai, Delhi, Jaipur, Kochi... " * 60),
        },
        {
            "question_no": "UQ-2413",
            "house": "Lok Sabha",
            "date": "2026-08-09",
            "member": "Deepender Singh Hooda",
            "ministry": "Road Transport & Highways",
            "subject": "Progress on NH-352W Gurugram-Pataudi-Rewari highway and Pahari ROB",
            "question_text": "Expected completion date for NH-352W and AIIMS Rewari connectivity.",
        },
    ]
    results = []
    for rec in sample_inputs:
        scored = score_record(rec, config)
        if scored:
            results.append(scored)
    results.sort(key=lambda x: x["relevance_score"], reverse=True)
    return results


def main() -> None:
    parser = argparse.ArgumentParser(description="Filter & score Parliamentary records for JanDarshak.")
    parser.add_argument("--input", type=Path, help="Path to OpenSansad JSONL/JSON/CSV file")
    parser.add_argument("--out", type=Path, default=Path("pipeline/out/parliament_candidates.json"))
    parser.add_argument("--demo", action="store_true", help="Run built-in relevance scoring demo")
    args = parser.parse_args()

    config = load_config()
    if args.demo:
        results = run_demo(config)
        print(json.dumps(results, indent=2, ensure_ascii=False))
        return

    if not args.input or not args.input.exists():
        raise SystemExit("Provide --input <file> or use --demo to test relevance scoring.")

    records = read_records(args.input)
    results = [s for rec in records if (s := score_record(rec, config)) is not None]
    results.sort(key=lambda x: x["relevance_score"], reverse=True)

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {len(results)} locally relevant records (out of {len(records)}) -> {args.out}")


if __name__ == "__main__":
    main()
