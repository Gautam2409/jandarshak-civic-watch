# JanDarshak (जनदर्शक) — All-India Constituency & Civic Watch

A bilingual (**English & Hindi**), mobile-first, open-source civic accountability platform covering **all 543 Lok Sabha constituencies, 4,123 Legislative Assembly seats, 658 districts, and 36 States & Union Territories across India** — inspired by Pranay Kotasthane's Parliamentary Watch and Shruti Rajagopalan's vision of enabling everyday citizens and local think tanks to track governance in plain language.

**Live Platform:** [https://gautam2409.github.io/jandarshak-civic-watch/](https://gautam2409.github.io/jandarshak-civic-watch/)

---

## Core Design Principles

- **Mandatory Geography First (`District ≠ Assembly ≠ Lok Sabha`)**: Users select their **State/UT → Lok Sabha Constituency or District** first (or search in English, Hindi Devanagari, PIN code, or phonetic spelling) so every tab stays focused on their area without overwhelming data dumps or inflated national numbers.
- **Everyday Citizen UX**: Class-8 reading level, full **English & हिन्दी** parity (`83,500+` verified bilingual text pairs), mobile-first responsive layout (`375px` bottom navigation, `16px` touch inputs, swipeable filter chips), and one-tap WhatsApp sharing.
- **Honest Civic Provenance**: Every record links directly to official sources — distinguishing verbatim document deep links (`sansad.in/getFile/...pdf`, `myscheme.gov.in/schemes/...`, PRS MP profiles) from official agency/assembly portals (`*.neva.gov.in`, PAIMANA, eProcure), with zero fabricated tender NITs or scorecards.

---

## All 6 Civic Doors

1. **My Area (`LocalityResolver.tsx`)**
   - Resolves any Indian Lok Sabha seat, district, or curated sub-locality (including split-district explanations like Kosli → Rohtak LS vs Rewari/Bawal → Gurgaon LS, and Bassi/Chaksu → Dausa LS in Jaipur).
   - Displays elected **18th Lok Sabha MP(s)** and **all elected MLAs** in that constituency/district (from ECI results including 2024–2026 by-elections), local civic authorities, the State's digital identity & welfare portal, and statutory **CPGRAMS + State CM Grievance portals & toll-free helplines**.
2. **Parliament Watch (`ParliamentWatch.tsx`)**
   - Tracks **3,993+ 18th Lok Sabha** questions, debates, and ministerial replies across India with plain-language EN/HI gists, MP & topic filters, details table view, and direct verbatim `sansad.in` PDF links.
   - Preserves political neutrality: highlights why raw question counts never measure an MP's performance (e.g., Union Ministers answer questions on behalf of the Government rather than asking them).
3. **Legislative Assembly Watch (`AssemblyWatch.tsx`)**
   - Displays the complete **elected MLA roster** (`4,123` MLAs across all 31 Legislative Assemblies) for the selected constituency/district, direct official **State Vidhan Sabha & NeVA (`*.neva.gov.in`)** launchers, curated State Assembly Q&As & State Budget records, and honest UT governance explainers for the 5 Union Territories without a Legislative Assembly.
4. **Projects & Interactive Map (`ProjectsTracker.tsx` & `LocalWorksSection.tsx`)**
   - Interactive **Leaflet** map (`L.divIcon` status-coded pins that open popups and filter the project list on click) covering Central, State, and Joint flagship infrastructure projects across all 36 States & UTs, plus MP/MLA Constituency Fund (`MPLADS eSakshi`) guidance and tracked neighborhood works.
   - Tracks sanctioned vs revised costs, physical progress bars, MoSPI PAIMANA (`≥ ₹150 Cr`) flags, and clear timeline status labels.
5. **Government Schemes Finder (`SchemeFinder.tsx` & `AreaMissions.tsx`)**
   - **581 Central + State schemes** (`myScheme.gov.in` deep links + state welfare portals) across all 36 States & UTs, powered by a strict **6-question Eligibility Wizard** (age, gender, annual family income, occupation, social category) and a companion **District/Area Missions** tracker (Jal Jeevan Mission, AMRUT 2.0, Amrit Bharat Stations, PMGSY, SBM 2.0).
6. **Public Tenders & Business Pipeline (`TendersTracker.tsx`)**
   - Direct launchers to Central **CPPP (`eprocure.gov.in`)**, **GeM**, and **all 36 State e-Procurement portals**, paired with an indicative regional infrastructure opportunity pipeline and mandatory official NIT/corrigendum verification disclaimers.

---

## Architecture & Data Pipeline

To keep initial load ultra-fast (`~90 KB` gzipped JS) while covering all of India without a backend server, the Python pipeline compiles lazy-loaded static JSON packs:

- `app/public/data/india-index.json` — Lightweight nationwide search index (`36` States/UTs, `543` Lok Sabha constituencies, `658` districts, curated sub-localities, and All-India quick picks).
- `app/public/data/central-pack.json` — Nationwide Central schemes, area missions, and statutory Central grievance portals.
- `app/public/data/states/<stateId>.json` — 36 per-state JSON packs loaded on demand when a user picks an area.

### Pipeline Scripts (`pipeline/`)
- `pipeline/config/india_states_registry.py` — Verified metadata for all 36 States & UTs (State ID rails, Vidhan Sabha & NeVA URLs, statutory CM grievance portals, State e-Procurement portals, and flagship projects).
- `pipeline/config/curated_seed.json` — Deep curated local records, cross-links, and split-boundary notes.
- `pipeline/build_india_data.py` — Compiles ECI MP/MLA winners, 18th Lok Sabha Q&A records, `myScheme.gov.in` state/central schemes, and state registries into `app/public/data/`.
- `pipeline/validate_data.py` — Automated audit checking all 36 state packs, all 543 Lok Sabha seats, `83,500+` bilingual EN/HI pairs, cross-reference integrity, HTTPS provenance URLs, and data freshness.
- `pipeline/auto_refresh.py` — Weekly scheduled GitHub Actions refresh & validation runner (`.github/workflows/deploy-and-refresh.yml`).

---

## Quick Start

### 1. Run the Web App Locally
```bash
cd app
bun install   # or npm install
bun run dev   # or npm run dev
```
Open [http://localhost:5173](http://localhost:5173).

### 2. Run Data Validation & Production Build
```bash
# Audit all 36 State/UT packs, 543 Lok Sabha seats, EN/HI parity, and source URLs
python3 pipeline/auto_refresh.py

# Build production static bundle
cd app && bun run build
```
