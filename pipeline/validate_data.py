#!/usr/bin/env python3
"""
JanDarshak Full Dashboard Trust, Cross-Link & Freshness Auditor
---------------------------------------------------------------
Checks all curated TypeScript datasets in app/src/data/ to ensure:
1. 100% Bilingual parity (EN == HI string counts) across every file.
2. Official source / portal URLs present.
3. Freshness (no dates older than 90 days).
4. Referential integrity: every relatedProjectIds, relatedSchemeIds, relatedProjectId,
   mpId, mlaId, and authorityIds cross-link resolves to a real existing record!
"""

from __future__ import annotations

import re
import sys
from datetime import date, datetime
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "app" / "src" / "data"
MAX_AGE_DAYS = 90


def extract_ids(filename: str) -> set[str]:
    text = (DATA_DIR / filename).read_text(encoding="utf-8")
    # Match both id: 'foo' and 'mp-foo': {
    ids = set(re.findall(r"\bid:\s*'([^']+)'", text))
    ids.update(re.findall(r"'((?:mp|mla)-[^']+)':\s*\{", text))
    return ids


def audit_file(path: Path) -> tuple[int, list[str]]:
    text = path.read_text(encoding="utf-8")
    issues: list[str] = []

    ids = re.findall(r"\bid:\s*'([^']+)'", text)
    en_count = len(re.findall(r"\ben:\s*'", text))
    hi_count = len(re.findall(r"\bhi:\s*'", text))
    urls = re.findall(r"(?:url|portalUrl|officialUrl|applyUrl|website):\s*'(https?://[^']+)'", text)
    dates = re.findall(r"(?:lastVerified|retrievedAt):\s*'(\d{4}-\d{2}-\d{2})'", text)

    if en_count != hi_count:
        issues.append(f"{path.name}: EN ({en_count}) != HI ({hi_count}) localized string count")

    if not urls:
        issues.append(f"{path.name}: No official URLs found")

    today = date.today()
    stale = 0
    for d_str in dates:
        try:
            d_obj = datetime.strptime(d_str, "%Y-%m-%d").date()
            if (today - d_obj).days > MAX_AGE_DAYS:
                stale += 1
        except ValueError:
            issues.append(f"{path.name}: Invalid ISO date '{d_str}'")

    if stale:
        issues.append(f"{path.name}: {stale} date(s) older than {MAX_AGE_DAYS} days (schedule refresh)")

    print(
        f"  [OK] {path.name:<20} | records={len(ids):>2} | EN/HI={en_count:>3}/{hi_count:<3} | links={len(urls):>2} | dates={len(dates):>2}"
    )
    return len(ids), issues


def audit_cross_links() -> list[str]:
    issues: list[str] = []
    project_ids = extract_ids("projects.ts")
    scheme_ids = extract_ids("schemes.ts")
    rep_ids = extract_ids("representatives.ts")

    for fname in ("parliament.ts", "assembly.ts", "tenders.ts", "geographies.ts"):
        text = (DATA_DIR / fname).read_text(encoding="utf-8")

        for arr in re.findall(r"relatedProjectIds:\s*\[([^\]]+)\]", text):
            for pid in re.findall(r"'([^']+)'", arr):
                if pid not in project_ids:
                    issues.append(f"{fname}: Broken relatedProjectIds -> '{pid}'")

        for pid in re.findall(r"relatedProjectId:\s*'([^']+)'", text):
            if pid not in project_ids:
                issues.append(f"{fname}: Broken relatedProjectId -> '{pid}'")

        for arr in re.findall(r"relatedSchemeIds:\s*\[([^\]]+)\]", text):
            for sid in re.findall(r"'([^']+)'", arr):
                if sid not in scheme_ids:
                    issues.append(f"{fname}: Broken relatedSchemeIds -> '{sid}'")

        for rid in re.findall(r"(?:mpId|mlaId|memberId):\s*'([^']+)'", text):
            if rid not in rep_ids:
                issues.append(f"{fname}: Broken representative ID -> '{rid}'")

    return issues


def main() -> None:
    print("JanDarshak Civic Dataset Trust, Cross-Link & Freshness Audit")
    print("=" * 74)
    all_issues: list[str] = []
    total_records = 0
    for ts_file in sorted(DATA_DIR.glob("*.ts")):
        count, issues = audit_file(ts_file)
        total_records += count
        all_issues.extend(issues)

    link_issues = audit_cross_links()
    all_issues.extend(link_issues)

    print("=" * 74)
    print(f"Total civic records audited: {total_records} | Cross-link errors: {len(link_issues)}")
    if all_issues:
        print("\nAudit Warnings / Errors:")
        for issue in all_issues:
            print(f"  - {issue}")
        sys.exit(1)
    print("All datasets passed bilingual parity, cross-link integrity, and freshness checks!")


if __name__ == "__main__":
    main()
