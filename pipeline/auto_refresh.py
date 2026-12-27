#!/usr/bin/env python3
"""
JanDarshak Auto-Refresh Runner (All-India Edition)
--------------------------------------------------
Executed automatically by GitHub Actions (weekly every Monday 6:00 AM IST) or locally.
1. Audits all 36 State/UT packs, 543 Lok Sabha seats, 4,123 MLAs, and cross-links via validate_data.py.
2. Updates app/public/refresh-status.json with live IST refresh timestamps and nationwide record totals.
"""

from __future__ import annotations

import json
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DATA_DIR = ROOT / "app" / "public" / "data"
STATES_DIR = PUBLIC_DATA_DIR / "states"
STATUS_OUT = ROOT / "app" / "public" / "refresh-status.json"


def main() -> None:
    audit = subprocess.run(
        [sys.executable, str(ROOT / "pipeline" / "validate_data.py")],
        capture_output=True,
        text=True,
    )
    print(audit.stdout)
    if audit.returncode != 0:
        print(audit.stderr, file=sys.stderr)
        sys.exit(audit.returncode)

    india_index = json.loads((PUBLIC_DATA_DIR / "india-index.json").read_text(encoding="utf-8"))
    central_pack = json.loads((PUBLIC_DATA_DIR / "central-pack.json").read_text(encoding="utf-8"))

    parl = asm = proj = lw = sch = tnd = 0
    for st in india_index["states"]:
        sp = json.loads((STATES_DIR / f"{st['id']}.json").read_text(encoding="utf-8"))
        parl += len(sp["parliamentItems"])
        asm += len(sp["assemblyItems"])
        proj += len(sp["projects"])
        lw += len(sp["localWorks"])
        sch += len(sp["stateSchemes"])
        tnd += len(sp["tenders"])

    ist = timezone(timedelta(hours=5, minutes=30))
    now_ist = datetime.now(ist)
    next_refresh = now_ist + timedelta(days=7)

    payload = {
        "lastRefreshedIso": now_ist.isoformat(timespec="seconds"),
        "lastRefreshedDate": now_ist.strftime("%Y-%m-%d"),
        "nextScheduledDate": next_refresh.strftime("%Y-%m-%d"),
        "schedule": "Weekly (Mondays 06:00 IST)",
        "coverage": "All-India (36 States & UTs · 543 Lok Sabha Constituencies · 4,123 Assembly Seats)",
        "counts": {
            "states": india_index["totalStates"],
            "lokSabhaSeats": india_index["totalLokSabhaSeats"],
            "assemblySeats": india_index["totalAssemblySeats"],
            "districts": india_index["totalDistricts"],
            "parliament": parl,
            "assembly": asm,
            "projects": proj,
            "localWorks": lw,
            "schemes": len(central_pack["schemes"]) + sch,
            "tenders": tnd,
        },
        "auditStatus": "passed",
    }

    STATUS_OUT.parent.mkdir(parents=True, exist_ok=True)
    STATUS_OUT.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Updated live refresh manifest -> {STATUS_OUT}")


if __name__ == "__main__":
    main()
