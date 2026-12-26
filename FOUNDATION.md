# Rewari–Jaipur Civic Platform — Idea & Foundational Context

Stored 2026-12-26 at Gautam's request. Status: **idea + exploration only — do not build yet.** Gautam plans to build it himself with Antigravity when back home. This document is the foundational context to hand to that build.

## Origin

- Watching the Wheels episode: https://youtu.be/yOci4R-pk2M
- Pranay Kotasthane's Parliamentary committee watch platform: https://parliamentcommittee.streamlit.app
- Shruti Rajgopalan's takeaway: such tools let anyone build for their local think tank / local context.
- Gautam lives across two districts/cities: **Rewari (Haryana)** and **Jaipur (Rajasthan)**.

## Vision (Gautam's words, lightly structured)

A platform for Rewari & Jaipur tracking:
1. **Parliamentary data and discussions** concerning the two places.
2. **All projects** — NHAI, HUDA/HSVP, JDA, etc. — with details, status, impact.
3. **All government schemes** — details, status, impact.
4. **Individual-level schemes** people can personally benefit from.

In a **very simplistic, interactive, intuitive** way — anyone with any background can understand it — in **English & Hindi**.

## The geography problem (solve this first — it shapes everything)

District ≠ constituency ≠ city. The platform must model overlapping geographies, not assume one map:

### Rewari district (Haryana)
- Assembly segments: **Bawal (SC), Kosli, Rewari**.
- Lok Sabha: Bawal + Rewari sit in **Gurgaon LS** (MP Rao Inderjit Singh, BJP, since 2024); **Kosli sits in Rohtak LS** (MP Deepender Singh Hooda, INC). So "Rewari's MP" is not one person.
- Gurgaon LS has 9 assembly segments across Rewari, Gurugram and Nuh districts.
- State layer: Haryana Vidhan Sabha; development authorities HSVP (formerly HUDA), HSIIDC (Bawal industrial area), Municipal Council Rewari, district administration.

### Jaipur district (Rajasthan)
- Two Lok Sabha seats: **Jaipur** (MP Manju Sharma, BJP; 8 assembly segments: Hawa Mahal, Vidhyadhar Nagar, Civil Lines, Kishanpole, Adarsh Nagar, Malviya Nagar, Sanganer, Bagru) and **Jaipur Rural** (MP Rao Rajendra Singh, BJP; 8 segments: Kotputli, Viratnagar, Shahpura, Phulera, Jhotwara, Amber, Jamwa Ramgarh, Bansur — Bansur now in Kotputli-Behror district).
- **Bassi (ST)** assembly segment is in Jaipur district but outside both Jaipur LS seats (Dausa LS).
- District boundaries were reorganised in 2023 (Jaipur, Jaipur Rural, Dudu, Kotputli-Behror) — data vintages will disagree; record which boundary year each dataset uses.
- State layer: Rajasthan Vidhan Sabha; JDA (Jaipur Development Authority), Jaipur Municipal Corporation (Heritage/Greater), RIICO, Jaipur Metro (JMRC), RSRTC.

**Design implication:** every record (question, project, scheme) gets tagged with *all* geographies it touches: district, assembly segment(s), LS constituency, city/ward if known. User picks "my area" once (village/ward/locality search) and the platform resolves their MP, MLA, district, authorities automatically. That one interaction is the product's magic moment.

## Three pillars — data sources & feasibility

### 1. Parliamentary watch (Rewari/Jaipur lens)
- **Digital Sansad (sansad.in)** — Lok Sabha/Rajya Sabha questions (starred/unstarred), debates, committee reports, member data. There is an API behind it; community datasets exist (e.g. OpenSansad Lok Sabha Q&A dataset on HuggingFace, ~150k records LS16–18; a 4.57 lakh-question archive covering LS 2015–26 + RS 1995–2025). Prefer official source, use community datasets to bootstrap.
- **eParlib** — historical debates/proceedings PDFs.
- **PRS Legislative Research** — MP performance, bill tracking (check reuse terms).
- **State assemblies**: Haryana Vidhan Sabha and Rajasthan Vidhan Sabha questions/debates — likely PDF-heavy, harder; phase 2.
- **MPLADS** — MP local area development works (eSakshi portal) — very local, very tangible.
- Filtering strategy: (a) by MP (the 4 relevant MPs + Rajya Sabha MPs from Haryana/Rajasthan), (b) by keyword/place-name (Rewari, Bawal, Kosli, Jaipur, NH-48, NH-352W, station names, scheme names), (c) by ministry relevant to projects. Keyword hits need human/LLM relevance scoring — "Jaipur" appears in national answers constantly.
- Output per item: plain-language summary (EN + HI), "why it matters for Rewari/Jaipur", link to official record, date, who asked, ministry answer gist. Never present summary as the record itself.

### 2. Projects tracker
- **MoSPI PAIMANA / OCMS** — central sector projects ≥₹150 crore: cost, revised cost, % complete, delay, implementing agency. This is the single best structured source for NHAI/railway/major projects.
- **PM Gati Shakti NMP** — GIS planning layers; mostly authorised-access, limited public datasets. Treat as reference, not a data feed.
- **Agency sources**: NHAI (project lists, tenders), Indian Railways/NWR (Rewari–Jaipur line, station redevelopment — Amrit Bharat), HSVP, HSIIDC, JDA, JMRC, PWD Haryana/Rajasthan, Smart City Jaipur.
- **Tenders**: CPPP/GeM/state e-procurement — early signal of projects before they appear in dashboards.
- **News/PIB** as a *signal layer only*, always linked, never as sole source for status.
- Seed examples to validate the model (as of Dec 2026 reporting): Gurugram–Pataudi–Rewari NH-352W 4/6-laning (~₹1,900 cr, ~95% complete, completion slipping to Mar 2027); NH-48 Gurugram–Jaipur additional structures/flyovers (Bilaspur, Sahlawas, Manesar); Rewari V-2 road/HSVP link to NH-48 (~₹100 cr, stuck on land/encroachment, target 2027); Rewari–Kathuwas rail doubling.
- Project card fields: name (EN/HI), agency, geography tags, sanctioned cost vs revised cost, % physical progress, original vs expected completion, status (announced / tendered / under construction / delayed / completed), plain-language "what changes for you", source + last-verified date on every fact.

### 3. Schemes — two sub-types, keep them separate in UX
- **Place schemes** (area development): Smart City, AMRUT, PMGSY, Jal Jeevan Mission coverage, etc. — status/impact at district level.
- **Person schemes** (individual benefit): the eligibility finder. Model on **myScheme.gov.in** (NeGD): short question graph (state, age, gender, category, income, occupation, education, disability) → matched schemes with benefit, eligibility, documents, official apply link. It covers 4,700+ central+state schemes in Hindi/English — **do not rebuild the corpus; curate/filter for Haryana + Rajasthan and link out to official apply routes.** No public API assumed; check data-sharing/terms before scraping.
- State identity rails matter for "how to actually get it": Haryana **Parivar Pehchan Patra (PPP/Family ID)** + Antyodaya Saral portal; Rajasthan **Jan Aadhaar** + SSO/e-Mitra. Every person-scheme card should say which ID/document unlocks it and where to apply (online vs CSC/Saral Kendra/e-Mitra).
- Also: Jan Samarth (credit-linked schemes), UMANG (service layer), DigiLocker (documents).
- Hard rule: amounts/deadlines/eligibility are volatile — every scheme card carries `last_verified` + official source link, and copy says "check before applying", never guarantees entitlement.

## UX principles (the "anyone can understand" requirement)

- **Hindi-first capable, English toggle** — full UI + content in both, Devanagari throughout; transliteration search (type "rewari", "रेवाड़ी", "revadi" all work). Numbers in Indian format (lakh/crore) with plain equivalents.
- **Three doors on home screen**, in plain words: "What is my MP/MLA doing?" / "What is being built near me?" / "What schemes can I get?" — no ministry/department jargon at entry.
- **One locality picker** resolves MP, MLA, district, authorities.
- **Every fact shows its source and date.** Trust is the product.
- **Reading level ~Class 8**, short sentences, icons + maps over tables; tables only in "details" view for power users.
- **Mobile-first, low-bandwidth friendly**; works on cheap Android; shareable cards (WhatsApp is the distribution channel).
- Avoid MP "scorecards" based on question counts alone — context over ranking.

## Suggested MVP (for the Antigravity build)

Phase 1 (prove the loop):
1. Locality → representatives resolver for Rewari + Jaipur districts.
2. Parliamentary feed: questions by the relevant MPs + keyword-filtered mentions, LLM plain-language EN/HI summaries with source links, weekly refresh.
3. Projects: 20–30 hand-curated major projects (PAIMANA + agency sources) with status cards + map pins.
4. Schemes: eligibility question-graph over a curated set of ~50 high-value Haryana/Rajasthan/central person-schemes, linking to myScheme/official apply pages.

Phase 2: state assembly Q&A, MPLADS works, tender signals, alerts (WhatsApp/email digest), scheme corpus expansion, ward/village granularity.

Phase 3: other districts (the "anyone can build for their locality" replication story — keep geography config-driven from day one).

## Data model sketch

- `geographies` (district, assembly, LS, ward, village; boundary vintage)
- `representatives` (MP/MLA, term, party, constituency links)
- `parliamentary_items` (house, type, date, member, ministry, title, full text link, summary_en, summary_hi, geo_tags, relevance_score)
- `projects` (agency, geo_tags, costs, progress, dates, status, impact_en/hi, sources[])
- `schemes` (level: central/state, person/place, eligibility rules as structured fields, benefit, documents, apply_url, last_verified)
- `sources` (url, publisher, retrieved_at) attached to every factual claim.

## Risks / open questions

- Scraping terms for sansad.in, myScheme, state portals — check robots/ToS; prefer APIs, open datasets (data.gov.in), and linking out.
- Hindi summarisation quality — needs a glossary (ministry/scheme names) and human spot-checks; never machine-translate eligibility rules without review.
- Staleness: project % and scheme rules change; budget a weekly verification pass or show "last verified" prominently.
- Political neutrality: present records, avoid editorialising; summaries must be faithful to the official answer.
- Scope creep: "all projects, all schemes" is the vision; MVP must curate ruthlessly or it never ships.

## Build brief to hand Antigravity (starting prompt skeleton)

> Build a bilingual (English/Hindi) civic platform for Rewari (Haryana) and Jaipur (Rajasthan) with three sections: (1) Parliamentary watch — questions/debates concerning these districts, plain-language summaries with official source links; (2) Projects tracker — NHAI/HSVP/JDA/railways etc. with cost, progress, status, impact; (3) Scheme finder — short eligibility questionnaire → matched individual schemes with documents and official apply links. Geography is config-driven (district/assembly/LS mappings in a data file). Mobile-first, Class-8 reading level, every fact sourced and dated. Start with the locality→representatives resolver and static curated data; add ingestion pipelines after the UX works. Full context: this document.
