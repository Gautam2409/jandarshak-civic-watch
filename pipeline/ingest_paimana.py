#!/usr/bin/env python3
"""
JanDarshak MoSPI PAIMANA / OCMS Project Ingestor
------------------------------------------------
Parses MoSPI PAIMANA / OCMS CSV exports (central infrastructure projects ≥₹150 crore),
filters for Rewari & Jaipur using pipeline/config/districts.json, computes cost overrun %
and schedule slippage, and outputs normalized JSON.

Usage:
  python3 pipeline/ingest_paimana.py --input path/to/paimana_export.csv --out pipeline/out/paimana_projects.json
  python3 pipeline/ingest_paimana.py --demo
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


def parse_float(val: Any) -> float:
    try:
        return float(str(val).replace(",", "").strip())
    except (ValueError, TypeError):
        return 0.0


def normalize_paimana_row(row: dict[str, Any], config: dict[str, Any]) -> dict[str, Any] | None:
    name = str(row.get("project_name") or row.get("Project Name") or "").strip()
    location = str(row.get("location") or row.get("State/District") or "").strip()
    haystack = f"{name} {location}".lower()

    matched_district: str | None = None
    for district_id, dcfg in config["districts"].items():
        keywords = dcfg["high_signal_keywords"] + [district_id]
        if any(kw in haystack for kw in keywords):
            matched_district = district_id
            break

    if not matched_district:
        return None

    orig_cost = parse_float(row.get("original_cost_cr") or row.get("Original Cost (Rs. Crore)"))
    rev_cost = parse_float(row.get("anticipated_cost_cr") or row.get("Anticipated Cost (Rs. Crore)")) or orig_cost
    progress = parse_float(row.get("physical_progress_pct") or row.get("Physical Progress (%)"))
    overrun_pct = round(((rev_cost - orig_cost) / orig_cost) * 100, 1) if orig_cost > 0 and rev_cost > orig_cost else 0.0

    orig_doc = str(row.get("original_doc") or row.get("Original DOC") or "").strip()
    ant_doc = str(row.get("anticipated_doc") or row.get("Anticipated DOC") or orig_doc).strip()
    status = "completed" if progress >= 100 else ("delayed" if ant_doc != orig_doc and orig_doc else "under_construction")

    return {
        "name": name,
        "district_id": matched_district,
        "agency": str(row.get("agency") or row.get("Implementing Agency") or "Central Agency").strip(),
        "sanctioned_cost_cr": orig_cost,
        "revised_cost_cr": rev_cost,
        "cost_overrun_pct": overrun_pct,
        "progress_percent": min(100, max(0, int(round(progress)))),
        "original_completion": orig_doc,
        "expected_completion": ant_doc,
        "status": status,
        "paimana_tracked": orig_cost >= 150 or rev_cost >= 150,
        "source_url": "https://www.cspm.gov.in/",
        "last_verified": date.today().isoformat(),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Normalize MoSPI PAIMANA CSV exports for JanDarshak.")
    parser.add_argument("--input", type=Path, help="Path to PAIMANA/OCMS CSV export")
    parser.add_argument("--out", type=Path, default=Path("pipeline/out/paimana_projects.json"))
    parser.add_argument("--demo", action="store_true", help="Run built-in PAIMANA parsing demo")
    args = parser.parse_args()

    config = load_config()
    if args.demo:
        demo_rows = [
            {
                "Project Name": "4-Laning of Gurugram-Pataudi-Rewari section of NH-352W",
                "State/District": "Haryana / Rewari",
                "Implementing Agency": "NHAI",
                "Original Cost (Rs. Crore)": "1524",
                "Anticipated Cost (Rs. Crore)": "1900",
                "Physical Progress (%)": "95",
                "Original DOC": "Dec 2024",
                "Anticipated DOC": "Mar 2027",
            },
            {
                "Project Name": "Jaipur Metro Phase-2 (Prahladpura to Todi Mod)",
                "State/District": "Rajasthan / Jaipur",
                "Implementing Agency": "RMRCL",
                "Original Cost (Rs. Crore)": "13037.66",
                "Anticipated Cost (Rs. Crore)": "13037.66",
                "Physical Progress (%)": "12",
                "Original DOC": "Sep 2031",
                "Anticipated DOC": "Sep 2031",
            },
        ]
        normalized = [n for r in demo_rows if (n := normalize_paimana_row(r, config)) is not None]
        print(json.dumps(normalized, indent=2, ensure_ascii=False))
        return

    if not args.input or not args.input.exists():
        raise SystemExit("Provide --input <paimana.csv> or use --demo.")

    with args.input.open("r", encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    normalized = [n for r in rows if (n := normalize_paimana_row(r, config)) is not None]
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(normalized, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Normalized {len(normalized)} PAIMANA projects -> {args.out}")


if __name__ == "__main__":
    main()
