#!/usr/bin/env python3
"""
JanDarshak Auto-Refresh Runner
------------------------------
Executed automatically by GitHub Actions (weekly every Monday 6:00 AM IST) or locally.
1. Audits all civic datasets via validate_data.py (bilingual parity, cross-links, freshness).
2. Updates app/public/refresh-status.json with the latest refresh timestamp, record totals,
   and next scheduled auto-refresh date so the live web app displays real freshness status.
"""

from __future__ import annotations

import json
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "app" / "src" / "data"
STATUS_OUT = ROOT / "app" / "public" / "refresh-status.json"


def count_records(filename: str) -> int:
    text = (DATA_DIR / filename).read_text(encoding="utf-8")
    return len(re.findall(r"\bid:\s*'([^']+)'", text))


def main() -> None:
    # 1. Run strict trust, cross-link & bilingual audit first
    audit = subprocess.run(
        [sys.executable, str(ROOT / "pipeline" / "validate_data.py")],
        capture_output=True,
        text=True,
    )
    print(audit.stdout)
    if audit.returncode != 0:
        print(audit.stderr, file=sys.stderr)
        sys.exit(audit.returncode)

    # 2. Compute IST timestamps and write live refresh-status.json
    ist = timezone(timedelta(hours=5, minutes=30))
    now_ist = datetime.now(ist)
    next_refresh = now_ist + timedelta(days=7)

    payload = {
        "lastRefreshedIso": now_ist.isoformat(timespec="seconds"),
        "lastRefreshedDate": now_ist.strftime("%Y-%m-%d"),
        "nextScheduledDate": next_refresh.strftime("%Y-%m-%d"),
        "schedule": "Weekly (Mondays 06:00 IST)",
        "counts": {
            "parliament": count_records("parliament.ts"),
            "assembly": count_records("assembly.ts"),
            "projects": count_records("projects.ts"),
            "localWorks": count_records("localWorks.ts"),
            "schemes": count_records("schemes.ts"),
            "tenders": count_records("tenders.ts"),
        },
        "auditStatus": "passed",
    }

    STATUS_OUT.parent.mkdir(parents=True, exist_ok=True)
    STATUS_OUT.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Updated live refresh manifest -> {STATUS_OUT}")


if __name__ == "__main__":
    main()
