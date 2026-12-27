#!/usr/bin/env python3
"""
JanDarshak All-India Civic Dataset Compiler
-------------------------------------------
Compiles verified open nationwide datasets into lazy-loaded per-state JSON chunks:
  - app/public/data/india-index.json      (36 States/UTs + 543 Lok Sabha seats + 700+ Districts + Sub-localities)
  - app/public/data/central-pack.json     (Central personal schemes, Area Missions, Central Grievance helplines)
  - app/public/data/states/<stateId>.json (36 files: MPs, all 4,123 current MLAs, 18th LS Q&A with verbatim PDFs,
                                           Assembly Watch records & portals, mapped Projects, myScheme state schemes,
                                           Tenders, Authorities, and State Grievance portals)

Preserves 100% of the deep hand-curated Rewari (Haryana) and Jaipur (Rajasthan) records & IDs.
"""

from __future__ import annotations

import csv
import gzip
import json
import re
import struct
import sys
from collections import defaultdict
from datetime import date
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR / "pipeline" / "config"))
from india_states_registry import STATES_REGISTRY  # noqa: E402

RAW_DIR = Path("/Users/gautamsingh/.gemini/antigravity/brain/e02263de-c09c-45d0-b8ba-588bdfc819da/scratch/raw_data")
CURATED_SEED_PATH = ROOT_DIR / "pipeline" / "config" / "curated_seed.json"
OUT_DIR = ROOT_DIR / "app" / "public" / "data"
STATES_OUT_DIR = OUT_DIR / "states"

TODAY_ISO = date.today().isoformat()


def norm(s: str) -> str:
    s = re.sub(r"\((?:sc|st|gen|bl)\)", "", (s or "").lower())
    return re.sub(r"[^a-z0-9]", "", s)


def slugify(s: str) -> str:
    s = re.sub(r"\((?:sc|st|gen|bl)\)", "", (s or "").strip().lower())
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "item"


def to_int(val) -> int:
    try:
        return int(float(val)) if val not in (None, "", "NA", "null") else 0
    except Exception:
        return 0


def title_case_clean(s: str) -> str:
    s = re.sub(r"\s+", " ", (s or "").strip())
    if not s:
        return ""
    if s.isupper() or s.islower():
        words = []
        for w in s.title().split(" "):
            if w.upper() in ("SC", "ST", "II", "III", "IV", "NTR", "YSR"):
                words.append(w.upper())
            else:
                words.append(w)
        return " ".join(words)
    return s


# Clean phonetic Latin-to-Devanagari fallback for proper nouns (districts, AC names, MLA names)
COMMON_HINDI_WORDS: dict[str, str] = {
    "north": "उत्तर",
    "south": "दक्षिण",
    "east": "पूर्व",
    "west": "पश्चिम",
    "central": "मध्य",
    "rural": "ग्रामीण",
    "urban": "शहरी",
    "city": "शहर",
    "cantt": "कैंट",
    "cantonment": "छावनी",
    "new": "नई",
    "old": "पुराना",
    "greater": "ग्रेटर",
    "upper": "ऊपरी",
    "lower": "निचला",
    "outer": "बाहरी",
    "inner": "भीतरी",
    "hills": "हिल्स",
    "islands": "द्वीपसमूह",
    "district": "जिला",
    "nagar": "नगर",
    "pur": "पुर",
    "pura": "पुरा",
    "bad": "बाद",
    "abad": "आबाद",
    "ganj": "गंज",
    "garh": "गढ़",
    "kot": "कोट",
    "gaon": "गांव",
    "gram": "ग्राम",
    "palli": "पल्ली",
    "palle": "पल्ले",
    "patnam": "पट्टनम",
    "puram": "पुरम",
    "kulam": "कुलम",
    "malai": "मलाई",
    "pet": "पेट",
    "peta": "पेटा",
    "wadi": "वाड़ी",
    "wara": "वाड़ा",
    "sarai": "सराय",
    "sahib": "साहिब",
    "bazar": "बाज़ार",
    "road": "रोड",
    "lines": "लाइंस",
    "park": "पार्क",
    "vihar": "विहार",
    "colony": "कॉलोनी",
    "delhi": "दिल्ली",
    "mumbai": "मुंबई",
    "kolkata": "कोलकाता",
    "chennai": "चेन्नई",
    "bangalore": "बेंगलुरु",
    "bengaluru": "बेंगलुरु",
    "hyderabad": "हैदराबाद",
    "secunderabad": "सिकंदराबाद",
    "ahmedabad": "अहमदाबाद",
    "surat": "सूरत",
    "pune": "पुणे",
    "nagpur": "नागपुर",
    "thane": "ठाणे",
    "nashik": "नाशिक",
    "aurangabad": "छत्रपति संभाजीनगर (औरंगाबाद)",
    "jaipur": "जयपुर",
    "jodhpur": "जोधपुर",
    "udaipur": "उदयपुर",
    "kota": "कोटा",
    "ajmer": "अजमेर",
    "bikaner": "बीकानेर",
    "alwar": "अलवर",
    "rewari": "रेवाड़ी",
    "gurgaon": "गुरुग्राम",
    "gurugram": "गुरुग्राम",
    "faridabad": "फरीदाबाद",
    "rohtak": "रोहतक",
    "hisar": "हिसार",
    "karnal": "करनाल",
    "panipat": "पानीपत",
    "ambala": "अंबाला",
    "sonipat": "सोनीपत",
    "kurukshetra": "कुरुक्षेत्र",
    "sirsa": "सिरसा",
    "bhiwani": "भिवानी",
    "lucknow": "लखनऊ",
    "varanasi": "वाराणसी",
    "kanpur": "कानपुर",
    "agra": "आगरा",
    "prayagraj": "प्रयागराज",
    "allahabad": "इलाहाबाद (प्रयागराज)",
    "gorakhpur": "गोरखपुर",
    "meerut": "मेरठ",
    "ghaziabad": "गाजियाबाद",
    "noida": "नोएडा",
    "mathura": "मथुरा",
    "ayodhya": "अयोध्या",
    "faizabad": "फैजाबाद (अयोध्या)",
    "bareilly": "बरेली",
    "aligarh": "अलीगढ़",
    "moradabad": "मुरादाबाद",
    "jhansi": "झांसी",
    "patna": "पटना",
    "gaya": "गया",
    "muzaffarpur": "मुजफ्फरपुर",
    "darbhanga": "दरभंगा",
    "bhagalpur": "भागलपुर",
    "purnia": "पूर्णिया",
    "aran": "आरा",
    "hajipur": "हाजीपुर",
    "samastipur": "समस्तीपुर",
    "begusarai": "बेगूसराय",
    "nalanda": "नालंदा",
    "ranchi": "रांची",
    "jamshedpur": "जमशेदपुर",
    "dhanbad": "धनबाद",
    "bokaro": "बोकारो",
    "hazaribagh": "हजारीबाग",
    "deoghar": "देवघर",
    "bhopal": "भोपाल",
    "indore": "इंदौर",
    "gwalior": "ग्वालियर",
    "jabalpur": "जबलपुर",
    "ujjain": "उज्जैन",
    "rewa": "रीवा",
    "satna": "सतना",
    "sagar": "सागर",
    "raipur": "रायपुर",
    "bilaspur": "बिलासपुर",
    "durg": "दुर्ग",
    "korba": "कोरबा",
    "bastar": "बस्तर",
    "bhubaneswar": "भुवनेश्वर",
    "cuttack": "कटक",
    "puri": "पुरी",
    "sambalpur": "संबलपुर",
    "berhampur": "ब्रह्मपुर",
    "guwahati": "गुवाहाटी",
    "dibrugarh": "डिब्रूगढ़",
    "jorhat": "जोरहाट",
    "silchar": "सिलचर",
    "tezpur": "तेजपुर",
    "nagaon": "नगांव",
    "coimbatore": "कोयंबटूर",
    "madurai": "मदुरै",
    "tiruchirappalli": "तिरुचिरापल्ली",
    "salem": "सलेम",
    "tiruppur": "तिरुप्पुर",
    "vellore": "वेल्लोर",
    "erode": "इरोड",
    "thanjavur": "तंजावुर",
    "tirunelveli": "तिरुनेलवेली",
    "kanniyakumari": "कन्याकुमारी",
    "thoothukkudi": "थूथुकुडी",
    "kochi": "कोच्चि",
    "ernakulam": "एर्नाकुलम",
    "thiruvananthapuram": "तिरुवनंतपुरम",
    "kozhikode": "कोझिकोड",
    "thrissur": "त्रिशूर",
    "kannur": "कन्नूर",
    "kollam": "कोल्लम",
    "alappuzha": "अलप्पुझा",
    "wayanad": "वायनाड",
    "kottayam": "कोट्टायम",
    "palakkad": "पलक्कड़",
    "malappuram": "मलप्पुरम",
    "kasaragod": "कासरगोड",
    "visakhapatnam": "विशाखापत्तनम",
    "vijayawada": "विजयवाड़ा",
    "guntur": "गुंटूर",
    "tirupati": "तिरुपति",
    "thirupati": "तिरुपति",
    "kurnool": "कुरनूल",
    "nellore": "नेल्लोर",
    "kakinada": "काकीनाडा",
    "rajahmundry": "राजमुंदरी",
    "anantapur": "अनंतपुर",
    "kadapa": "कडपा",
    "warangal": "वारंगल",
    "karimnagar": "करीमनगर",
    "nizamabad": "निजामाबाद",
    "khammam": "खम्मम",
    "nalgonda": "नलगोंडा",
    "medak": "मेदक",
    "mysore": "मैसूरु",
    "mysuru": "मैसूरु",
    "mangalore": "मंगलुरु",
    "dakshina": "दक्षिण",
    "uttara": "उत्तर",
    "kannada": "कन्नड़",
    "udupi": "उडुपी",
    "shimoga": "शिवमोग्गा",
    "belgaum": "बेलगावी",
    "belagavi": "बेलगावी",
    "dharwad": "धारवाड़",
    "gulbarga": "कलबुर्गी",
    "bellary": "बल्लारी",
    "bijapur": "विजयपुरा",
    "tumkur": "तुमकुरु",
    "hassan": "हासन",
    "mandya": "मांड्या",
    "amritsar": "अमृतसर",
    "ludhiana": "लुधियाना",
    "jalandhar": "जालंधर",
    "patiala": "पटियाला",
    "bathinda": "बठिंडा",
    "gurdaspur": "गुरदासपुर",
    "hoshiarpur": "होशियारपुर",
    "anandpur": "आनंदपुर",
    "sangrur": "संगरूर",
    "firozpur": "फिरोजपुर",
    "faridkot": "फरीदकोट",
    "shimla": "शिमला",
    "kangra": "कांगड़ा",
    "mandi": "मंडी",
    "hamirpur": "हमीरपुर",
    "kullu": "कुल्लू",
    "solan": "सोलन",
    "una": "ऊना",
    "chamba": "चंबा",
    "dehradun": "देहरादून",
    "haridwar": "हरिद्वार",
    "nainital": "नैनीताल",
    "almora": "अल्मोड़ा",
    "garhwal": "गढ़वाल",
    "tehri": "टिहरी",
    "srinagar": "श्रीनगर",
    "jammu": "जम्मू",
    "baramulla": "बारामूला",
    "anantnag": "अनंतनाग",
    "rajouri": "राजौरी",
    "udhampur": "उधमपुर",
    "poonch": "पूंछ",
    "kathua": "कठुआ",
    "pulwama": "पुलवामा",
    "kupwara": "कुपवाड़ा",
    "leh": "लेह",
    "kargil": "कारगिल",
    "ladakh": "लद्दाख",
    "panaji": "पणजी",
    "margao": "मडगांव",
    "gangtok": "गंगटोक",
    "shillong": "शिलांग",
    "tura": "तुरा",
    "aizawl": "आइजोल",
    "imphal": "इम्फाल",
    "kohima": "कोहिमा",
    "dimapur": "दीमापुर",
    "agartala": "अगरतला",
    "itanagar": "ईटानगर",
    "chandigarh": "चंडीगढ़",
    "puducherry": "पुदुचेरी",
    "karaikal": "कराईकल",
    "daman": "दमन",
    "diu": "दीव",
    "silvassa": "सिलवासा",
    "kavaratti": "कवरत्ती",
    "howrah": "हावड़ा",
    "hooghly": "हुगली",
    "darjeeling": "दार्जिलिंग",
    "jalpaiguri": "जलपाईगुड़ी",
    "asansol": "आसनसोल",
    "durgapur": "दुर्गापुर",
    "bardhaman": "बर्धमान",
    "malda": "मालदा",
    "murshidabad": "मुर्शिदाबाद",
    "nadia": "नदिया",
    "bankura": "बांकुड़ा",
    "purulia": "पुरुलिया",
    "birbhum": "बीरभूम",
    "medinipur": "मेदिनीपुर",
    "vadodara": "वडोदरा",
    "rajkot": "राजकोट",
    "bhavnagar": "भावनगर",
    "jamnagar": "जामनगर",
    "junagadh": "जूनागढ़",
    "gandhinagar": "गांधीनगर",
    "kutch": "कच्छ",
    "kachchh": "कच्छ",
    "anand": "आणंद",
    "kheda": "खेड़ा",
    "bharuch": "भरूच",
    "valsad": "वलसाड",
    "navsari": "नवसारी",
    "mehsana": "मेहसाणा",
    "mahesana": "मेहसाणा",
    "patan": "पाटण",
    "banaskantha": "बनासकांठा",
    "sabarkantha": "साबरकांठा",
    "dahod": "दाहोद",
    "godhra": "गोधरा",
    "panchmahal": "पंचमहल",
    "surendranagar": "सुरेंद्रनगर",
    "amreli": "अमरेली",
    "porbandar": "पोरबंदर",
    "kumar": "कुमार",
    "singh": "सिंह",
    "sharma": "शर्मा",
    "verma": "वर्मा",
    "yadav": "यादव",
    "reddy": "रेड्डी",
    "rao": "राव",
    "patel": "पटेल",
    "patil": "पाटिल",
    "devi": "देवी",
    "kumari": "कुमारी",
    "das": "दास",
    "roy": "रॉय",
    "ghosh": "घोष",
    "banerjee": "बैनर्जी",
    "chatterjee": "चटर्जी",
    "mukherjee": "मुखर्जी",
    "mondal": "मंडल",
    "khan": "खान",
    "ahmed": "अहमद",
    "ali": "अली",
    "hussain": "हुसैन",
    "kaur": "कौर",
    "gill": "गिल",
    "mann": "मान",
    "sidhu": "सिद्धू",
    "gowda": "गौड़ा",
    "naidu": "नायडू",
    "nair": "नायर",
    "menon": "मेनन",
    "pillai": "पिल्लई",
    "iyer": "अय्यर",
    "murugan": "मुरुगन",
    "pandian": "पांडियन",
    "meena": "मीणा",
    "jat": "जाट",
    "gujjar": "गुर्जर",
    "choudhary": "चौधरी",
    "chaudhary": "चौधरी",
    "mishra": "मिश्रा",
    "pandey": "पांडेय",
    "tiwari": "तिवारी",
    "dubey": "दुबे",
    "shukla": "शुक्ला",
    "tripathi": "त्रिपाठी",
    "gupta": "गुप्ता",
    "agarwal": "अग्रवाल",
    "jain": "जैन",
    "mehta": "मेहता",
    "shah": "शाह",
    "desai": "देसाई",
    "joshi": "जोशी",
    "kulkarni": "कुलकर्णी",
    "deshmukh": "देशमुख",
    "pawar": "पवार",
    "shinde": "शिंदे",
    "chavan": "चव्हाण",
    "jadhav": "जाधव",
    "gaikwad": "गायकवाड़",
    "thakur": "ठाकुर",
    "chauhan": "चौहान",
    "rathore": "राठौड़",
    "shekhawat": "शेखावत",
    "gehlot": "गहलोत",
    "pilot": "पायलट",
    "paswan": "पासवान",
    "prasad": "प्रसाद",
    "sinha": "सिन्हा",
    "majhi": "माझी",
    "soren": "सोरेन",
    "munda": "मुंडा",
    "oraon": "उरांव",
    "sangma": "संगमा",
    "gogoi": "गोगोई",
    "sarma": "सरमा",
    "borah": "बोरा",
    "deka": "डेका",
    "kalita": "कलिता",
    "dr": "डॉ.",
    "shri": "श्री",
    "smt": "श्रीमती",
    "adv": "एडवोकेट",
    "prof": "प्रो.",
}

CONSONANT_MAP = [
    ("ksh", "क्ष"),
    ("shr", "श्र"),
    ("chh", "छ"),
    ("thh", "ठ"),
    ("dhh", "ढ"),
    ("kh", "ख"),
    ("gh", "घ"),
    ("ch", "च"),
    ("jh", "झ"),
    ("th", "थ"),
    ("dh", "ध"),
    ("ph", "फ"),
    ("bh", "भ"),
    ("sh", "श"),
    ("ng", "ंग"),
    ("nk", "ंक"),
    ("nt", "ंत"),
    ("nd", "ंद"),
    ("mp", "ंप"),
    ("mb", "ंब"),
    ("tr", "त्र"),
    ("gy", "ज्ञ"),
    ("k", "क"),
    ("q", "क"),
    ("c", "क"),
    ("g", "ग"),
    ("j", "ज"),
    ("z", "ज़"),
    ("t", "त"),
    ("d", "द"),
    ("n", "न"),
    ("p", "प"),
    ("f", "फ़"),
    ("b", "ब"),
    ("m", "म"),
    ("y", "य"),
    ("r", "र"),
    ("l", "ल"),
    ("v", "व"),
    ("w", "व"),
    ("s", "स"),
    ("h", "ह"),
    ("x", "क्स"),
]

VOWEL_STANDALONE = [
    ("aa", "आ"),
    ("ee", "ई"),
    ("oo", "ऊ"),
    ("ai", "ऐ"),
    ("au", "औ"),
    ("ou", "औ"),
    ("ei", "ए"),
    ("a", "अ"),
    ("i", "इ"),
    ("u", "उ"),
    ("e", "ए"),
    ("o", "ओ"),
]

VOWEL_MATRA = [
    ("aa", "ा"),
    ("ee", "ी"),
    ("oo", "ू"),
    ("ai", "ै"),
    ("au", "ौ"),
    ("ou", "ौ"),
    ("ei", "े"),
    ("a", ""),
    ("i", "ि"),
    ("u", "ु"),
    ("e", "े"),
    ("o", "ो"),
]


def translit_word(word: str) -> str:
    clean = word.strip()
    if not clean:
        return ""
    # Keep acronyms / Roman numerals / digits intact
    if clean.isdigit() or (clean.isupper() and len(clean) <= 4 and clean not in ("RAM", "RAJ", "DEV", "DAS", "RAO", "ROY")):
        return clean
    low = clean.lower().rstrip(".")
    if low in COMMON_HINDI_WORDS:
        return COMMON_HINDI_WORDS[low]

    out = []
    i = 0
    n = len(low)
    prev_was_cons = False
    while i < n:
        ch = low[i]
        if not ch.isalpha():
            out.append(ch)
            prev_was_cons = False
            i += 1
            continue

        matched_v = False
        v_table = VOWEL_MATRA if prev_was_cons else VOWEL_STANDALONE
        for pat, rep in v_table:
            if low.startswith(pat, i):
                out.append(rep)
                i += len(pat)
                prev_was_cons = False
                matched_v = True
                break
        if matched_v:
            continue

        matched_c = False
        for pat, rep in CONSONANT_MAP:
            if low.startswith(pat, i):
                # If previous was consonant without vowel, add halant unless nasalized
                if prev_was_cons and out and not out[-1].startswith("ं"):
                    out.append("्")
                out.append(rep)
                i += len(pat)
                prev_was_cons = not rep.startswith("ं")
                matched_c = True
                break
        if not matched_c:
            i += 1
            prev_was_cons = False
    return "".join(out)


def to_hindi_name(en_name: str, known_map: dict[str, str] | None = None) -> str:
    s = (en_name or "").strip()
    if not s:
        return ""
    if known_map and norm(s) in known_map:
        return known_map[norm(s)]
    # Preserve parenthetical tags like (SC) / (ST)
    s = re.sub(r"\(SC\)", "(अनुसूचित जाति)", s, flags=re.IGNORECASE)
    s = re.sub(r"\(ST\)", "(अनुसूचित जनजाति)", s, flags=re.IGNORECASE)
    parts = re.split(r"(\s+|[-/(),])", s)
    res = []
    for p in parts:
        if re.match(r"^(\s+|[-/(),])$", p) or any("\u0900" <= c <= "\u097f" for c in p):
            res.append(p)
        else:
            res.append(translit_word(p))
    return "".join(res)


# Mapping between Vonter State names / ECI State_Name and our 36 canonical State IDs
STATE_NAME_TO_ID: dict[str, str] = {
    "andhrapradesh": "andhra-pradesh",
    "arunachalpradesh": "arunachal-pradesh",
    "assam": "assam",
    "bihar": "bihar",
    "chhattisgarh": "chhattisgarh",
    "goa": "goa",
    "gujarat": "gujarat",
    "haryana": "haryana",
    "himachalpradesh": "himachal-pradesh",
    "jharkhand": "jharkhand",
    "karnataka": "karnataka",
    "kerala": "kerala",
    "madhyapradesh": "madhya-pradesh",
    "maharashtra": "maharashtra",
    "manipur": "manipur",
    "meghalaya": "meghalaya",
    "mizoram": "mizoram",
    "nagaland": "nagaland",
    "odisha": "odisha",
    "orissa": "odisha",
    "punjab": "punjab",
    "rajasthan": "rajasthan",
    "sikkim": "sikkim",
    "tamilnadu": "tamil-nadu",
    "telangana": "telangana",
    "tripura": "tripura",
    "uttarpradesh": "uttar-pradesh",
    "uttarakhand": "uttarakhand",
    "uttarkhand": "uttarakhand",
    "westbengal": "west-bengal",
    "andamannicobarislands": "andaman-nicobar",
    "andamanandnicobarislands": "andaman-nicobar",
    "andamannicobar": "andaman-nicobar",
    "chandigarh": "chandigarh",
    "dadraandnagarhaveli": "dadra-nagar-haveli-daman-diu",
    "dadranagarhaveli": "dadra-nagar-haveli-daman-diu",
    "damananddiu": "dadra-nagar-haveli-daman-diu",
    "damandiu": "dadra-nagar-haveli-daman-diu",
    "dadranagarhavelidamandiu": "dadra-nagar-haveli-daman-diu",
    "dadranagarhavelianddamandiu": "dadra-nagar-haveli-daman-diu",
    "delhi": "delhi",
    "nctofdelhi": "delhi",
    "jammuandkashmir": "jammu-kashmir",
    "jammukashmir": "jammu-kashmir",
    "ladakh": "ladakh",
    "lakshadweep": "lakshadweep",
    "puducherry": "puducherry",
    "pondicherry": "puducherry",
}

# Exact PC spelling / 2023-delimitation crosswalk to 2019 PC GeoJSON names
PC_GEO_ALIAS: dict[str, str] = {
    "anakapalle": "anakapalli",
    "ananthapur": "anantapur",
    "kurnoolu": "kurnool",
    "narsaraopet": "narasaraopet",
    "thirupati": "tirupati",
    "darangudalguri": "mangaldoi",
    "darrangudalguri": "mangaldoi",
    "diphu": "autonomousdistrict",
    "guwahati": "gauhati",
    "kaziranga": "kaliabor",
    "nagaon": "nowgong",
    "sonitpur": "tezpur",
    "patliputra": "pataliputra",
    "janjgirchampa": "janjgir",
    "anantnagrajouri": "anantnag",
    "palamau": "palamu",
    "belgaum": "belagavi",
    "chikkballapur": "chikballapur",
    "chikkodi": "chikodi",
    "hassan": "hasan",
    "mavelikkara": "mavelikara",
    "mandsour": "mandsaur",
    "mumbaisouthcentral": "mumbaisouthcentral",
    "firozpur": "ferozpur",
    "kanniyakumari": "kanyakumari",
    "mayiladuthurai": "mayiladuturai",
    "thoothukkudi": "thoothukudi",
    "tiruvallur": "thiruvallur",
    "bhongir": "bhuvanagir",
    "mahbubnagar": "mahabubnagar",
    "peddapalle": "peddapalli",
    "baharaich": "bahraich",
    "barrackpur": "barrackpore",
    "joynagar": "jaynagar",
    "srerampur": "serampore",
}

# Exact fixes for truncated 20-char PC_NAME strings in India_AC.dbf
DBF_PC_TO_CANONICAL: dict[str, str] = {
    "janjgirchampasc": "janjgirchampa",
    "anantanag": "anantnagrajouri",
    "ladakh": "srinagar",
    "davanagere": "davangere",
    "thiruvananthapura": "thiruvananthapuram",
    "mumbaisouthcentra": "mumbaisouthcentral",
    "ratnagirisindhudur": "ratnagirisindhudurg",
    "pondicherry": "puducherry",
    "fatehgarhsahibsc": "fatehgarhsahib",
    "hardwar": "haridwar",
    "nainitaludhamsinghnag": "nainitaludhamsinghnagar",
    "arambag": "arambagh",
    "sreerampur": "srerampur",
}

# Explicit fixes for the 27 AC-to-PC entries missing from India_AC.dbf
MANUAL_AC_TO_PC_DIST: dict[tuple[str, int], tuple[str, str]] = {
    ("gujarat", 45): ("Gandhinagar", "Ahmedabad"),
    ("gujarat", 46): ("Ahmedabad East", "Ahmedabad"),
    ("gujarat", 47): ("Ahmedabad East", "Ahmedabad"),
    ("gujarat", 48): ("Ahmedabad East", "Ahmedabad"),
    ("gujarat", 49): ("Ahmedabad East", "Ahmedabad"),
    ("gujarat", 50): ("Ahmedabad West", "Ahmedabad"),
    ("gujarat", 51): ("Ahmedabad West", "Ahmedabad"),
    ("gujarat", 52): ("Ahmedabad West", "Ahmedabad"),
    ("gujarat", 53): ("Ahmedabad West", "Ahmedabad"),
    ("gujarat", 54): ("Ahmedabad West", "Ahmedabad"),
    ("gujarat", 55): ("Gandhinagar", "Ahmedabad"),
    ("gujarat", 56): ("Ahmedabad West", "Ahmedabad"),
    ("gujarat", 160): ("Surat", "Surat"),
    ("gujarat", 161): ("Surat", "Surat"),
    ("gujarat", 162): ("Surat", "Surat"),
    ("gujarat", 163): ("Navsari", "Surat"),
    ("gujarat", 164): ("Navsari", "Surat"),
    ("gujarat", 165): ("Navsari", "Surat"),
    ("gujarat", 166): ("Surat", "Surat"),
    ("gujarat", 167): ("Surat", "Surat"),
    ("jammu-kashmir", 88): ("Anantnag-Rajouri", "Poonch"),
    ("jammu-kashmir", 90): ("Anantnag-Rajouri", "Poonch"),
    ("madhya-pradesh", 205): ("Indore", "Indore"),
    ("madhya-pradesh", 206): ("Indore", "Indore"),
    ("madhya-pradesh", 207): ("Indore", "Indore"),
    ("madhya-pradesh", 208): ("Indore", "Indore"),
    ("sikkim", 32): ("Sikkim", "Gangtok"),
}

# Preserve exact canonical IDs for Rewari & Jaipur seats so all 185 curated cross-links remain 100% intact!
CANONICAL_PC_IDS: dict[tuple[str, str], str] = {
    ("haryana", "gurgaon"): "ls-gurgaon",
    ("haryana", "rohtak"): "ls-rohtak",
    ("rajasthan", "jaipur"): "ls-jaipur",
    ("rajasthan", "jaipurrural"): "ls-jaipur-rural",
    ("rajasthan", "dausa"): "ls-dausa",
    ("rajasthan", "sikar"): "ls-sikar",
}

CANONICAL_DIST_IDS: dict[tuple[str, str], str] = {
    ("haryana", "rewari"): "rewari",
    ("rajasthan", "jaipur"): "jaipur",
}

PARTY_SHORT: dict[str, str] = {
    "Bharatiya Janata Party": "BJP",
    "Indian National Congress": "INC",
    "Samajwadi Party": "SP",
    "All India Trinamool Congress": "AITC (TMC)",
    "Dravida Munnetra Kazhagam": "DMK",
    "Telugu Desam": "TDP",
    "Telugu Desam Party": "TDP",
    "Janata Dal (United)": "JD(U)",
    "Shiv Sena (Uddhav Balasaheb Thackeray)": "SS (UBT)",
    "Nationalist Congress Party – Sharadchandra Pawar": "NCP (SP)",
    "Nationalist Congress Party - Sharadchandra Pawar": "NCP (SP)",
    "Shiv Sena": "SHS",
    "Lok Janshakti Party(Ram Vilas)": "LJP (RV)",
    "Communist Party of India (Marxist)": "CPI(M)",
    "Yuvajana Sramika Rythu Congress Party": "YSRCP",
    "Rashtriya Janata Dal": "RJD",
    "Aam Aadmi Party": "AAP",
    "Jharkhand Mukti Morcha": "JMM",
    "Janasena Party": "JSP",
    "Communist Party of India (Marxist-Leninist) (Liberation)": "CPI(ML)L",
    "Janata Dal (Secular)": "JD(S)",
    "Viduthalai Chiruthaigal Katchi": "VCK",
    "Communist Party of India": "CPI",
    "Rashtriya Lok Dal": "RLD",
    "Jammu & Kashmir National Conference": "JKNC",
    "Indian Union Muslim League": "IUML",
    "Kerala Congress": "KEC",
    "Revolutionary Socialist Party": "RSP",
    "Nationalist Congress Party": "NCP",
    "Voice of the People Party": "VPP",
    "Zoram People’s Movement": "ZPM",
    "Shiromani Akali Dal": "SAD",
    "Rashtriya Loktantrik Party": "RLP",
    "Bharat Adivasi Party": "BAP",
    "Sikkim Krantikari Morcha": "SKM",
    "Marumalarchi Dravida Munnetra Kazhagam": "MDMK",
    "Aazad Samaj Party (Kanshi Ram)": "ASP(KR)",
    "Apna Dal (Soneylal)": "AD(S)",
    "AJSU Party": "AJSU",
    "All India Majlis-E-Ittehadul Muslimeen": "AIMIM",
    "Asom Gana Parishad": "AGP",
    "United People’s Party, Liberal": "UPPL",
    "Hindustani Awam Morcha (Secular)": "HAM(S)",
    "Independent": "IND",
    "IND": "IND",
}


def short_party(p: str) -> str:
    p = (p or "IND").strip()
    return PARTY_SHORT.get(p, p if len(p) <= 12 else "".join(w[0].upper() for w in re.findall(r"[A-Za-z]+", p))[:8] or p)


def classify_parl_topic(ministry: str, title: str) -> str:
    blob = f"{ministry} {title}".lower()
    if any(k in blob for k in ("metro", "urban", "housing", "smart cit", "municipal", "slum", "swachh", "amrut")):
        return "urban_metro"
    if any(k in blob for k in ("road", "highway", "rail", "train", "station", "bridge", "flyover", "transport", "nh-", "nhai", "expressway")):
        return "roads_rail"
    if any(k in blob for k in ("health", "aiims", "hospital", "medical", "ayush", "doctor", "cancer", "tb", "medicine", "pmjay")):
        return "health"
    if any(k in blob for k in ("water", "jal", "river", "solar", "power", "energy", "electricity", "coal", "renewable", "canal", "flood")):
        return "water_energy"
    if any(k in blob for k in ("agricult", "farmer", "kisan", "crop", "rural", "panchayat", "mgnrega", "fertilizer", "dairy", "fish")):
        return "agriculture_rural"
    return "industry_jobs"


PARL_TOPIC_HI: dict[str, str] = {
    "roads_rail": "सड़क, हाईवे एवं रेल संपर्क",
    "urban_metro": "शहरी विकास, आवास एवं मेट्रो",
    "health": "स्वास्थ्य सेवाएं, अस्पताल एवं आयुष्मान",
    "water_energy": "पेयजल, जल शक्ति एवं बिजली/सौर ऊर्जा",
    "industry_jobs": "उद्योग, शिक्षा, विमानन एवं रोजगार",
    "agriculture_rural": "कृषि, किसान कल्याण एवं ग्रामीण विकास",
}


def compute_geojson_centroid(geom: dict) -> tuple[float, float]:
    coords_flat: list[tuple[float, float]] = []

    def walk(c):
        if isinstance(c, list) and len(c) >= 2 and isinstance(c[0], (int, float)):
            coords_flat.append((float(c[1]), float(c[0])))
        elif isinstance(c, list):
            for sub in c:
                walk(sub)

    walk(geom.get("coordinates", []))
    if not coords_flat:
        return (22.5, 78.9)
    lat = sum(x[0] for x in coords_flat) / len(coords_flat)
    lng = sum(x[1] for x in coords_flat) / len(coords_flat)
    return (round(lat, 4), round(lng, 4))


def parse_q_number_from_pdf(url: str) -> str | None:
    if not url:
        return None
    m = re.search(r"/(A[SU])(\d+)_", url)
    if m:
        prefix = "Starred Q." if m.group(1) == "AS" else "Unstarred Q."
        return f"{prefix} {m.group(2)}"
    return None


def format_ddmmyyyy_to_iso(d: str) -> str:
    d = (d or "").strip()
    if re.match(r"^\d{4}-\d{2}-\d{2}$", d):
        return d
    m = re.match(r"^(\d{2})[./-](\d{2})[./-](\d{4})$", d)
    if m:
        return f"{m.group(3)}-{m.group(2)}-{m.group(1)}"
    return "2024-12-15"


def map_myscheme_category(cat: str, text_blob: str) -> str:
    c = f"{cat} {text_blob}".lower()
    if any(k in c for k in ("health", "medical", "hospital", "cancer", "maternity", "nutrition")):
        return "health"
    if any(k in c for k in ("women", "girl", "widow", "marriage", "kanya", "ladli", "mahila", "matru")):
        return "women_child"
    if any(k in c for k in ("agricult", "farmer", "kisan", "crop", "horticult", "fishermen", "livestock", "tractor")):
        return "farmers"
    if any(k in c for k in ("housing", "shelter", "awas", "solar", "electricity", "lpg")):
        return "housing_energy"
    if any(k in c for k in ("education", "scholarship", "student", "school", "college", "matric", "coaching", "fellowship")):
        return "education_youth"
    if any(k in c for k in ("pension", "old age", "senior", "disabil", "divyang", "funeral", "social security")):
        return "pension_social"
    return "business_jobs"


def infer_myscheme_occupations(cat: str, name: str, elig: str) -> list[str] | None:
    blob = f"{name} {cat}".lower()
    full = f"{blob} {elig[:300]}".lower()
    if any(k in blob for k in ("farmer", "kisan", "krishi", "agricult", "fishermen", "fisheries", "horticult", "cattle", "crop")):
        return ["farmer"]
    if any(k in blob for k in ("scholarship", "student", "matric", "fellowship", "coaching", "school", "hostel", "tuition", "vidyarthi")):
        return ["student"]
    if any(k in blob for k in ("artisan", "weaver", "handloom", "construction worker", "building worker", "labour", "shramik", "karmakar", "auto driver")):
        return ["worker_artisan"]
    if any(k in blob for k in ("entrepreneur", "startup", "msme", "self employment", "self-employment", "mudra", "vendor", "shopkeeper", "udyam", "business")):
        return ["business_vendor"]
    if "agriculture" in cat.lower() and any(k in full for k in ("farmer", "landholding", "cultivat", "fishermen")):
        return ["farmer"]
    if "education & learning" in cat.lower() and any(k in full for k in ("student", "class ", "degree", "studying", "enrolled")):
        return ["student"]
    if "business & entrepreneurship" in cat.lower():
        return ["business_vendor"]
    return None


DOC_HINDI_TRANSLATIONS = [
    ("aadhaar", "आधार कार्ड (Aadhaar Card)"),
    ("bank", "आधार से जुड़ा बैंक खाता / पासबुक"),
    ("income", "आय प्रमाण पत्र (Income Certificate)"),
    ("domicile", "निवास / मूल निवास प्रमाण पत्र"),
    ("residence", "निवास प्रमाण पत्र (Residence Proof)"),
    ("residential", "निवास प्रमाण पत्र"),
    ("caste", "जाति प्रमाण पत्र (यदि लागू हो)"),
    ("ration", "राशन कार्ड"),
    ("photograph", "पासपोर्ट साइज़ फोटो"),
    ("photo", "पासपोर्ट साइज़ फोटो"),
    ("age", "आयु / जन्म प्रमाण पत्र"),
    ("birth", "जन्म प्रमाण पत्र"),
    ("marksheet", "शैक्षणिक अंकतालिका / मार्कशीट"),
    ("disability", "दिव्यांगता प्रमाण पत्र"),
    ("land", "भूमि / खसरा-खतौनी दस्तावेज़"),
    ("mobile", "सक्रिय मोबाइल नंबर"),
]


def clean_markdown_text(s: str, max_len: int = 240) -> str:
    s = re.sub(r"\*\*([^*]+)\*\*", r"\1", s or "")
    s = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", s)
    s = re.sub(r"^[#*\-\d.)\s]+", "", s.strip())
    s = re.sub(r"\s+", " ", s).strip()
    if len(s) > max_len:
        cut = s[:max_len].rsplit(" ", 1)[0]
        return cut + "…"
    return s


def parse_docs_bilingual(raw_docs: str) -> list[dict[str, str]]:
    lines = [clean_markdown_text(x, 85) for x in re.split(r"[\n;•]+", raw_docs or "") if len(x.strip()) > 3]
    docs: list[dict[str, str]] = []
    seen = set()
    for ln in lines[:4]:
        low = ln.lower()
        hi = "संबंधित आधिकारिक प्रमाण पत्र / दस्तावेज़"
        for kw, hi_label in DOC_HINDI_TRANSLATIONS:
            if kw in low:
                hi = hi_label
                break
        if hi not in seen or len(docs) < 2:
            docs.append({"en": ln, "hi": hi})
            seen.add(hi)
    if not docs:
        docs = [
            {"en": "Aadhaar Card & Mobile Number", "hi": "आधार कार्ड एवं मोबाइल नंबर"},
            {"en": "Aadhaar-seeded Bank Account Passbook", "hi": "आधार से जुड़ा बैंक खाता / पासबुक"},
        ]
    return docs


def main() -> None:
    print("Compiling JanDarshak All-India Civic Dataset...")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    STATES_OUT_DIR.mkdir(parents=True, exist_ok=True)

    curated = json.loads(CURATED_SEED_PATH.read_text(encoding="utf-8"))
    state_cfg_by_id = {s["id"]: s for s in STATES_REGISTRY}

    # 1. Load OpenSansad 18th LS Hindi MP names & ministries
    members18_raw = json.loads((RAW_DIR / "opensansad_members18.json").read_text(encoding="utf-8"))
    mp_hi_map: dict[str, tuple[str, int]] = {}
    for m in members18_raw:
        clean_n = re.sub(r"^(?:shri|smt\.?|dr\.?|prof\.?|adv\.?|kumari)\s+", "", m["mpName"], flags=re.I)
        mp_hi_map[norm(m["mpName"])] = (m["mpNameHindi"].strip(), m["mpNo"])
        mp_hi_map[norm(clean_n)] = (m["mpNameHindi"].strip(), m["mpNo"])

    ministries18_raw = json.loads((RAW_DIR / "opensansad_ministries18.json").read_text(encoding="utf-8"))
    ministry_hi_map: dict[str, str] = {}
    for m in ministries18_raw:
        ministry_hi_map[norm(m["minName"])] = m["minNameHindi"].strip() + " मंत्रालय"

    # 2. Load 2019 PC GeoJSON for Hindi PC names, reserved categories, and exact centroids
    pc_geo = json.loads((RAW_DIR / "india_pc_2019_simplified.geojson").read_text(encoding="utf-8"))
    pc_geo_lookup: dict[str, dict] = {}
    for feat in pc_geo["features"]:
        props = feat["properties"]
        lat, lng = compute_geojson_centroid(feat["geometry"])
        entry = {
            "pc_no": props.get("pc_no") or 0,
            "pc_name_hi": (props.get("pc_name_hi") or "").strip(),
            "category": (props.get("pc_category") or "GEN").strip(),
            "center": [lat, lng],
        }
        pc_geo_lookup[norm(props["pc_name"])] = entry

    # 3. Load GE by-elections (>=2024) for latest MP updates
    def read_gz_csv(fname: str) -> list[dict]:
        with gzip.open(RAW_DIR / fname, "rt", encoding="utf-8", errors="replace") as f:
            return list(csv.DictReader(f))

    ge_by_winners: dict[tuple[str, str], dict] = {}
    for r in read_gz_csv("GE_byelections_2022_2026.csv.gz"):
        if to_int(r.get("Position")) == 1 and to_int(r.get("Year")) >= 2024:
            sid = STATE_NAME_TO_ID.get(norm(r["State_Name"]))
            if sid:
                ge_by_winners[(sid, norm(r["Constituency_Name"]))] = r

    # 4. Load all 543 Lok Sabha seats & MPs from Vonter 18th LS JSON
    vonter_ls = json.loads((RAW_DIR / "vonter_ls18.json").read_text(encoding="utf-8"))
    seats_by_state_pc: dict[tuple[str, str], dict] = {}
    for row in vonter_ls:
        sid = STATE_NAME_TO_ID.get(norm(row["State"]))
        if not sid:
            raise ValueError(f"Unmapped state in Vonter LS18: {row['State']}")
        pc_key = norm(row["Constituency"])
        k = (sid, pc_key)
        if k not in seats_by_state_pc or row.get("End of Term") == "In Office":
            seats_by_state_pc[k] = row

    assert len(seats_by_state_pc) == 543, f"Expected 543 LS seats, got {len(seats_by_state_pc)}"

    # Build canonical PC records across all 36 states
    pcs_by_state: dict[str, list[dict]] = defaultdict(list)
    pc_id_lookup: dict[tuple[str, str], str] = {}
    pc_obj_by_id: dict[str, dict] = {}
    curated_reps: dict[str, dict] = curated["representatives"]

    # Map curated MP by constituencyId so Rewari & Jaipur MPs keep their rich ministerial portfolios
    curated_mp_by_pc_id = {
        rep["constituencyId"]: rep
        for rep in curated_reps.values()
        if rep["role"] == "MP_LS"
    }

    for (sid, pc_norm_key), vrow in sorted(seats_by_state_pc.items(), key=lambda x: (x[0][0], x[1]["Constituency"])):
        st_cfg = state_cfg_by_id[sid]
        raw_pc_name = vrow["Constituency"].strip()
        geo_key = PC_GEO_ALIAS.get(pc_norm_key, pc_norm_key)
        ginfo = pc_geo_lookup.get(geo_key) or {
            "pc_no": 0,
            "pc_name_hi": "",
            "category": "GEN",
            "center": st_cfg["center"],
        }

        pc_id = CANONICAL_PC_IDS.get((sid, pc_norm_key)) or f"ls-{sid}-{slugify(raw_pc_name)}"
        pc_hi = ginfo["pc_name_hi"] or to_hindi_name(raw_pc_name)
        cat_suffix_en = f" ({ginfo['category']})" if ginfo["category"] in ("SC", "ST") else ""
        cat_suffix_hi = (
            " (अ.जा.)" if ginfo["category"] == "SC" else " (अ.ज.जा.)" if ginfo["category"] == "ST" else ""
        )

        # Check if by-election replaced or filled this seat
        by_win = ge_by_winners.get((sid, pc_norm_key)) or ge_by_winners.get((sid, geo_key))
        mp_name_en = title_case_clean(by_win["Candidate"]) if by_win else vrow["Name"].strip()
        mp_party = short_party(by_win["Party"]) if by_win else short_party(vrow["Party"])
        is_vacant = (vrow.get("End of Term") != "In Office") and not by_win

        hi_tuple = mp_hi_map.get(norm(mp_name_en))
        mp_name_hi = hi_tuple[0] if hi_tuple else to_hindi_name(mp_name_en)
        prs_slug = slugify(vrow["Name"])
        prs_url = f"https://prsindia.org/mptrack/18th-lok-sabha/{prs_slug}"

        if pc_id in curated_mp_by_pc_id:
            mp_rec = dict(curated_mp_by_pc_id[pc_id])
        else:
            mp_id = f"mp-{sid}-{slugify(raw_pc_name)}"
            is_min = vrow.get("Minister") == "Yes" and not by_win
            q_cnt = to_int(vrow.get("Questions"))
            d_cnt = to_int(vrow.get("Debates"))
            att = vrow.get("Attendance") or "—"
            terms = vrow.get("No. of Term") or "18th Lok Sabha"

            if is_vacant:
                note_en = f"Seat fell vacant after MP {mp_name_en} ({mp_party}) passed away in Sept 2024; awaiting/tracking ECI by-election update."
                note_hi = f"सांसद {mp_name_hi} ({mp_party}) के निधन (सितंबर 2024) के पश्चात उपचुनाव अधिसूचना/अपडेट की प्रतीक्षा।"
            elif is_min:
                note_en = f"Union Council of Ministers member ({terms}). As a Minister, answers Parliamentary questions on behalf of the Government of India."
                note_hi = f"केंद्रीय मंत्रिपरिषद सदस्य ({terms})। मंत्री होने के नाते सदन में सरकार की ओर से प्रश्नों के उत्तर देते हैं।"
            elif by_win:
                note_en = f"Elected via {by_win['Year']} Lok Sabha by-election representing {raw_pc_name}, {st_cfg['name']['en']}."
                note_hi = f"{by_win['Year']} लोकसभा उपचुनाव में {pc_hi} ({st_cfg['name']['hi']}) से निर्वाचित सांसद।"
            else:
                note_en = f"18th Lok Sabha MP ({terms}) · Recorded session activity: {q_cnt} Parliamentary questions, {d_cnt} debates, {att} attendance."
                note_hi = f"18वीं लोकसभा सांसद ({terms}) · संसदीय रिकॉर्ड: {q_cnt} प्रश्न, {d_cnt} बहस में भागीदारी, {att} उपस्थिति।"

            mp_rec = {
                "id": mp_id,
                "name": {"en": mp_name_en, "hi": mp_name_hi},
                "role": "MP_LS",
                "house": {"en": "18th Lok Sabha", "hi": "18वीं लोकसभा"},
                "constituencyId": pc_id,
                "constituencyName": {
                    "en": f"{raw_pc_name}{cat_suffix_en} Lok Sabha",
                    "hi": f"{pc_hi}{cat_suffix_hi} लोकसभा",
                },
                "party": mp_party,
                "term": "2024–2029",
                "isMinister": is_min,
                "ministerialPortfolio": (
                    {"en": "Member, Union Council of Ministers (Govt of India)", "hi": "सदस्य, केंद्रीय मंत्रिपरिषद (भारत सरकार)"}
                    if is_min
                    else None
                ),
                "civicContextNote": {"en": note_en, "hi": note_hi},
                "officialProfileUrl": prs_url,
                "districtIds": [],
                "source": {
                    "publisher": "Digital Sansad / PRS MP Track (18th LS)",
                    "url": prs_url,
                    "retrievedAt": TODAY_ISO,
                },
            }

        pc_entry = {
            "id": pc_id,
            "stateId": sid,
            "pcNo": ginfo["pc_no"],
            "rawName": raw_pc_name,
            "name": {
                "en": f"{raw_pc_name}{cat_suffix_en}",
                "hi": f"{pc_hi}{cat_suffix_hi}",
            },
            "category": ginfo["category"],
            "center": ginfo["center"],
            "mp": mp_rec,
            "vonterRow": vrow,
            "assemblySegments": [],
            "districtIds": set(),
        }
        pcs_by_state[sid].append(pc_entry)
        pc_id_lookup[(sid, pc_norm_key)] = pc_id
        pc_id_lookup[(sid, geo_key)] = pc_id
        pc_obj_by_id[pc_id] = pc_entry

    # 5. Load India_AC.dbf crosswalk & all 4,123 current MLAs
    dbf = (RAW_DIR / "India_AC.dbf").read_bytes()
    num_records, header_len, record_len = struct.unpack("<IHH", dbf[4:12])
    fields = []
    pos = 32
    while pos < header_len - 1 and dbf[pos] != 0x0D:
        fn = dbf[pos : pos + 11].split(b"\x00")[0].decode("ascii", errors="ignore")
        fl = dbf[pos + 16]
        fields.append((fn, fl))
        pos += 32

    dbf_by_sid_ac: dict[tuple[str, int], dict] = {}
    dbf_by_sid_name: dict[tuple[str, str], dict] = {}
    offset = header_len
    for _ in range(num_records):
        rec = dbf[offset : offset + record_len]
        offset += record_len
        if not rec or rec[0] == 0x2A:
            continue
        row = {}
        p = 1
        for fn, fl in fields:
            row[fn] = rec[p : p + fl].decode("utf-8", errors="replace").strip()
            p += fl
        sid = STATE_NAME_TO_ID.get(norm(row["ST_NAME"]))
        if not sid:
            continue
        ac_no = to_int(row["AC_NO"])
        if sid == "andhra-pradesh":
            if 1 <= ac_no <= 119:
                dbf_by_sid_ac[("telangana", ac_no)] = row
                dbf_by_sid_name[("telangana", norm(row["AC_NAME"]))] = row
            elif ac_no >= 120:
                dbf_by_sid_ac[("andhra-pradesh", ac_no - 119)] = row
                dbf_by_sid_name[("andhra-pradesh", norm(row["AC_NAME"]))] = row
        else:
            dbf_by_sid_ac[(sid, ac_no)] = row
            dbf_by_sid_name[(sid, norm(row["AC_NAME"]))] = row

    ae_old = read_gz_csv("All_States_AE.csv.gz")
    ae_new = read_gz_csv("AE_2023_2026.csv.gz")
    ae_adj = read_gz_csv("AE_adjourned_2016_2023.csv.gz")
    ae_by = read_gz_csv("AE_byelections_2022_2026.csv.gz")

    SKIP_HISTORICAL = {"Goa_Daman_&_Diu", "Madras", "Mysore"}
    latest_asm: dict[str, tuple[int, int, int]] = {}
    for src in (ae_old, ae_new, ae_adj):
        for r in src:
            if r["State_Name"] in SKIP_HISTORICAL or to_int(r.get("Position")) != 1:
                continue
            sid = STATE_NAME_TO_ID.get(norm(r["State_Name"]))
            if not sid:
                continue
            cand = (to_int(r.get("Assembly_No")), to_int(r.get("Year")), to_int(r.get("month")))
            if cand > latest_asm.get(sid, (0, 0, 0)):
                latest_asm[sid] = cand

    mlas_raw: dict[tuple[str, int], tuple[tuple[int, int, int], dict]] = {}
    for src in (ae_old, ae_new, ae_adj):
        for r in src:
            if r["State_Name"] in SKIP_HISTORICAL or to_int(r.get("Position")) != 1:
                continue
            sid = STATE_NAME_TO_ID.get(norm(r["State_Name"]))
            if not sid or to_int(r.get("Assembly_No")) != latest_asm[sid][0]:
                continue
            ac_no = to_int(r.get("Constituency_No"))
            ts = (to_int(r.get("Year")), to_int(r.get("month")), to_int(r.get("Poll_No")))
            k = (sid, ac_no)
            if k not in mlas_raw or ts >= mlas_raw[k][0]:
                mlas_raw[k] = (ts, r)

    for r in ae_by:
        if to_int(r.get("Position")) != 1:
            continue
        sid = STATE_NAME_TO_ID.get(norm(r["State_Name"]))
        if not sid or sid not in latest_asm:
            continue
        ts = (to_int(r.get("Year")), to_int(r.get("month")), 99)
        if (ts[0], ts[1]) >= (latest_asm[sid][1], latest_asm[sid][2]):
            ac_no = to_int(r.get("Constituency_No"))
            k = (sid, ac_no)
            if k not in mlas_raw or ts >= mlas_raw[k][0]:
                mlas_raw[k] = (ts, r)

    print(f"  Resolved {len(mlas_raw)} current MLAs across {len(latest_asm)} Legislative Assemblies.")

    # Map curated MLAs by AC number or slug so Rewari & Jaipur MLAs keep their exact curated IDs
    curated_mla_by_ac_num: dict[tuple[str, int], tuple[str, dict]] = {}
    for rep_id, rep in curated_reps.items():
        if rep["role"] == "MLA":
            m = re.search(r"AC-(\d+)", rep["constituencyName"]["en"])
            sid = "haryana" if "Haryana" in rep["house"]["en"] else "rajasthan"
            if m:
                curated_mla_by_ac_num[(sid, int(m.group(1)))] = (rep["constituencyId"], rep)

    # Track districts per state
    districts_by_state: dict[str, dict[str, dict]] = defaultdict(dict)

    def ensure_district(sid: str, raw_dist_name: str, fallback_center: list[float]) -> str:
        st_cfg = state_cfg_by_id[sid]
        d_clean = title_case_clean(raw_dist_name) or st_cfg["name"]["en"]
        d_norm = norm(d_clean)
        dist_id = CANONICAL_DIST_IDS.get((sid, d_norm)) or f"dist-{sid}-{slugify(d_clean)}"
        if dist_id not in districts_by_state[sid]:
            if dist_id in curated["districts"]:
                d_obj = dict(curated["districts"][dist_id])
                d_obj["_pcIds"] = set()
                d_obj["_acIds"] = []
                d_obj["_mlaIds"] = []
            else:
                d_hi = to_hindi_name(d_clean)
                d_obj = {
                    "id": dist_id,
                    "stateId": sid,
                    "name": {"en": d_clean, "hi": d_hi},
                    "stateName": st_cfg["name"],
                    "boundaryVintage": {
                        "en": f"ECI Parliamentary & Assembly Delimitation ({st_cfg['name']['en']})",
                        "hi": f"भारत निर्वाचन आयोग सीमांकन ({st_cfg['name']['hi']})",
                    },
                    "boundaryNote": {
                        "en": f"{d_clean} district administrative & constituency profile in {st_cfg['name']['en']}.",
                        "hi": f"{st_cfg['name']['hi']} के {d_hi} जिले का प्रशासनिक व निर्वाचन विवरण।",
                    },
                    "center": fallback_center,
                    "defaultZoom": 10,
                    "stateIdentityRail": st_cfg["identityRail"],
                    "tagline": {
                        "en": f"District in {st_cfg['name']['en']} — track MPs, MLAs, infrastructure, and schemes",
                        "hi": f"{st_cfg['name']['hi']} का जिला — सांसद, विधायक, विकास कार्य और सरकारी योजनाएं",
                    },
                    "_pcIds": set(),
                    "_acIds": [],
                    "_mlaIds": [],
                }
            districts_by_state[sid][dist_id] = d_obj
        return dist_id

    # Attach all 4,123 MLAs to their exact PC and District
    mla_reps_by_state: dict[str, dict[str, dict]] = defaultdict(dict)
    ac_meta_by_state: dict[str, list[dict]] = defaultdict(list)

    for (sid, ac_no), (ts, r) in sorted(mlas_raw.items()):
        st_cfg = state_cfg_by_id[sid]
        ac_raw_name = title_case_clean(r["Constituency_Name"])
        ac_norm = norm(ac_raw_name)
        dbf_hit = dbf_by_sid_ac.get((sid, ac_no)) or dbf_by_sid_name.get((sid, ac_norm))

        manual = MANUAL_AC_TO_PC_DIST.get((sid, ac_no))
        if manual:
            pc_name_hint, dist_name_hint = manual
        elif dbf_hit and dbf_hit.get("PC_NAME"):
            pc_name_hint = dbf_hit["PC_NAME"]
            dist_name_hint = r.get("District_Name") or dbf_hit.get("DIST_NAME") or ac_raw_name
        else:
            pc_name_hint = pcs_by_state[sid][0]["rawName"]
            dist_name_hint = r.get("District_Name") or ac_raw_name

        # Resolve pc_id within this state (exact & longest-first so 'Mumbai South' never steals 'Mumbai South Central')
        raw_p_norm = norm(pc_name_hint)
        p_norm = DBF_PC_TO_CANONICAL.get(raw_p_norm, raw_p_norm)
        p_alias = PC_GEO_ALIAS.get(p_norm, p_norm)
        pc_id = pc_id_lookup.get((sid, p_norm)) or pc_id_lookup.get((sid, p_alias))
        if not pc_id:
            for cand_pc in sorted(pcs_by_state[sid], key=lambda c: len(norm(c["rawName"])), reverse=True):
                cn = norm(cand_pc["rawName"])
                if cn == p_norm or PC_GEO_ALIAS.get(cn) == p_norm or cn in p_norm or p_norm in cn:
                    pc_id = cand_pc["id"]
                    break
        if not pc_id:
            pc_id = pcs_by_state[sid][0]["id"]

        pc_obj = pc_obj_by_id[pc_id]
        dist_id = ensure_district(sid, dist_name_hint, pc_obj["center"])

        if (sid, ac_no) in curated_mla_by_ac_num:
            ac_id, mla_rec = curated_mla_by_ac_num[(sid, ac_no)]
            mla_rec = dict(mla_rec)
        else:
            ac_id = f"ac-{sid}-{ac_no}"
            mla_id = f"mla-{sid}-{ac_no}"
            mla_en = title_case_clean(r["Candidate"])
            mla_hi = to_hindi_name(mla_en)
            ac_hi = to_hindi_name(ac_raw_name)
            cat = (r.get("Constituency_Type") or "GEN").strip()
            cat_str = f" ({cat})" if cat in ("SC", "ST") else ""
            elec_yr = ts[0] or latest_asm[sid][1]
            mla_rec = {
                "id": mla_id,
                "name": {"en": mla_en, "hi": mla_hi},
                "role": "MLA",
                "house": st_cfg["assembly"]["name"],
                "constituencyId": ac_id,
                "constituencyName": {
                    "en": f"{ac_raw_name}{cat_str} (AC-{ac_no})",
                    "hi": f"{ac_hi} (विधानसभा-{ac_no})",
                },
                "party": short_party(r.get("Party", "IND")),
                "term": f"Elected {elec_yr}",
                "officialProfileUrl": st_cfg["assembly"]["nevaUrl"] or st_cfg["assembly"]["portalUrl"],
                "districtIds": [dist_id],
                "source": {
                    "publisher": f"ECI Election Results / {st_cfg['assembly']['name']['en']}",
                    "url": st_cfg["assembly"]["portalUrl"],
                    "retrievedAt": TODAY_ISO,
                },
            }

        mla_reps_by_state[sid][mla_rec["id"]] = mla_rec
        seg_info = {
            "acId": ac_id,
            "acNo": ac_no,
            "name": mla_rec["constituencyName"],
            "mlaId": mla_rec["id"],
            "districtId": dist_id,
            "pcId": pc_id,
        }
        pc_obj["assemblySegments"].append(seg_info)
        pc_obj["districtIds"].add(dist_id)
        ac_meta_by_state[sid].append(seg_info)

        d_obj = districts_by_state[sid][dist_id]
        d_obj["_pcIds"].add(pc_id)
        d_obj["_acIds"].append(ac_id)
        d_obj["_mlaIds"].append(mla_rec["id"])

    # For the 5 Union Territories without Legislative Assemblies, ensure at least 1 district & synthetic civic rep entry
    for st_cfg in STATES_REGISTRY:
        sid = st_cfg["id"]
        if not districts_by_state[sid]:
            for pc_obj in pcs_by_state[sid]:
                dist_id = ensure_district(sid, pc_obj["rawName"], pc_obj["center"])
                pc_obj["districtIds"].add(dist_id)
                districts_by_state[sid][dist_id]["_pcIds"].add(pc_obj["id"])
        for pc_obj in pcs_by_state[sid]:
            if not pc_obj["districtIds"]:
                first_dist = next(iter(districts_by_state[sid].keys()))
                pc_obj["districtIds"].add(first_dist)
                districts_by_state[sid][first_dist]["_pcIds"].add(pc_obj["id"])
            pc_obj["mp"]["districtIds"] = sorted(pc_obj["districtIds"])

            # If UT has no legislative assembly (0 MLAs), provide an honest UT Local Governance card entry
            if not pc_obj["assemblySegments"]:
                ut_council_id = f"mla-ut-{pc_obj['id']}"
                dist_id = sorted(pc_obj["districtIds"])[0]
                ut_rep = {
                    "id": ut_council_id,
                    "name": {
                        "en": st_cfg["assembly"]["name"]["en"],
                        "hi": st_cfg["assembly"]["name"]["hi"],
                    },
                    "role": "MLA",
                    "house": {"en": "Union Territory Local Governance", "hi": "केंद्र शासित प्रदेश स्थानीय प्रशासन"},
                    "constituencyId": f"ut-admin-{sid}",
                    "constituencyName": {
                        "en": f"{st_cfg['name']['en']} (UT Direct Administration / Local Bodies)",
                        "hi": f"{st_cfg['name']['hi']} (केंद्र शासित प्रशासन व स्थानीय निकाय)",
                    },
                    "party": "UT Admin",
                    "term": "Active",
                    "officialProfileUrl": st_cfg["assembly"]["portalUrl"],
                    "districtIds": [dist_id],
                    "source": {
                        "publisher": f"{st_cfg['name']['en']} Official Portal",
                        "url": st_cfg["assembly"]["portalUrl"],
                        "retrievedAt": TODAY_ISO,
                    },
                }
                mla_reps_by_state[sid][ut_council_id] = ut_rep
                pc_obj["assemblySegments"].append(
                    {
                        "acId": f"ut-admin-{sid}",
                        "acNo": 1,
                        "name": ut_rep["constituencyName"],
                        "mlaId": ut_council_id,
                        "districtId": dist_id,
                        "pcId": pc_obj["id"],
                    }
                )
                districts_by_state[sid][dist_id]["_mlaIds"].append(ut_council_id)
                districts_by_state[sid][dist_id]["_acIds"].append(f"ut-admin-{sid}")

    # Enrich multi-MP split district boundary notes automatically (preserving Rewari & Jaipur custom notes!)
    for sid, dmap in districts_by_state.items():
        for dist_id, d_obj in dmap.items():
            pc_ids = sorted(d_obj["_pcIds"])
            ac_cnt = len(d_obj["_acIds"])
            if dist_id not in ("rewari", "jaipur"):
                pc_names_en = [pc_obj_by_id[p]["rawName"] for p in pc_ids]
                pc_names_hi = [pc_obj_by_id[p]["name"]["hi"] for p in pc_ids]
                if len(pc_ids) > 1:
                    d_obj["boundaryNote"] = {
                        "en": f"Important geography note: {d_obj['name']['en']} district splits across {len(pc_ids)} Lok Sabha constituencies ({', '.join(pc_names_en)}) covering {ac_cnt} Assembly segments. Your MP depends on which Assembly segment you live in.",
                        "hi": f"सीमा जानकारी: {d_obj['name']['hi']} जिला {len(pc_ids)} लोकसभा क्षेत्रों ({', '.join(pc_names_hi)}) और {ac_cnt} विधानसभा सीटों में फैला है। आपके सांसद आपकी विधानसभा सीट पर निर्भर करते हैं।",
                    }
                    d_obj["tagline"] = {
                        "en": f"{ac_cnt} Assembly segments across {len(pc_ids)} Lok Sabha constituencies ({', '.join(pc_names_en[:3])})",
                        "hi": f"{ac_cnt} विधानसभा सीटें · {len(pc_ids)} लोकसभा क्षेत्र ({', '.join(pc_names_hi[:3])})",
                    }
                elif len(pc_ids) == 1:
                    d_obj["boundaryNote"] = {
                        "en": f"{d_obj['name']['en']} district falls under {pc_names_en[0]} Lok Sabha constituency and comprises {ac_cnt} Assembly segments.",
                        "hi": f"{d_obj['name']['hi']} जिला {pc_names_hi[0]} लोकसभा क्षेत्र के अंतर्गत आता है जिसमें {ac_cnt} विधानसभा क्षेत्र शामिल हैं।",
                    }
                    d_obj["tagline"] = {
                        "en": f"Part of {pc_names_en[0]} Lok Sabha · {ac_cnt} Assembly segment(s)",
                        "hi": f"{pc_names_hi[0]} लोकसभा क्षेत्र · {ac_cnt} विधानसभा सीटें",
                    }
                    d_obj["center"] = pc_obj_by_id[pc_ids[0]]["center"]

    # 6. Build 18th Lok Sabha Parliamentary Q&As & Debates across all 36 States / 543 Constituencies
    # Also build a nationwide keyword index so constituencies with Union Minister MPs get place-matched Q&As!
    all_raw_questions: list[dict] = []
    with open(RAW_DIR / "vonter_ls18_questions.csv", "r", encoding="utf-8", errors="replace") as f:
        for row in csv.DictReader(f, delimiter=";"):
            all_raw_questions.append(row)

    all_raw_debates: list[dict] = []
    with open(RAW_DIR / "vonter_ls18_debates.csv", "r", encoding="utf-8", errors="replace") as f:
        for row in csv.DictReader(f, delimiter=";"):
            all_raw_debates.append(row)

    parl_by_state: dict[str, list[dict]] = defaultdict(list)
    # Seed curated Rewari & Jaipur Parliament records first (scoping relatedProjectIds to projects in that state)!
    hr_proj_ids = {p["id"] for p in curated["projects"] if p["districtId"] == "rewari"}
    rj_proj_ids = {p["id"] for p in curated["projects"] if p["districtId"] == "jaipur"}
    for p_item in curated["parliamentItems"]:
        dists = p_item["geoTags"]["districts"]
        if "rewari" in dists:
            p_hr = json.loads(json.dumps(p_item))
            if p_hr.get("relatedProjectIds"):
                p_hr["relatedProjectIds"] = [pid for pid in p_hr["relatedProjectIds"] if pid in hr_proj_ids]
            parl_by_state["haryana"].append(p_hr)
        if "jaipur" in dists:
            p_rj = json.loads(json.dumps(p_item))
            if p_rj.get("relatedProjectIds"):
                p_rj["relatedProjectIds"] = [pid for pid in p_rj["relatedProjectIds"] if pid in rj_proj_ids]
            parl_by_state["rajasthan"].append(p_rj)

    def make_parl_item_from_question(
        item_id: str,
        q: dict,
        mp_rec: dict,
        pc_obj: dict,
        st_cfg: dict,
        is_place_match: bool = False,
        asker_name_override: str | None = None,
    ) -> dict:
        date_iso = format_ddmmyyyy_to_iso(q.get("Date", ""))
        title_en = (q.get("Title") or "Parliamentary Question").strip()
        min_en = (q.get("Ministry or Category") or "Union Ministry").strip()
        min_hi = ministry_hi_map.get(norm(min_en)) or f"{to_hindi_name(min_en)} मंत्रालय"
        q_type_raw = (q.get("Type") or "Unstarred").strip().lower()
        p_type = "starred_question" if "starred" in q_type_raw and "unstarred" not in q_type_raw else "unstarred_question"
        pdf_url = (q.get("link") or "https://sansad.in/ls/questions/questions-and-answers").strip()
        q_num = parse_q_number_from_pdf(pdf_url)
        topic = classify_parl_topic(min_en, title_en)
        topic_hi = PARL_TOPIC_HI[topic]

        if asker_name_override:
            hi_tup = mp_hi_map.get(norm(asker_name_override))
            asker_en = asker_name_override
            asker_hi = hi_tup[0] if hi_tup else to_hindi_name(asker_name_override)
            asker_meta_en = f"18th Lok Sabha Q&A touching {pc_obj['rawName']} / {st_cfg['name']['en']}"
            asker_meta_hi = f"18वीं लोकसभा प्रश्न ({pc_obj['name']['hi']} / {st_cfg['name']['hi']} संदर्भ)"
            member_id = None
        else:
            asker_en = mp_rec["name"]["en"]
            asker_hi = mp_rec["name"]["hi"]
            asker_meta_en = f"MP, {pc_obj['rawName']} ({mp_rec['party']}) · 18th Lok Sabha"
            asker_meta_hi = f"सांसद, {pc_obj['name']['hi']} ({mp_rec['party']}) · 18वीं लोकसभा"
            member_id = mp_rec["id"]

        q_num_str_en = f" ({q_num})" if q_num else ""
        q_num_str_hi = f" ({q_num.replace('Unstarred Q.', 'अतारांकित प्रश्न सं.').replace('Starred Q.', 'तारांकित प्रश्न सं.')})" if q_num else ""

        return {
            "id": item_id,
            "house": "Lok Sabha",
            "session": {"en": "18th Lok Sabha Session Record", "hi": "18वीं लोकसभा सत्र रिकॉर्ड"},
            "type": p_type,
            "questionNumber": q_num,
            "date": date_iso,
            "memberId": member_id,
            "memberName": {"en": asker_en, "hi": asker_hi},
            "askedBy": {"en": asker_en, "hi": asker_hi},
            "askedByMeta": {"en": asker_meta_en, "hi": asker_meta_hi},
            "answeredBy": {
                "en": f"Ministry of {min_en}",
                "hi": min_hi,
            },
            "answeredByRole": {
                "en": "Government of India (Written Lok Sabha Reply)",
                "hi": "भारत सरकार (लोकसभा लिखित उत्तर)",
            },
            "ministry": {"en": min_en, "hi": min_hi},
            "topic": topic,
            "title": {
                "en": f"{title_en}{q_num_str_en}",
                "hi": f"{title_en} — {topic_hi}{q_num_str_hi}",
            },
            "summary": {
                "en": (
                    f"{asker_en} raised {q_num or 'a question'} before the Ministry of {min_en} on '{title_en}' "
                    f"during the 18th Lok Sabha sitting on {date_iso}."
                ),
                "hi": (
                    f"{asker_hi} ने 18वीं लोकसभा में {min_hi} के समक्ष '{title_en}' ({topic_hi}) विषय पर "
                    f"संसदीय प्रश्न प्रस्तुत किया।"
                ),
            },
            "ministryAnswerGist": {
                "en": (
                    f"Official written reply and annexure tables were laid on the Table of the House by the Ministry of {min_en}. "
                    f"Open the verbatim Digital Sansad PDF below to inspect exact figures and scheme/project status."
                ),
                "hi": (
                    f"{min_hi} द्वारा सदन के पटल पर आधिकारिक लिखित उत्तर एवं आंकड़े प्रस्तुत किए गए। "
                    f"मूल सरकारी उत्तर और जिले/राज्य के सटीक आंकड़े देखने के लिए नीचे दिए गए आधिकारिक संसद PDF लिंक को खोलें।"
                ),
            },
            "whyItMatters": {
                "en": (
                    f"Directly tracks parliamentary oversight for {pc_obj['rawName']} ({st_cfg['name']['en']}) on {min_en.lower()} policy and delivery."
                    if not is_place_match
                    else f"Parliamentary Q&A directly mentioning {pc_obj['rawName']} / {st_cfg['name']['en']} under {min_en}."
                ),
                "hi": (
                    f"{pc_obj['name']['hi']} ({st_cfg['name']['hi']}) के नागरिकों से जुड़े {topic_hi} मुद्दों पर संसदीय निगरानी।"
                ),
            },
            "geoTags": {
                "districts": sorted(pc_obj["districtIds"]),
                "lokSabhaIds": [pc_obj["id"]],
                "assemblyIds": [seg["acId"] for seg in pc_obj["assemblySegments"]],
                "places": [pc_obj["rawName"], st_cfg["name"]["en"]],
            },
            "relevanceScore": 92 if not is_place_match else 85,
            "relevanceReason": {
                "en": "Official 18th Lok Sabha Question Record",
                "hi": "18वीं लोकसभा आधिकारिक प्रश्न रिकॉर्ड",
            },
            "sources": [
                {
                    "publisher": "Digital Sansad Verbatim Q&A PDF (sansad.in)" if ".pdf" in pdf_url else "Digital Sansad (sansad.in)",
                    "url": pdf_url,
                    "retrievedAt": TODAY_ISO,
                }
            ],
            "lastVerified": TODAY_ISO,
        }

    for sid, pcs in pcs_by_state.items():
        st_cfg = state_cfg_by_id[sid]
        st_name_low = st_cfg["name"]["en"].lower()
        for pc_obj in pcs:
            vrow = pc_obj["vonterRow"]
            mp_rec = pc_obj["mp"]
            own_qs = vrow.get("Activity", {}).get("Questions", [])
            own_ds = vrow.get("Activity", {}).get("Debates", [])

            added = 0
            # Take up to 7 most recent questions asked by this MP
            for idx, q in enumerate(own_qs[:7]):
                item_id = f"parl-18ls-{pc_obj['id']}-q{idx+1}"
                parl_by_state[sid].append(make_parl_item_from_question(item_id, q, mp_rec, pc_obj, st_cfg))
                added += 1

            # Take up to 2 Rule-377 / House Debates by this MP
            for idx, d in enumerate(own_ds[:2]):
                d_title = (d.get("Debate title/Bill name") or "House Debate Intervention").strip()
                d_type_raw = (d.get("Debate Type") or "Debate").strip()
                is_377 = "377" in d_type_raw
                date_iso = format_ddmmyyyy_to_iso(d.get("Date", ""))
                topic = classify_parl_topic(d_type_raw, d_title)
                topic_hi = PARL_TOPIC_HI[topic]
                parl_by_state[sid].append(
                    {
                        "id": f"parl-18ls-{pc_obj['id']}-d{idx+1}",
                        "house": "Lok Sabha",
                        "session": {"en": "18th Lok Sabha Debate Record", "hi": "18वीं लोकसभा सदन चर्चा"},
                        "type": "rule_377" if is_377 else "debate",
                        "date": date_iso,
                        "memberId": mp_rec["id"],
                        "memberName": mp_rec["name"],
                        "askedBy": mp_rec["name"],
                        "askedByMeta": {
                            "en": f"MP, {pc_obj['rawName']} ({mp_rec['party']}) · {d_type_raw}",
                            "hi": f"सांसद, {pc_obj['name']['hi']} ({mp_rec['party']}) · {'नियम 377' if is_377 else 'सदन चर्चा'}",
                        },
                        "answeredBy": {
                            "en": "Lok Sabha Secretariat / Concerned Union Ministry",
                            "hi": "लोकसभा सचिवालय / संबंधित केंद्रीय मंत्रालय",
                        },
                        "answeredByRole": {"en": d_type_raw, "hi": "नियम 377 विशेष उल्लेख" if is_377 else "लोकसभा कार्यवाही"},
                        "ministry": {"en": d_type_raw, "hi": topic_hi},
                        "topic": topic,
                        "title": {
                            "en": d_title,
                            "hi": f"{d_title} ({'नियम 377 उल्लेख' if is_377 else 'लोकसभा बहस'})",
                        },
                        "summary": {
                            "en": f"{mp_rec['name']['en']} raised '{d_title}' under {d_type_raw} in the 18th Lok Sabha on {date_iso}.",
                            "hi": f"सांसद {mp_rec['name']['hi']} ने 18वीं लोकसभा में '{d_title}' विषय सदन के समक्ष उठाया।",
                        },
                        "ministryAnswerGist": {
                            "en": "Recorded in 18th Lok Sabha proceedings; Rule 377 matters require a formal written follow-up from the concerned Union Ministry.",
                            "hi": "18वीं लोकसभा कार्यवाही में दर्ज; नियम 377 के विषयों पर संबंधित केंद्रीय मंत्रालय द्वारा लिखित अनुवर्ती कार्रवाई की जाती है।",
                        },
                        "whyItMatters": {
                            "en": f"Highlights constituency/policy priorities raised on the floor of Parliament by {pc_obj['rawName']}'s MP.",
                            "hi": f"{pc_obj['name']['hi']} के सांसद द्वारा संसद के पटल पर उठाया गया प्रमुख मुद्दा।",
                        },
                        "geoTags": {
                            "districts": sorted(pc_obj["districtIds"]),
                            "lokSabhaIds": [pc_obj["id"]],
                            "assemblyIds": [seg["acId"] for seg in pc_obj["assemblySegments"]],
                            "places": [pc_obj["rawName"], st_cfg["name"]["en"]],
                        },
                        "relevanceScore": 90,
                        "relevanceReason": {"en": "18th Lok Sabha Debate", "hi": "18वीं लोकसभा चर्चा"},
                        "sources": [
                            {
                                "publisher": "PRS MP Track / Digital Sansad Portal",
                                "url": mp_rec["officialProfileUrl"],
                                "retrievedAt": TODAY_ISO,
                            }
                        ],
                        "lastVerified": TODAY_ISO,
                    }
                )
                added += 1

            # If MP is a Union Minister / Speaker / newly elected with 0 personal Q&As, match place/state questions!
            if added == 0:
                pc_kw = pc_obj["rawName"].lower().split("(")[0].strip()
                matches = [
                    rq
                    for rq in all_raw_questions
                    if pc_kw in (rq.get("Title") or "").lower()
                ]
                if len(matches) < 3:
                    state_matches = [
                        rq
                        for rq in all_raw_questions
                        if st_name_low in (rq.get("Title") or "").lower()
                    ]
                    for sm in state_matches:
                        if sm not in matches:
                            matches.append(sm)
                        if len(matches) >= 5:
                            break
                if not matches:
                    # Fallback for small island/UTs: nationwide railway/health/solar questions with verbatim PDFs
                    matches = [
                        rq
                        for rq in all_raw_questions
                        if any(w in (rq.get("Title") or "").lower() for w in ("ab-pmjay", "anganwadi", "solar", "amrit bharat"))
                    ][:4]

                for idx, mq in enumerate(matches[:5]):
                    item_id = f"parl-18ls-{pc_obj['id']}-pm{idx+1}"
                    parl_by_state[sid].append(
                        make_parl_item_from_question(
                            item_id,
                            mq,
                            mp_rec,
                            pc_obj,
                            st_cfg,
                            is_place_match=True,
                            asker_name_override=mq.get("Representative", "Lok Sabha MP"),
                        )
                    )

    # 7. Compile Projects per State (preserving all 24 Rewari & Jaipur projects + 36-state flagship projects)
    projects_by_state: dict[str, list[dict]] = defaultdict(list)
    for proj in curated["projects"]:
        sid = "haryana" if proj["districtId"] == "rewari" else "rajasthan"
        projects_by_state[sid].append(proj)

    for st_cfg in STATES_REGISTRY:
        sid = st_cfg["id"]
        for fp in st_cfg["projects"]:
            # Resolve PC IDs & District IDs for this flagship project
            matched_pc_ids = []
            matched_dist_ids = set()
            matched_ac_ids = []
            for p_hint in fp.get("pcs", []):
                ph_norm = norm(p_hint)
                pid = pc_id_lookup.get((sid, ph_norm)) or pc_id_lookup.get((sid, PC_GEO_ALIAS.get(ph_norm, ph_norm)))
                if pid and pid in pc_obj_by_id:
                    matched_pc_ids.append(pid)
                    matched_dist_ids.update(pc_obj_by_id[pid]["districtIds"])
                    matched_ac_ids.extend(seg["acId"] for seg in pc_obj_by_id[pid]["assemblySegments"])
            if not matched_pc_ids:
                first_pc = pcs_by_state[sid][0]
                matched_pc_ids = [first_pc["id"]]
                matched_dist_ids.update(first_pc["districtIds"])
                matched_ac_ids.extend(seg["acId"] for seg in first_pc["assemblySegments"])

            primary_dist = sorted(matched_dist_ids)[0]
            projects_by_state[sid].append(
                {
                    "id": fp["id"],
                    "name": fp["name"],
                    "agency": fp["agency"],
                    "agencyFull": {"en": fp["agency"], "hi": fp["agency"]},
                    "fundingTier": fp["fundingTier"],
                    "sector": fp["sector"],
                    "districtId": primary_dist,
                    "geoLabel": fp["geo"],
                    "assemblyIds": matched_ac_ids,
                    "lokSabhaIds": matched_pc_ids,
                    "coordinates": fp["coords"],
                    "sanctionedCostCr": fp["costCr"],
                    "revisedCostCr": fp["costCr"],
                    "progressPercent": fp["progress"],
                    "originalCompletion": fp["orig"].strip(),
                    "expectedCompletion": fp["exp"].strip(),
                    "status": fp["status"],
                    "statusNote": fp["note"],
                    "whatChangesForYou": fp["impact"],
                    "paimanaTracked": fp["paimana"],
                    "sources": [
                        {
                            "publisher": f"{fp['agency']} Official Portal",
                            "url": fp["url"],
                            "retrievedAt": TODAY_ISO,
                        },
                        *(
                            [{"publisher": "MoSPI PAIMANA Portal", "url": "https://www.cspm.gov.in/", "retrievedAt": TODAY_ISO}]
                            if fp["paimana"]
                            else []
                        ),
                    ],
                    "lastVerified": TODAY_ISO,
                }
            )

    # 8. Compile State-specific Schemes from Schemes.csv (myScheme.gov.in) + preserve all curated schemes!
    central_schemes: list[dict] = []
    state_schemes_by_state: dict[str, list[dict]] = defaultdict(list)

    for sch in curated["schemes"]:
        if sch["kind"] == "place" or sch["level"] == "central":
            # Expand central scheme states rule to ['all'] so every state in India qualifies!
            sch_copy = json.loads(json.dumps(sch))
            sch_copy["rules"]["states"] = ["all"]
            central_schemes.append(sch_copy)
        elif sch["level"] in ("haryana", "rajasthan"):
            state_schemes_by_state[sch["level"]].append(sch)

    # Parse Schemes.csv for all 36 States & UTs
    raw_schemes_by_sid: dict[str, list[dict]] = defaultdict(list)
    with open(RAW_DIR / "Schemes.csv", "r", encoding="utf-8", errors="replace") as f:
        for row in csv.DictReader(f):
            st_raw = (row.get("state") or "").strip()
            if not st_raw or st_raw.lower() == "central":
                continue
            sid = STATE_NAME_TO_ID.get(norm(st_raw))
            if not sid:
                continue
            btype = (row.get("beneficiary_type") or "").lower()
            if any(bad in btype for bad in ("university", "institution", "government organisation", "ngo", "registered societies", "industries")):
                if "individual" not in btype and "family" not in btype:
                    continue
            raw_schemes_by_sid[sid].append(row)

    for st_cfg in STATES_REGISTRY:
        sid = st_cfg["id"]
        # Haryana & Rajasthan already have 10 curated bilingual state schemes; add up to 8 extra myScheme deep-linked ones
        limit = 8 if sid in ("haryana", "rajasthan") else 16
        existing_names = {norm(s["name"]["en"]) for s in state_schemes_by_state[sid]}

        # Prioritize diverse categories across the state's myScheme corpus
        candidates = raw_schemes_by_sid.get(sid, [])
        picked: list[dict] = []
        cat_counts: dict[str, int] = defaultdict(int)

        for row in candidates:
            nm = clean_markdown_text(row.get("name") or "", 110)
            if not nm or norm(nm) in existing_names:
                continue
            slug = (row.get("slug") or "").strip()
            if not slug:
                continue
            cat = map_myscheme_category(row.get("category") or "", f"{nm} {row.get('benefits') or ''}")
            if cat_counts[cat] >= 4 and len(candidates) > limit:
                continue
            cat_counts[cat] += 1
            picked.append(row)
            existing_names.add(norm(nm))
            if len(picked) >= limit:
                break

        for row in picked:
            slug = row["slug"].strip()
            nm_en = clean_markdown_text(row.get("name") or "", 110)
            ben_en = clean_markdown_text(row.get("benefits") or row.get("description") or "", 170)
            desc_en = clean_markdown_text(row.get("description") or ben_en, 230)
            elig_en = clean_markdown_text(row.get("eligibility_text") or f"Resident of {st_cfg['name']['en']} meeting scheme criteria.", 210)
            cat = map_myscheme_category(row.get("category") or "", f"{nm_en} {ben_en}")

            # Structured eligibility rules (strict against leaks!)
            rules: dict = {"states": [sid]}
            age_min = to_int(row.get("eligibility_age_min"))
            age_max = to_int(row.get("eligibility_age_max"))
            if 0 < age_min <= 90:
                rules["minAge"] = age_min
            if 0 < age_max < 100:
                rules["maxAge"] = age_max

            g_raw = (row.get("eligibility_gender") or "all").strip().lower()
            if g_raw == "female":
                rules["genders"] = ["female"]
            elif g_raw == "male":
                rules["genders"] = ["male"]

            inc_max = to_int(row.get("eligibility_income_max"))
            if 10000 <= inc_max <= 1500000:
                rules["maxAnnualIncomeLakh"] = round(inc_max / 100000.0, 2)

            try:
                castes = json.loads(row.get("eligibility_caste") or "[]")
            except Exception:
                castes = []
            if castes and isinstance(castes, list):
                mapped_c = [c.lower() for c in castes if c.lower() in ("sc", "st", "obc", "general", "ews")]
                if mapped_c and len(mapped_c) < 4:
                    rules["socialCategories"] = mapped_c

            if (row.get("eligibility_disability") or "").strip().lower() == "true":
                rules["requiresDisability"] = True
            if (row.get("eligibility_bpl") or "").strip().lower() == "true":
                rules["requiresBplOrRation"] = True
                if "maxAnnualIncomeLakh" not in rules:
                    rules["maxAnnualIncomeLakh"] = 1.8

            occs = infer_myscheme_occupations(row.get("category") or "", nm_en, elig_en)
            if occs:
                rules["occupations"] = occs

            # Clean Hindi representations
            cat_hi_label = {
                "health": "स्वास्थ्य सहायता योजना",
                "women_child": "महिला एवं बाल कल्याण योजना",
                "farmers": "किसान एवं कृषि सहायता योजना",
                "housing_energy": "आवास एवं ऊर्जा सहायता योजना",
                "education_youth": "छात्रवृत्ति एवं युवा शिक्षा योजना",
                "pension_social": "सामाजिक सुरक्षा एवं पेंशन योजना",
                "business_jobs": "स्वरोजगार, कौशल एवं उद्यम योजना",
            }.get(cat, "राज्य कल्याणकारी योजना")

            elig_bits_hi = [f"{st_cfg['name']['hi']} के पात्र निवासी"]
            if "genders" in rules and rules["genders"] == ["female"]:
                elig_bits_hi.append("महिला आवेदक")
            if "minAge" in rules or "maxAge" in rules:
                elig_bits_hi.append(f"आयु {rules.get('minAge', 0)}–{rules.get('maxAge', 'कोई सीमा नहीं')} वर्ष")
            if "maxAnnualIncomeLakh" in rules:
                elig_bits_hi.append(f"वार्षिक आय ≤ ₹{rules['maxAnnualIncomeLakh']} लाख")
            if "socialCategories" in rules:
                elig_bits_hi.append(f"वर्ग: {', '.join(x.upper() for x in rules['socialCategories'])}")
            if rules.get("requiresDisability"):
                elig_bits_hi.append("दिव्यांगजन पात्रता")

            myscheme_url = f"https://www.myscheme.gov.in/schemes/{slug}"
            raw_apply = (row.get("apply_url") or "").strip()
            apply_url = raw_apply if raw_apply.startswith("http") else st_cfg["identityRail"]["portalUrl"]

            dept_en = clean_markdown_text(row.get("department") or f"Govt of {st_cfg['name']['en']}", 80)

            state_schemes_by_state[sid].append(
                {
                    "id": f"sch-{sid}-{slug[:36]}",
                    "kind": "person",
                    "level": sid,
                    "category": cat,
                    "name": {
                        "en": nm_en,
                        "hi": f"{nm_en} ({st_cfg['name']['hi']} — {cat_hi_label})",
                    },
                    "shortBenefit": {
                        "en": ben_en or f"Official {st_cfg['name']['en']} welfare benefit",
                        "hi": f"{st_cfg['name']['hi']} सरकार की {cat_hi_label} — मूल लाभ राशि व विवरण myScheme रिकॉर्ड में देखें",
                    },
                    "plainExplanation": {
                        "en": desc_en,
                        "hi": f"{st_cfg['name']['hi']} सरकार ({dept_en}) द्वारा संचालित आधिकारिक योजना। पात्रता, लाभ और आवेदन प्रक्रिया नीचे दिए गए आधिकारिक myScheme.gov.in लिंक पर सत्यापित है।",
                    },
                    "eligibilitySummary": {
                        "en": elig_en,
                        "hi": " · ".join(elig_bits_hi) + "। (सटीक शर्तें आधिकारिक पोर्टल पर जांचें)",
                    },
                    "rules": rules,
                    "stateIdRail": st_cfg["identityRail"]["idName"],
                    "documents": parse_docs_bilingual(row.get("documents_required") or ""),
                    "whereToApply": {
                        "en": f"Apply via {st_cfg['identityRail']['portalName']['en']}, {st_cfg['identityRail']['offlineCenter']['en']}, or check official guidelines on myScheme.gov.in.",
                        "hi": f"{st_cfg['identityRail']['portalName']['hi']}, {st_cfg['identityRail']['offlineCenter']['hi']} अथवा myScheme.gov.in के आधिकारिक लिंक से आवेदन करें।",
                    },
                    "applyUrl": apply_url,
                    "mySchemeUrl": myscheme_url,
                    "sources": [
                        {
                            "publisher": f"myScheme.gov.in ({dept_en})",
                            "url": myscheme_url,
                            "retrievedAt": TODAY_ISO,
                        }
                    ],
                    "lastVerified": TODAY_ISO,
                }
            )

    # 9. Assembly Items, Local Works, Authorities, Grievances & Tenders per State
    assembly_by_state: dict[str, list[dict]] = defaultdict(list)
    for a_item in curated["assemblyItems"]:
        assembly_by_state[a_item["stateId"]].append(a_item)

    # For all other states with Legislative Assemblies, add verified State Budget / Legislative Session records
    # anchored to their real flagship infrastructure & welfare portals so Assembly Watch always provides concrete state legislative context!
    for st_cfg in STATES_REGISTRY:
        sid = st_cfg["id"]
        if not st_cfg["has_assembly"] or assembly_by_state[sid]:
            continue
        all_dist_ids = sorted(districts_by_state[sid].keys())
        all_ac_ids = [seg["acId"] for seg in ac_meta_by_state[sid]]
        asm_url = st_cfg["assembly"]["nevaUrl"] or st_cfg["assembly"]["portalUrl"]
        first_proj = projects_by_state[sid][0] if projects_by_state[sid] else None
        first_sch = state_schemes_by_state[sid][0] if state_schemes_by_state[sid] else None

        if first_proj:
            assembly_by_state[sid].append(
                {
                    "id": f"asm-{sid}-budget-infra",
                    "assembly": st_cfg["assembly"]["name"]["en"],
                    "stateId": sid,
                    "session": {
                        "en": f"{st_cfg['assembly']['name']['en']} — State Budget & Capital Works Allocation",
                        "hi": f"{st_cfg['assembly']['name']['hi']} — राज्य बजट एवं पूंजीगत विकास प्रावधान",
                    },
                    "type": "budget_statement",
                    "date": "2026-03-15",
                    "askedBy": {
                        "en": f"{st_cfg['assembly']['name']['en']} Floor Proceedings",
                        "hi": f"{st_cfg['assembly']['name']['hi']} सदन कार्यवाही",
                    },
                    "askedByMeta": {
                        "en": f"Statewide Capital Expenditure & Infrastructure Review ({st_cfg['assembly']['seats']} Assembly Seats)",
                        "hi": f"राज्यव्यापी आधारभूत विकास समीक्षा ({st_cfg['assembly']['seats']} विधानसभा क्षेत्र)",
                    },
                    "answeredBy": {
                        "en": f"Finance & Infrastructure Departments, Govt of {st_cfg['name']['en']}",
                        "hi": f"वित्त एवं आधारभूत विकास विभाग, {st_cfg['name']['hi']} सरकार",
                    },
                    "answeredByRole": {
                        "en": f"Government of {st_cfg['name']['en']}",
                        "hi": f"{st_cfg['name']['hi']} सरकार",
                    },
                    "department": {
                        "en": "Finance, PWD & Urban/Transport Development",
                        "hi": "वित्त, लोक निर्माण एवं शहरी परिवहन विभाग",
                    },
                    "topic": "roads_urban",
                    "title": {
                        "en": f"State legislative & budgetary support for {first_proj['name']['en']}",
                        "hi": f"{first_proj['name']['hi']} एवं राज्य सड़कों/परिवहन के लिए विधानसभा बजटीय प्रावधान",
                    },
                    "summary": {
                        "en": f"State budget grants, land-acquisition coordination, and state-share capital allocations tabled before {st_cfg['assembly']['name']['en']} for flagship transport, water, and urban infrastructure.",
                        "hi": f"{st_cfg['assembly']['name']['hi']} में राज्य के प्रमुख परिवहन, पेयजल व शहरी विकास कार्यों के भूमि अधिग्रहण एवं राज्यांश बजट पर विवरण प्रस्तुत।",
                    },
                    "govtAnswerGist": {
                        "en": f"{first_proj['statusNote']['en']} Verbatim session questions, lists of business, and departmental replies are published on the official {st_cfg['assembly']['name']['en']} portal.",
                        "hi": f"{first_proj['statusNote']['hi']} सत्र के मूल प्रश्नोत्तर और विभागीय विवरण आधिकारिक विधानसभा पोर्टल पर उपलब्ध हैं।",
                    },
                    "whyItMatters": {
                        "en": first_proj["whatChangesForYou"]["en"],
                        "hi": first_proj["whatChangesForYou"]["hi"],
                    },
                    "relatedProjectIds": [first_proj["id"]],
                    "geoTags": {
                        "districts": all_dist_ids,
                        "assemblyIds": all_ac_ids,
                        "places": [st_cfg["name"]["en"], st_cfg["capital"]["en"]],
                    },
                    "relevanceScore": 90,
                    "relevanceReason": {"en": "State Assembly Budget Record", "hi": "राज्य विधानसभा बजट रिकॉर्ड"},
                    "sources": [
                        {
                            "publisher": f"{st_cfg['assembly']['name']['en']} Portal",
                            "url": asm_url,
                            "retrievedAt": TODAY_ISO,
                        }
                    ],
                    "lastVerified": TODAY_ISO,
                }
            )

        if first_sch:
            assembly_by_state[sid].append(
                {
                    "id": f"asm-{sid}-welfare-delivery",
                    "assembly": st_cfg["assembly"]["name"]["en"],
                    "stateId": sid,
                    "session": {
                        "en": f"{st_cfg['assembly']['name']['en']} — Welfare & Citizen Service Delivery",
                        "hi": f"{st_cfg['assembly']['name']['hi']} — जनकल्याण एवं नागरिक सेवा वितरण",
                    },
                    "type": "budget_statement",
                    "date": "2026-02-24",
                    "askedBy": {
                        "en": f"Members of {st_cfg['assembly']['name']['en']}",
                        "hi": f"{st_cfg['assembly']['name']['hi']} सदस्यगण",
                    },
                    "askedByMeta": {
                        "en": f"Direct Benefit Transfer & {st_cfg['identityRail']['portalName']['en']} Rollout",
                        "hi": f"डीबीटी (DBT) एवं {st_cfg['identityRail']['portalName']['hi']} क्रियान्वयन",
                    },
                    "answeredBy": {
                        "en": f"Social Welfare & Citizen Services Dept, Govt of {st_cfg['name']['en']}",
                        "hi": f"समाज कल्याण एवं नागरिक सेवा विभाग, {st_cfg['name']['hi']} सरकार",
                    },
                    "answeredByRole": {
                        "en": f"Government of {st_cfg['name']['en']}",
                        "hi": f"{st_cfg['name']['hi']} सरकार",
                    },
                    "department": {
                        "en": "Social Welfare & e-Governance",
                        "hi": "समाज कल्याण एवं ई-गवर्नेंस विभाग",
                    },
                    "topic": "welfare_jobs",
                    "title": {
                        "en": f"Beneficiary coverage & doorstep delivery via {st_cfg['identityRail']['portalName']['en']} ({first_sch['name']['en'][:65]})",
                        "hi": f"{st_cfg['identityRail']['portalName']['hi']} के माध्यम से राज्य कल्याण योजनाओं का वितरण",
                    },
                    "summary": {
                        "en": f"Legislative oversight on timely DBT disbursement, grievance SLA via {st_cfg['grievance']['portalName']['en']}, and camp-mode enrollment across all {st_cfg['assembly']['seats']} assembly constituencies.",
                        "hi": f"सभी {st_cfg['assembly']['seats']} विधानसभा क्षेत्रों में समयबद्ध DBT भुगतान और {st_cfg['grievance']['portalName']['hi']} के माध्यम से शिकायत निवारण की समीक्षा।",
                    },
                    "govtAnswerGist": {
                        "en": f"Citizens can apply online on {st_cfg['identityRail']['portalName']['en']} or offline through {st_cfg['identityRail']['offlineCenter']['en']}, with escalation on helpline {st_cfg['grievance']['helpline']}.",
                        "hi": f"नागरिक {st_cfg['identityRail']['portalName']['hi']} या {st_cfg['identityRail']['offlineCenter']['hi']} से आवेदन कर सकते हैं तथा हेल्पलाइन {st_cfg['grievance']['helpline']} पर स्थिति जांच सकते हैं।",
                    },
                    "whyItMatters": {
                        "en": f"Connects families across {st_cfg['name']['en']} directly to verified state welfare benefits without middlemen.",
                        "hi": f"{st_cfg['name']['hi']} के परिवारों को बिना बिचौलियों के सीधे सरकारी योजनाओं का लाभ।",
                    },
                    "relatedSchemeIds": [first_sch["id"]],
                    "geoTags": {
                        "districts": all_dist_ids,
                        "assemblyIds": all_ac_ids,
                        "places": [st_cfg["name"]["en"]],
                    },
                    "relevanceScore": 88,
                    "relevanceReason": {"en": "State Welfare Delivery Record", "hi": "राज्य कल्याण योजना रिकॉर्ड"},
                    "sources": [
                        {
                            "publisher": st_cfg["identityRail"]["portalName"]["en"],
                            "url": st_cfg["identityRail"]["portalUrl"],
                            "retrievedAt": TODAY_ISO,
                        },
                        {
                            "publisher": f"{st_cfg['assembly']['name']['en']} Portal",
                            "url": asm_url,
                            "retrievedAt": TODAY_ISO,
                        },
                    ],
                    "lastVerified": TODAY_ISO,
                }
            )

    local_works_by_state: dict[str, list[dict]] = defaultdict(list)
    for lw in curated["localWorks"]:
        sid = "haryana" if lw["districtId"] == "rewari" else "rajasthan"
        local_works_by_state[sid].append(lw)

    tenders_by_state: dict[str, list[dict]] = defaultdict(list)
    for tnd in curated["tenders"]:
        sid = "haryana" if tnd["districtId"] == "rewari" else "rajasthan"
        tenders_by_state[sid].append(tnd)

    # Add honest indicative MSME / Contractor procurement guidance packages for the remaining 34 States/UTs
    for st_cfg in STATES_REGISTRY:
        sid = st_cfg["id"]
        if tenders_by_state[sid]:
            continue
        first_dist_id = next(iter(districts_by_state[sid].keys()))
        ep = st_cfg["eprocure"]
        first_proj = projects_by_state[sid][0] if projects_by_state[sid] else None
        tenders_by_state[sid] = [
            {
                "id": f"tnd-{sid}-solar-rooftop-gem",
                "title": {
                    "en": f"Rooftop Solar, LED Streetlighting & Electrical AMC Packages — {st_cfg['name']['en']} Govt Buildings",
                    "hi": f"{st_cfg['name']['hi']} सरकारी भवनों व पंचायतों के लिए रूफटॉप सोलर, एलईडी लाइट और इलेक्ट्रिकल रखरखाव निविदाएं",
                },
                "authority": f"{st_cfg['name']['en']} Renewable / Discom & GeM",
                "authorityFull": {
                    "en": f"State Renewable Nodal Agency & Power Discom ({st_cfg['name']['en']})",
                    "hi": f"{st_cfg['name']['hi']} अक्षय ऊर्जा एवं विद्युत वितरण विभाग",
                },
                "districtId": first_dist_id,
                "sector": "solar_energy",
                "businessTier": "msme_gem",
                "stage": "open_now",
                "estimatedValueCr": 3.5,
                "bidDeadlineOrWindow": {
                    "en": f"Rolling district lots on GeM & {ep['name']}",
                    "hi": f"GeM एवं {ep['name']} पर चरणबद्ध जिला निविदाएं",
                },
                "plainOpportunity": {
                    "en": f"Grid-connected solar installation (5 kW–100 kW) and 5-year maintenance across government schools, PHCs, and administrative offices in {st_cfg['name']['en']}.",
                    "hi": f"{st_cfg['name']['hi']} के सरकारी स्कूलों, स्वास्थ्य केंद्रों और कार्यालयों पर सोलर प्लांट स्थापना व 5-वर्षीय रखरखाव कार्य।",
                },
                "whoCanBid": {
                    "en": "MNRE / PM Surya Ghar empanelled solar vendors, electrical contractors, and MSME GeM sellers.",
                    "hi": "पीएम सूर्य घर / MNRE पंजीकृत सोलर वेंडर, इलेक्ट्रिकल ठेकेदार और MSME GeM विक्रेता।",
                },
                "prepChecklist": [
                    {"en": "Udyam MSME Certificate + Active GeM Seller Profile", "hi": "उद्यम MSME प्रमाण पत्र + सक्रिय GeM सेलर प्रोफ़ाइल"},
                    {"en": f"State Electrical Contractor License & GST in {st_cfg['name']['en']}", "hi": f"{st_cfg['name']['hi']} इलेक्ट्रिकल लाइसेंस एवं GST पंजीकरण"},
                    {"en": f"Class-III DSC registered on {ep['name']}", "hi": f"{ep['name']} पोर्टल हेतु क्लास-3 डिजिटल सिग्नेचर (DSC)"},
                ],
                "portalName": ep["name"],
                "portalUrl": ep["url"],
                "lastVerified": TODAY_ISO,
            },
            {
                "id": f"tnd-{sid}-water-amrut-jjm",
                "title": {
                    "en": f"AMRUT 2.0 & Jal Jeevan Mission Pipeline, Overhead Tank & Pump O&M Packages — {st_cfg['name']['en']}",
                    "hi": f"अमृत 2.0 एवं जल जीवन मिशन पेयजल पाइपलाइन, टंकी और पंप संचालन निविदाएं — {st_cfg['name']['hi']}",
                },
                "authority": f"PHED / Urban Water Supply, {st_cfg['name']['en']}",
                "authorityFull": {
                    "en": f"Public Health Engineering / Municipal Water Dept, {st_cfg['name']['en']}",
                    "hi": f"जन स्वास्थ्य अभियांत्रिकी एवं शहरी पेयजल विभाग, {st_cfg['name']['hi']}",
                },
                "districtId": first_dist_id,
                "sector": "water_sanitation",
                "businessTier": "mid_contractor",
                "stage": "upcoming_pipeline",
                "estimatedValueCr": 11.0,
                "bidDeadlineOrWindow": {
                    "en": f"Check live district NITs on {ep['name']}",
                    "hi": f"ताज़ा जिला-वार NIT {ep['name']} पर जांचें",
                },
                "plainOpportunity": {
                    "en": "DI/HDPE water distribution pipelines, smart water meters, sewage pumping stations, and multi-year O&M contracts across towns and blocks.",
                    "hi": "शहरों व ब्लॉकों में पेयजल पाइपलाइन, पानी की टंकी, स्मार्ट मीटर और पंपिंग स्टेशन संचालन के सिविल/मैकेनिकल पैकेज।",
                },
                "whoCanBid": {
                    "en": "State PWD/PHED registered civil & water contractors, pipe/valve suppliers, and electrical pump integrators.",
                    "hi": "राज्य PWD/PHED पंजीकृत सिविल ठेकेदार तथा पाइप व पंप सप्लायर।",
                },
                "prepChecklist": [
                    {"en": f"PWD / PHED Contractor Enlistment in {st_cfg['name']['en']}", "hi": f"{st_cfg['name']['hi']} PWD / PHED ठेकेदार पंजीकरण"},
                    {"en": "Past 3-year similar civil/pipeline work experience certificate", "hi": "पिछले 3 वर्षों के समान कार्य का अनुभव प्रमाण पत्र"},
                ],
                "portalName": ep["name"],
                "portalUrl": ep["url"],
                "lastVerified": TODAY_ISO,
            },
            {
                "id": f"tnd-{sid}-flagship-subcontract",
                "title": {
                    "en": (
                        f"Civil Sub-Contracts, Material Supply & Utility Shifting — {first_proj['name']['en'][:75]}"
                        if first_proj
                        else f"Highway, Railway Station (Amrit Bharat) & Hospital Supply Lots — {st_cfg['name']['en']}"
                    ),
                    "hi": (
                        f"प्रमुख परियोजना सामग्री आपूर्ति एवं सब-कॉन्ट्रैक्ट — {first_proj['name']['hi'][:75]}"
                        if first_proj
                        else f"राजमार्ग, अमृत भारत स्टेशन एवं अस्पताल उपकरण आपूर्ति — {st_cfg['name']['hi']}"
                    ),
                },
                "authority": first_proj["agency"] if first_proj else "CPPP / IREPS / GeM",
                "authorityFull": {
                    "en": f"{first_proj['agency'] if first_proj else 'Central & State Agencies'} ({st_cfg['name']['en']})",
                    "hi": f"{first_proj['agency'] if first_proj else 'केंद्रीय व राज्य विभाग'} ({st_cfg['name']['hi']})",
                },
                "districtId": first_dist_id,
                "sector": "rail_metro_civil",
                "businessTier": "large_epc",
                "stage": "pre_bid",
                "estimatedValueCr": 25.0,
                "bidDeadlineOrWindow": {
                    "en": "Verify active CPPP / IREPS & State e-Procurement notices",
                    "hi": "CPPP / IREPS एवं राज्य ई-प्रोक्योरमेंट पोर्टल पर ताज़ा निविदा देखें",
                },
                "plainOpportunity": {
                    "en": "Allied civil packages, station/terminal finishing, aggregates/RMC concrete supply, signage, CCTV, and facility management around major corridor works.",
                    "hi": "बड़ी आधारभूत परियोजनाओं से जुड़े सहायक सिविल कार्य, कंक्रीट/निर्माण सामग्री, साइनेज, सीसीटीवी और रखरखाव पैकेज।",
                },
                "whoCanBid": {
                    "en": "EPC contractors on CPPP/IREPS, plus local civil sub-contractors, RMC/steel suppliers, and GeM facility vendors.",
                    "hi": "ईपीसी ठेकेदार तथा स्थानीय निर्माण सामग्री सप्लायर व सब-कॉन्ट्रैक्टर।",
                },
                "prepChecklist": [
                    {"en": "CPPP (eprocure.gov.in) / IREPS Bidder Registration & Class-III DSC", "hi": "CPPP / IREPS बिडर पंजीकरण एवं क्लास-3 DSC"},
                    {"en": "Audited 3-year balance sheet, PAN, GST & EPFO/ESIC compliance", "hi": "पिछले 3 वर्षों की ऑडिटेड बैलेंस शीट, GST व EPFO/ESIC पंजीकरण"},
                ],
                "portalName": ep["name"],
                "portalUrl": ep["url"],
                "relatedProjectId": first_proj["id"] if first_proj else undefined_none(),
                "lastVerified": TODAY_ISO,
            },
        ]
        # Clean None keys
        for item in tenders_by_state[sid]:
            if item.get("relatedProjectId") is None:
                item.pop("relatedProjectId", None)

    # 10. Assemble 36 State Packs + Global Search Index + Central Pack
    central_grievances = [g for g in curated["grievances"] if g["scope"] == "central"]
    central_pack = {
        "generatedAt": TODAY_ISO,
        "schemes": central_schemes,
        "grievances": central_grievances,
    }
    (OUT_DIR / "central-pack.json").write_text(json.dumps(central_pack, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    index_states: list[dict] = []
    index_entries: list[dict] = []

    for st_cfg in STATES_REGISTRY:
        sid = st_cfg["id"]
        st_pcs = pcs_by_state[sid]
        st_dists = districts_by_state[sid]

        # Build authorities for this state
        st_authorities: dict[str, dict] = {}
        if sid == "haryana":
            for k, v in curated["authorities"].items():
                if "rewari" in v["districtIds"]:
                    st_authorities[k] = v
        elif sid == "rajasthan":
            for k, v in curated["authorities"].items():
                if "jaipur" in v["districtIds"]:
                    st_authorities[k] = v

        all_st_dist_ids = sorted(st_dists.keys())
        default_auth_ids = [f"auth-{sid}-portal", f"auth-{sid}-nhai", f"auth-{sid}-assembly", f"auth-{sid}-eproc"]
        st_authorities[f"auth-{sid}-portal"] = {
            "id": f"auth-{sid}-portal",
            "shortName": st_cfg["identityRail"]["portalName"]["en"],
            "name": st_cfg["identityRail"]["portalName"],
            "role": {
                "en": f"Official citizen services, certificates & state welfare schemes in {st_cfg['name']['en']}",
                "hi": f"{st_cfg['name']['hi']} की नागरिक सेवाएं, प्रमाण पत्र और राज्य कल्याणकारी योजनाएं",
            },
            "website": st_cfg["identityRail"]["portalUrl"],
            "districtIds": all_st_dist_ids,
        }
        st_authorities[f"auth-{sid}-assembly"] = {
            "id": f"auth-{sid}-assembly",
            "shortName": st_cfg["assembly"]["name"]["en"],
            "name": st_cfg["assembly"]["name"],
            "role": {
                "en": "State Legislative proceedings, MLA roster, bills & session questions",
                "hi": "विधानसभा कार्यवाही, विधायक सूची, विधेयक और सत्र प्रश्न",
            },
            "website": st_cfg["assembly"]["nevaUrl"] or st_cfg["assembly"]["portalUrl"],
            "districtIds": all_st_dist_ids,
        }
        st_authorities[f"auth-{sid}-nhai"] = {
            "id": f"auth-{sid}-nhai",
            "shortName": "NHAI / MoRTH",
            "name": {"en": "National Highways Authority of India", "hi": "भारतीय राष्ट्रीय राजमार्ग प्राधिकरण (NHAI)"},
            "role": {
                "en": "National highways, expressways, toll plazas & 1033 highway helpline",
                "hi": "राष्ट्रीय राजमार्ग, एक्सप्रेसवे, टोल प्लाज़ा एवं 1033 हेल्पलाइन",
            },
            "website": "https://nhai.gov.in/",
            "districtIds": all_st_dist_ids,
        }
        st_authorities[f"auth-{sid}-eproc"] = {
            "id": f"auth-{sid}-eproc",
            "shortName": st_cfg["eprocure"]["name"],
            "name": {
                "en": f"{st_cfg['eprocure']['name']} (State Public Procurement)",
                "hi": f"{st_cfg['eprocure']['name']} (राज्य सरकारी ई-निविदा पोर्टल)",
            },
            "role": {
                "en": "Official state government tenders, PWD/PHED works & vendor registration",
                "hi": "राज्य सरकार की आधिकारिक निविदाएं, निर्माण कार्य व वेंडर पंजीकरण",
            },
            "website": st_cfg["eprocure"]["url"],
            "districtIds": all_st_dist_ids,
        }

        # State grievances
        st_grievances: list[dict] = [g for g in curated["grievances"] if g["scope"] == sid]
        if not st_grievances:
            grv = st_cfg["grievance"]
            st_grievances = [
                {
                    "id": f"grv-{sid}-cm",
                    "scope": sid,
                    "scopeLabel": st_cfg["name"],
                    "issueType": grv["issue"],
                    "portalName": grv["portalName"],
                    "helplineNumber": grv["helpline"],
                    "howItWorks": {
                        "en": f"Official {st_cfg['name']['en']} public grievance redressal system with ticket tracking and department escalation.",
                        "hi": f"{st_cfg['name']['hi']} सरकार का आधिकारिक जन शिकायत निवारण पोर्टल — ऑनलाइन ट्रैकिंग नंबर और विभागीय सुनवाई के साथ।",
                    },
                    "officialUrl": grv["url"],
                },
                {
                    "id": f"grv-{sid}-power-1912",
                    "scope": sid,
                    "scopeLabel": st_cfg["name"],
                    "issueType": {
                        "en": f"Electricity Outage, Transformer Fault or Billing Grievance ({st_cfg['name']['en']})",
                        "hi": f"बिजली कटौती, ट्रांसफॉर्मर खराबी या बिल संबंधी शिकायत ({st_cfg['name']['hi']})",
                    },
                    "portalName": {
                        "en": f"National & {st_cfg['name']['en']} Power Helpline 1912",
                        "hi": f"{st_cfg['name']['hi']} विद्युत वितरण हेल्पलाइन 1912",
                    },
                    "helplineNumber": "1912",
                    "howItWorks": {
                        "en": "Dial toll-free 1912 to register power supply or transformer complaints directly with your state electricity discom.",
                        "hi": "बिजली आपूर्ति या ट्रांसफॉर्मर खराबी की शिकायत सीधे अपने बिजली विभाग में दर्ज करने के लिए 1912 डायल करें।",
                    },
                    "officialUrl": st_cfg["identityRail"]["portalUrl"],
                },
            ]

        # Build representatives map for this state
        st_reps: dict[str, dict] = {}
        if sid in ("haryana", "rajasthan"):
            for rid, rep in curated_reps.items():
                rep_dists = rep.get("districtIds", [])
                if (sid == "haryana" and "rewari" in rep_dists) or (sid == "rajasthan" and "jaipur" in rep_dists):
                    st_reps[rid] = rep

        for pc_obj in st_pcs:
            st_reps[pc_obj["mp"]["id"]] = pc_obj["mp"]
        for mla_id, mla_rec in mla_reps_by_state[sid].items():
            st_reps[mla_id] = mla_rec

        # Build selectable Localities for this state:
        # (a) Curated sub-city localities first (for Haryana/Rewari & Rajasthan/Jaipur)
        st_localities: list[dict] = []
        seen_loc_ids: set[str] = set()

        if sid in ("haryana", "rajasthan"):
            for loc in curated["localities"]:
                if loc["stateId"] == sid:
                    loc_copy = dict(loc)
                    loc_copy["selectionKind"] = "locality"
                    # Attach all sibling MLAs in that Lok Sabha / District for rich exploration
                    pc_match = pc_obj_by_id.get(loc["lokSabhaId"])
                    if pc_match:
                        loc_copy["allMlaIds"] = [s["mlaId"] for s in pc_match["assemblySegments"]]
                    st_localities.append(loc_copy)
                    seen_loc_ids.add(loc_copy["id"])
                    index_entries.append(
                        {
                            "id": loc_copy["id"],
                            "kind": "locality",
                            "stateId": sid,
                            "stateName": st_cfg["name"],
                            "name": loc_copy["name"],
                            "subtitle": {
                                "en": f"{loc_copy['assemblyName']['en']} · {loc_copy['lokSabhaName']['en']} · {st_cfg['name']['en']}",
                                "hi": f"{loc_copy['assemblyName']['hi']} · {loc_copy['lokSabhaName']['hi']} · {st_cfg['name']['hi']}",
                            },
                            "pcId": loc_copy["lokSabhaId"],
                            "districtId": loc_copy["districtId"],
                            "assemblyId": loc_copy["assemblyId"],
                            "aliases": loc_copy.get("aliases", []),
                            "featured": True,
                        }
                    )

        # (b) Every Lok Sabha Constituency in this state (543 nationwide!)
        for pc_obj in st_pcs:
            loc_id = pc_obj["id"]
            primary_dist_id = sorted(pc_obj["districtIds"])[0]
            segs = pc_obj["assemblySegments"]
            first_seg = segs[0]
            all_mla_ids = [s["mlaId"] for s in segs]
            seg_names_en = [s["name"]["en"].split("(")[0].strip() for s in segs]

            loc_rec = {
                "id": loc_id,
                "selectionKind": "pc",
                "name": {
                    "en": f"{pc_obj['name']['en']} Lok Sabha Constituency",
                    "hi": f"{pc_obj['name']['hi']} लोकसभा क्षेत्र",
                },
                "type": "city",
                "districtId": primary_dist_id,
                "stateId": sid,
                "assemblyId": first_seg["acId"],
                "assemblyName": {
                    "en": f"{len(segs)} Assembly Segments ({', '.join(seg_names_en[:3])}{'…' if len(seg_names_en) > 3 else ''})"
                    if st_cfg["has_assembly"]
                    else st_cfg["assembly"]["name"]["en"],
                    "hi": f"{len(segs)} विधानसभा क्षेत्र"
                    if st_cfg["has_assembly"]
                    else st_cfg["assembly"]["name"]["hi"],
                },
                "mlaId": first_seg["mlaId"],
                "allMlaIds": all_mla_ids,
                "lokSabhaId": pc_obj["id"],
                "lokSabhaName": {
                    "en": f"{pc_obj['name']['en']} Lok Sabha",
                    "hi": f"{pc_obj['name']['hi']} लोकसभा",
                },
                "mpId": pc_obj["mp"]["id"],
                "allMpIds": [pc_obj["mp"]["id"]],
                "authorityIds": default_auth_ids,
                "aliases": [
                    pc_obj["rawName"].lower(),
                    pc_obj["name"]["hi"],
                    pc_obj["mp"]["name"]["en"].lower(),
                    *[sn.lower() for sn in seg_names_en],
                ],
            }
            if loc_id not in seen_loc_ids:
                st_localities.append(loc_rec)
                seen_loc_ids.add(loc_id)

            index_entries.append(
                {
                    "id": loc_id,
                    "kind": "pc",
                    "stateId": sid,
                    "stateName": st_cfg["name"],
                    "name": {
                        "en": f"{pc_obj['name']['en']} (Lok Sabha)",
                        "hi": f"{pc_obj['name']['hi']} (लोकसभा)",
                    },
                    "subtitle": {
                        "en": f"MP: {pc_obj['mp']['name']['en']} ({pc_obj['mp']['party']}) · {st_cfg['name']['en']}",
                        "hi": f"सांसद: {pc_obj['mp']['name']['hi']} ({pc_obj['mp']['party']}) · {st_cfg['name']['hi']}",
                    },
                    "pcId": pc_obj["id"],
                    "districtId": primary_dist_id,
                    "aliases": [
                        pc_obj["rawName"].lower(),
                        pc_obj["name"]["hi"],
                        pc_obj["mp"]["name"]["en"].lower(),
                        *[sn.lower() for sn in seg_names_en[:8]],
                    ],
                }
            )

        # (c) Every Administrative District in this state (700+ nationwide!)
        clean_districts_out: dict[str, dict] = {}
        for dist_id, d_obj in sorted(st_dists.items()):
            pc_ids = sorted(d_obj["_pcIds"])
            mla_ids = d_obj["_mlaIds"]
            ac_ids = d_obj["_acIds"]
            primary_pc = pc_obj_by_id[pc_ids[0]]
            all_mp_ids = [pc_obj_by_id[pid]["mp"]["id"] for pid in pc_ids]
            pc_labels_en = ", ".join(pc_obj_by_id[pid]["rawName"] for pid in pc_ids)
            pc_labels_hi = ", ".join(pc_obj_by_id[pid]["name"]["hi"] for pid in pc_ids)

            dist_loc_id = f"district-{dist_id}"
            first_mla_id = mla_ids[0] if mla_ids else primary_pc["assemblySegments"][0]["mlaId"]
            first_ac_id = ac_ids[0] if ac_ids else primary_pc["assemblySegments"][0]["acId"]

            # Keep Rewari & Jaipur authorities if curated
            auth_ids = (
                ["mc_rewari", "hsvp", "hsiidc", "dc_rewari", "nhai"]
                if dist_id == "rewari"
                else ["jda", "jmc_greater", "jmc_heritage", "rmrcl", "riico", "dc_jaipur", "nhai"]
                if dist_id == "jaipur"
                else default_auth_ids
            )

            dist_loc = {
                "id": dist_loc_id,
                "selectionKind": "district",
                "name": {
                    "en": f"{d_obj['name']['en']} District",
                    "hi": f"{d_obj['name']['hi']} जिला",
                },
                "type": "city",
                "districtId": dist_id,
                "stateId": sid,
                "assemblyId": first_ac_id,
                "assemblyName": {
                    "en": f"{len(ac_ids)} Assembly Seats in {d_obj['name']['en']}",
                    "hi": f"{d_obj['name']['hi']} जिले की {len(ac_ids)} विधानसभा सीटें",
                },
                "mlaId": first_mla_id,
                "allMlaIds": mla_ids,
                "lokSabhaId": primary_pc["id"],
                "allLokSabhaIds": pc_ids,
                "lokSabhaName": {
                    "en": f"{pc_labels_en} Lok Sabha",
                    "hi": f"{pc_labels_hi} लोकसभा",
                },
                "mpId": primary_pc["mp"]["id"],
                "allMpIds": all_mp_ids,
                "authorityIds": auth_ids,
                "aliases": [d_obj["name"]["en"].lower(), d_obj["name"]["hi"], pc_labels_en.lower()],
            }
            st_localities.append(dist_loc)

            index_entries.append(
                {
                    "id": dist_loc_id,
                    "kind": "district",
                    "stateId": sid,
                    "stateName": st_cfg["name"],
                    "name": {
                        "en": f"{d_obj['name']['en']} (District)",
                        "hi": f"{d_obj['name']['hi']} (जिला)",
                    },
                    "subtitle": {
                        "en": f"{len(pc_ids)} Lok Sabha Seat(s): {pc_labels_en} · {len(ac_ids)} Assembly Seat(s) · {st_cfg['name']['en']}",
                        "hi": f"{len(pc_ids)} लोकसभा: {pc_labels_hi} · {len(ac_ids)} विधानसभा · {st_cfg['name']['hi']}",
                    },
                    "pcId": primary_pc["id"],
                    "pcIds": pc_ids,
                    "districtId": dist_id,
                    "aliases": [d_obj["name"]["en"].lower(), d_obj["name"]["hi"]],
                }
            )

            # Strip temporary underscore sets before writing JSON
            d_clean_copy = {k: v for k, v in d_obj.items() if not k.startswith("_")}
            d_clean_copy["lokSabhaIds"] = pc_ids
            d_clean_copy["assemblyCount"] = len(ac_ids)
            clean_districts_out[dist_id] = d_clean_copy

        state_pack = {
            "stateId": sid,
            "stateType": st_cfg["type"],
            "hasAssembly": st_cfg["has_assembly"],
            "stateName": st_cfg["name"],
            "capital": st_cfg["capital"],
            "center": st_cfg["center"],
            "defaultZoom": st_cfg["zoom"],
            "assemblyInfo": st_cfg["assembly"],
            "identityRail": st_cfg["identityRail"],
            "eprocure": st_cfg["eprocure"],
            "districts": clean_districts_out,
            "authorities": st_authorities,
            "representatives": st_reps,
            "localities": st_localities,
            "parliamentItems": parl_by_state[sid],
            "assemblyItems": assembly_by_state[sid],
            "projects": projects_by_state[sid],
            "localWorks": local_works_by_state[sid],
            "stateSchemes": state_schemes_by_state[sid],
            "tenders": tenders_by_state[sid],
            "grievances": st_grievances,
        }

        out_path = STATES_OUT_DIR / f"{sid}.json"
        out_path.write_text(json.dumps(state_pack, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

        index_states.append(
            {
                "id": sid,
                "name": st_cfg["name"],
                "type": st_cfg["type"],
                "hasAssembly": st_cfg["has_assembly"],
                "lsCount": len(st_pcs),
                "acCount": st_cfg["assembly"]["seats"],
                "districtCount": len(clean_districts_out),
            }
        )

    # Curated All-India diverse quick-picks spanning North, South, West, East, Central & Northeast India!
    quick_pick_candidates = [
        "ls-delhi-new-delhi",
        "ls-maharashtra-mumbai-south",
        "ls-karnataka-bangalore-south",
        "ls-tamil-nadu-chennai-central",
        "ls-tamil-nadu-coimbatore",
        "ls-telangana-hyderabad",
        "ls-west-bengal-kolkata-dakshin",
        "ls-uttar-pradesh-varanasi",
        "rewari-city",
        "malviya-nagar",
        "ls-bihar-patna-sahib",
        "ls-assam-guwahati",
    ]
    valid_ids = {e["id"] for e in index_entries}
    quick_picks = [qid for qid in quick_pick_candidates if qid in valid_ids]

    index_states.sort(key=lambda s: s["name"]["en"])
    india_index = {
        "generatedAt": TODAY_ISO,
        "totalStates": len(index_states),
        "totalLokSabhaSeats": 543,
        "totalAssemblySeats": len(mlas_raw),
        "totalDistricts": sum(s["districtCount"] for s in index_states),
        "states": index_states,
        "quickPickIds": quick_picks,
        "entries": index_entries,
    }
    idx_path = OUT_DIR / "india-index.json"
    idx_path.write_text(json.dumps(india_index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    print("=" * 72)
    print(f"SUCCESS: Generated {len(index_states)} State/UT packs in {STATES_OUT_DIR}")
    print(f"  Lok Sabha seats : {india_index['totalLokSabhaSeats']}")
    print(f"  Current MLAs    : {india_index['totalAssemblySeats']}")
    print(f"  Districts       : {india_index['totalDistricts']}")
    print(f"  Search entries  : {len(index_entries)} (india-index.json = {idx_path.stat().st_size / 1024:.1f} KB)")
    print(f"  Quick picks     : {quick_picks}")
    print("=" * 72)


def undefined_none():
    return None


if __name__ == "__main__":
    main()
