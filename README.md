# JanDarshak (जनदर्शक) — Rewari & Jaipur Civic Watch

A bilingual (**English & Hindi**), mobile-first, config-driven local civic platform for **Rewari (Haryana)** and **Jaipur (Rajasthan)** — inspired by Pranay Kotasthane's Parliamentary Watch and Shruti Rajagopalan's vision of letting anyone build a local think tank.

## What's Inside (Phase 1 MVP)

1. **Locality → Representatives & Authorities Resolver** (`app/src/components/LocalityResolver.tsx`)
   - Solves the core Indian civic geography problem (*district ≠ assembly ≠ Lok Sabha*).
   - Handles English, Hindi Devanagari, PIN codes, and phonetic transliteration (`rewari`, `revadi`, `रेवाड़ी`, `dharuheda`, `jhotwada`, `bassi`).
   - Maps split constituencies accurately (e.g., **Kosli** in Rewari district → **Rohtak LS / Deepender Hooda**; **Rewari & Bawal** → **Gurgaon LS / Rao Inderjit Singh**; **Bassi & Chaksu** in Jaipur district → **Dausa LS / Murari Lal Meena**; **Dec 2024 Rajasthan district review** dissolving Jaipur Rural while retaining Kotputli-Behror).
   - Shows relevant local agencies (HSVP, HSIIDC, MC Rewari, JDA, JMC Greater/Heritage, RMRCL, RIICO, NHAI) and state identity rails (**Haryana PPP + Antyodaya Saral** vs **Rajasthan Jan Aadhaar + e-Mitra / SSO**).
2. **Door 1 · Parliamentary Watch** (`app/src/components/ParliamentWatch.tsx`)
   - Tracks Lok Sabha & Rajya Sabha questions, Rule 377 mentions, and debates concerning Rewari & Jaipur.
   - Plain-language Class-8 EN/HI summaries, Ministry reply gist, *"Why it matters locally"*, relevance scoring, official `sansad.in`/`prsindia.org` links, WhatsApp sharing, and a power-user details table.
   - Political neutrality guardrail: context over raw question-count scorecards.
3. **Door 2 · Public Projects Tracker + Interactive Map** (`app/src/components/ProjectsTracker.tsx`)
   - 24 real Rewari & Jaipur projects across NHAI, Railways, AIIMS, RMRCL/Metro, HSVP, HSIIDC, JDA, PHED/ERCP, Airport, and Smart City.
   - Interactive Leaflet map with status-coded pins, sanctioned vs revised cost (with cost-overrun % flags), progress bars, MoSPI PAIMANA ≥₹150 Cr filter, and plain-language *"What changes for you"*.
4. **Door 3 · Government Schemes Finder** (`app/src/components/SchemeFinder.tsx`)
   - Separate **Schemes for Me (Individual)** eligibility wizard (34 curated Haryana PPP/Saral, Rajasthan Jan Aadhaar/e-Mitra, and Central schemes) and **Area Schemes (District Level)** tracker (JJM, AMRUT 2.0, Jaipur Smart City, Amrit Bharat Stations, PMGSY, SBM-U 2.0).
   - Direct links to official apply portals + `myScheme.gov.in`, document checklists, and mandatory *"check before applying"* disclaimer.
5. **Config-Driven Python Data Pipeline** (`pipeline/`)
   - `pipeline/config/districts.json`: District, MP, and keyword rules — add a 3rd district here to replicate the platform.
   - `pipeline/ingest_parliament.py`: Filters OpenSansad / Digital Sansad dumps and scores local relevance (filtering out false-positive national annexures).
   - `pipeline/ingest_paimana.py`: Normalizes MoSPI PAIMANA / OCMS CSV exports and flags cost overruns & delays.
   - `pipeline/validate_data.py`: Audits bilingual EN/HI parity, source URLs, and 90-day freshness across all datasets.

## Quick Start

### 1. Run the Web App locally
```bash
cd app
bun install   # or npm install
bun run dev   # or npm run dev
```
Open [http://localhost:5173](http://localhost:5173).

### 2. Run the Python Data Pipeline & Freshness Audit
```bash
# Audit all curated datasets for EN/HI parity, sources, and freshness
python3 pipeline/validate_data.py

# Test Parliamentary relevance scoring demo
python3 pipeline/ingest_parliament.py --demo

# Test MoSPI PAIMANA CSV parser demo
python3 pipeline/ingest_paimana.py --demo
```

## Deploying (Free Static Hosting)
Build the production bundle in `app/`:
```bash
cd app && bun run build
```
Deploy `app/dist/` directly to **Vercel**, **Cloudflare Pages**, or **Netlify** with zero backend server cost.

## Adding a New District
1. Add the district config, authorities, and localities in `app/src/data/geographies.ts` and `pipeline/config/districts.json`.
2. Add MPs & MLAs in `app/src/data/representatives.ts`.
3. Run `pipeline/ingest_parliament.py` and `pipeline/ingest_paimana.py` to bootstrap local records, summarize in plain EN/HI, and run `python3 pipeline/validate_data.py`.
