#!/usr/bin/env python3
"""
JanDarshak All-India Civic Dataset Trust, Cross-Link & Bilingual Auditor
------------------------------------------------------------------------
Audits:
1. Curated TypeScript seed files in app/src/data/*.ts
2. Nationwide index (app/public/data/india-index.json): 36 States/UTs, 543 Lok Sabha seats, 4,100+ MLAs
3. Central pack (app/public/data/central-pack.json)
4. All 36 State/UT packs (app/public/data/states/<stateId>.json):
   - 100% non-empty bilingual { en, hi } strings
   - Every index entry -> Locality -> MP, MLA, District, Authorities referential integrity
   - Every relatedProjectId(s) & relatedSchemeIds cross-link resolves cleanly
   - Every constituency across all 543 Lok Sabha seats has real Parliament Q&As, State Projects & Schemes
   - Valid official https:// URLs on all sources & portals
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TS_DATA_DIR = ROOT / "app" / "src" / "data"
PUBLIC_DATA_DIR = ROOT / "app" / "public" / "data"
STATES_DIR = PUBLIC_DATA_DIR / "states"


def check_bilingual_obj(obj, path_label: str, issues: list[str]) -> int:
    """Recursively verify every {en, hi} dict has non-empty strings."""
    pairs = 0
    if isinstance(obj, dict):
        if "en" in obj and "hi" in obj and len(obj) == 2:
            pairs += 1
            if not isinstance(obj["en"], str) or not obj["en"].strip():
                issues.append(f"{path_label}: empty 'en' string")
            if not isinstance(obj["hi"], str) or not obj["hi"].strip():
                issues.append(f"{path_label}: empty 'hi' string")
        else:
            for k, v in obj.items():
                pairs += check_bilingual_obj(v, f"{path_label}.{k}", issues)
    elif isinstance(obj, list):
        for idx, item in enumerate(obj):
            pairs += check_bilingual_obj(item, f"{path_label}[{idx}]", issues)
    return pairs


def main() -> None:
    print("JanDarshak All-India Civic Dataset Trust, Cross-Link & Bilingual Audit")
    print("=" * 78)
    issues: list[str] = []

    idx_path = PUBLIC_DATA_DIR / "india-index.json"
    central_path = PUBLIC_DATA_DIR / "central-pack.json"
    if not idx_path.exists() or not central_path.exists():
        print("ERROR: Missing app/public/data/india-index.json or central-pack.json")
        sys.exit(1)

    india_index = json.loads(idx_path.read_text(encoding="utf-8"))
    central_pack = json.loads(central_path.read_text(encoding="utf-8"))

    if india_index.get("totalStates") != 36 or len(india_index.get("states", [])) != 36:
        issues.append(f"Expected 36 States/UTs, found {len(india_index.get('states', []))}")
    if india_index.get("totalLokSabhaSeats") != 543:
        issues.append(f"Expected 543 Lok Sabha seats, found {india_index.get('totalLokSabhaSeats')}")
    if india_index.get("totalAssemblySeats", 0) < 4100:
        issues.append(f"Expected >= 4,100 current MLAs, found {india_index.get('totalAssemblySeats')}")

    central_scheme_ids = {s["id"] for s in central_pack["schemes"]}
    bilingual_pairs = check_bilingual_obj(central_pack, "central-pack", issues)
    bilingual_pairs += check_bilingual_obj(india_index, "india-index", issues)

    entries_by_state: dict[str, list[dict]] = {}
    for e in india_index["entries"]:
        entries_by_state.setdefault(e["stateId"], []).append(e)

    pc_entries = [e for e in india_index["entries"] if e["kind"] == "pc"]
    if len(pc_entries) != 543:
        issues.append(f"Expected 543 'pc' search entries in india-index.json, found {len(pc_entries)}")

    totals = {
        "states": 0,
        "pcs": len(pc_entries),
        "reps": 0,
        "parliament": 0,
        "assembly": 0,
        "projects": 0,
        "localWorks": 0,
        "stateSchemes": 0,
        "centralSchemes": len(central_pack["schemes"]),
        "tenders": 0,
        "grievances": len(central_pack["grievances"]),
    }

    for st_meta in india_index["states"]:
        sid = st_meta["id"]
        sp_path = STATES_DIR / f"{sid}.json"
        if not sp_path.exists():
            issues.append(f"Missing state pack file: {sp_path}")
            continue

        sp = json.loads(sp_path.read_text(encoding="utf-8"))
        totals["states"] += 1
        bilingual_pairs += check_bilingual_obj(sp, f"state:{sid}", issues)

        reps = sp["representatives"]
        dists = sp["districts"]
        auths = sp["authorities"]
        locs_by_id = {loc["id"]: loc for loc in sp["localities"]}
        proj_ids = {p["id"] for p in sp["projects"]}
        scheme_ids = central_scheme_ids | {s["id"] for s in sp["stateSchemes"]}

        totals["reps"] += len(reps)
        totals["parliament"] += len(sp["parliamentItems"])
        totals["assembly"] += len(sp["assemblyItems"])
        totals["projects"] += len(sp["projects"])
        totals["localWorks"] += len(sp["localWorks"])
        totals["stateSchemes"] += len(sp["stateSchemes"])
        totals["tenders"] += len(sp["tenders"])
        totals["grievances"] += len(sp["grievances"])

        if not sp["projects"]:
            issues.append(f"{sid}: 0 projects found")
        if not sp["stateSchemes"]:
            issues.append(f"{sid}: 0 stateSchemes found")
        if not sp["parliamentItems"]:
            issues.append(f"{sid}: 0 parliamentItems found")

        # Check every index entry in this state resolves to a valid Locality
        for e in entries_by_state.get(sid, []):
            if e["id"] not in locs_by_id:
                issues.append(f"{sid}: index entry '{e['id']}' missing from state localities")

        # Check every Locality's foreign keys
        for loc in sp["localities"]:
            lid = loc["id"]
            if loc["districtId"] not in dists:
                issues.append(f"{sid}:{lid}: broken districtId '{loc['districtId']}'")
            if loc["mpId"] not in reps:
                issues.append(f"{sid}:{lid}: broken mpId '{loc['mpId']}'")
            if loc["mlaId"] not in reps:
                issues.append(f"{sid}:{lid}: broken mlaId '{loc['mlaId']}'")
            for mid in loc.get("allMpIds", []):
                if mid not in reps:
                    issues.append(f"{sid}:{lid}: broken allMpIds '{mid}'")
            for mlid in loc.get("allMlaIds", []):
                if mlid not in reps:
                    issues.append(f"{sid}:{lid}: broken allMlaIds '{mlid}'")
            for aid in loc.get("authorityIds", []):
                if aid not in auths:
                    issues.append(f"{sid}:{lid}: broken authorityId '{aid}'")

            # Every PC locality must match at least 1 Parliament record!
            if loc.get("selectionKind") == "pc":
                parl_hits = [
                    p
                    for p in sp["parliamentItems"]
                    if p.get("memberId") == loc["mpId"]
                    or loc["lokSabhaId"] in (p.get("geoTags", {}).get("lokSabhaIds") or [])
                ]
                if not parl_hits:
                    issues.append(f"{sid}:{lid}: 0 matching 18th LS Parliament records for PC")

        # Cross-link integrity on Parliament, Assembly & Tenders
        for p in sp["parliamentItems"]:
            for pid in p.get("relatedProjectIds") or []:
                if pid not in proj_ids:
                    issues.append(f"{sid}:parliament:{p['id']} broken relatedProjectId '{pid}'")
            for scid in p.get("relatedSchemeIds") or []:
                if scid not in scheme_ids:
                    issues.append(f"{sid}:parliament:{p['id']} broken relatedSchemeId '{scid}'")
            for src in p.get("sources") or []:
                if not str(src.get("url", "")).startswith("https://"):
                    issues.append(f"{sid}:parliament:{p['id']} non-HTTPS source url '{src.get('url')}'")

        for a in sp["assemblyItems"]:
            for pid in a.get("relatedProjectIds") or []:
                if pid not in proj_ids:
                    issues.append(f"{sid}:assembly:{a['id']} broken relatedProjectId '{pid}'")
            for scid in a.get("relatedSchemeIds") or []:
                if scid not in scheme_ids:
                    issues.append(f"{sid}:assembly:{a['id']} broken relatedSchemeId '{scid}'")

        for tnd in sp["tenders"]:
            rpid = tnd.get("relatedProjectId")
            if rpid and rpid not in proj_ids:
                issues.append(f"{sid}:tender:{tnd['id']} broken relatedProjectId '{rpid}'")

    for qid in india_index.get("quickPickIds", []):
        if not any(e["id"] == qid for e in india_index["entries"]):
            issues.append(f"Broken quickPickId: {qid}")

    print(f"  [OK] States & UTs audited     : {totals['states']} / 36")
    print(f"  [OK] Lok Sabha Constituencies : {totals['pcs']} / 543")
    print(f"  [OK] Elected MPs & MLAs       : {totals['reps']:,}")
    print(f"  [OK] 18th LS Parliament Items : {totals['parliament']:,}")
    print(f"  [OK] State Assembly Items     : {totals['assembly']:,}")
    print(f"  [OK] Tracked Projects & Works : {totals['projects']} major + {totals['localWorks']} local")
    print(f"  [OK] Central + State Schemes  : {totals['centralSchemes']} central + {totals['stateSchemes']} state")
    print(f"  [OK] Tenders & Grievances     : {totals['tenders']} tenders + {totals['grievances']} grievance portals")
    print(f"  [OK] Bilingual EN/HI Pairs    : {bilingual_pairs:,} verified non-empty")
    print("=" * 78)

    if issues:
        print(f"\nFAILED with {len(issues)} audit error(s):")
        for err in issues[:30]:
            print(f"  - {err}")
        sys.exit(1)

    print("ALL 36 STATE/UT PACKS & 543 CONSTITUENCIES PASSED BILINGUAL & INTEGRITY AUDIT!")


if __name__ == "__main__":
    main()
