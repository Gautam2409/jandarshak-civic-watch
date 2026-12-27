import { Lang } from '../types/civic';

export const UI = {
  brand: {
    name: { en: 'JanDarshak', hi: 'जनदर्शक' },
    subtitle: {
      en: 'All-India Constituency & Civic Watch',
      hi: 'अखिल भारतीय निर्वाचन क्षेत्र एवं नागरिक मंच',
    },
    edition: {
      en: '543 Lok Sabha Seats · 4,123 Assembly Seats · 36 States & UTs',
      hi: '543 लोकसभा सीटें · 4,123 विधानसभा सीटें · 36 राज्य व केंद्र शासित प्रदेश',
    },
  },
  nav: {
    home: { en: 'My Area', hi: 'मेरा इलाका' },
    parliament: { en: 'Parliament', hi: 'संसद' },
    assembly: { en: 'Assembly', hi: 'विधानसभा' },
    projects: { en: 'Projects', hi: 'विकास कार्य' },
    schemes: { en: 'Schemes', hi: 'योजनाएं' },
    areaSchemes: { en: 'Area Missions', hi: 'जिला मिशन' },
    tenders: { en: 'Tenders', hi: 'टेंडर व व्यापार' },
  },
  hero: {
    eyebrow: {
      en: 'All-India Plain-Language Civic Watch · 543 Constituencies & 36 States/UTs',
      hi: 'संपूर्ण भारत के 543 लोकसभा क्षेत्रों व 36 राज्यों के लिए सरल नागरिक मंच',
    },
    headline: {
      en: 'Know your MP & MLAs, what is being built near you, and which schemes you can claim.',
      hi: 'अपने सांसद व विधायक, अपने इलाके के विकास कार्य और अपने हक की सरकारी योजनाएं जानें।',
    },
    subtext: {
      en: 'District and constituency boundaries rarely match across India. Select your Constituency or District once — we resolve your MP, MLAs, Parliament Q&As, infrastructure projects, and eligible schemes.',
      hi: 'भारत में जिले और लोकसभा क्षेत्र की सीमाएं अक्सर अलग होती हैं। बस अपना लोकसभा क्षेत्र या जिला चुनें — आपके सांसद, विधायक, संसद प्रश्न, प्रोजेक्ट्स और योजनाएं तुरंत खुल जाएंगी।',
    },
  },
  resolver: {
    label: {
      en: 'Step 1 (Mandatory) · Select your Constituency, District, or City across India',
      hi: 'कदम 1 (अनिवार्य) · भारत का कोई भी लोकसभा क्षेत्र, जिला या शहर चुनें',
    },
    placeholder: {
      en: 'Search any Constituency, District, City or MP (e.g. Varanasi, Coimbatore, Mumbai South, Rewari, Jaipur)...',
      hi: 'कोई भी लोकसभा सीट, जिला, शहर या सांसद खोजें (जैसे: वाराणसी, कोयंबटूर, मुंबई, रेवाड़ी, जयपुर)...',
    },
    quickPicks: {
      en: 'Popular across India:',
      hi: 'देश भर के प्रमुख क्षेत्र:',
    },
    yourRepsTitle: {
      en: 'Your Elected Representatives & Official Portals',
      hi: 'आपके निर्वाचित जनप्रतिनिधि और आधिकारिक पोर्टल',
    },
    mpLabel: { en: 'Member of Parliament (18th Lok Sabha)', hi: 'सांसद (18वीं लोकसभा)' },
    mlaLabel: { en: 'Member of Legislative Assembly (MLA)', hi: 'विधायक (विधानसभा)' },
    districtLabel: { en: 'District & State / UT', hi: 'जिला और राज्य / केंद्र शासित प्रदेश' },
    authoritiesLabel: { en: 'Key Civic & Governance Portals', hi: 'प्रमुख नागरिक एवं विभागीय पोर्टल' },
    identityRailLabel: { en: 'State Citizen ID & Scheme Portal', hi: 'राज्य नागरिक पहचान व योजना पोर्टल' },
    boundaryAlertTitle: { en: 'Constituency & Boundary Note', hi: 'निर्वाचन क्षेत्र व सीमा जानकारी' },
    clearSelection: { en: 'Change Constituency / District', hi: 'क्षेत्र / जिला बदलें' },
    shareCard: { en: 'Share on WhatsApp', hi: 'व्हाट्सऐप पर भेजें' },
    officialProfile: { en: 'Official profile', hi: 'आधिकारिक प्रोफ़ाइल' },
    noResults: {
      en: 'No match found. Try searching by Lok Sabha Constituency, District name, or pick your State/UT from the dropdown above.',
      hi: 'कोई मिलान नहीं मिला। कृपया ऊपर दिए गए राज्य ड्रॉपडाउन से अपना राज्य और लोकसभा क्षेत्र या जिला चुनें।',
    },
  },
  doors: {
    heading: {
      en: 'Explore your area — no department jargon',
      hi: 'अपने इलाके की जानकारी — बिना किसी सरकारी उलझन के',
    },
    parliament: {
      title: { en: 'What is my MP doing in Parliament?', hi: 'मेरे सांसद संसद में क्या कर रहे हैं?' },
      desc: {
        en: '18th Lok Sabha questions, Rule 377 mentions, and Union Ministry replies for your constituency — with verbatim Digital Sansad PDF links.',
        hi: 'आपके क्षेत्र से जुड़े 18वीं लोकसभा के सवाल, नियम 377 उल्लेख और केंद्रीय मंत्रालयों के जवाब — मूल संसद PDF लिंक के साथ।',
      },
      cta: { en: 'Open Parliament Watch', hi: 'संसद रिकॉर्ड देखें' },
    },
    projects: {
      title: { en: 'What is being built in my region?', hi: 'मेरे क्षेत्र व राज्य में क्या बन रहा है?' },
      desc: {
        en: 'Highways (NHAI), Metro, AIIMS, Railways & State infrastructure — budgets, progress bars, revised timelines, and interactive map pins.',
        hi: 'हाईवे (NHAI), मेट्रो, एम्स, रेलवे और राज्य परियोजनाएं — बजट, काम की प्रगति, समय-सीमा और इंटरैक्टिव नक्शा।',
      },
      cta: { en: 'Explore Projects & Map', hi: 'परियोजनाएं और नक्शा देखें' },
    },
    schemes: {
      title: { en: 'What schemes can my family get?', hi: 'मुझे और परिवार को कौन सी योजनाएं मिल सकती हैं?' },
      desc: {
        en: 'Answer 6 simple questions to filter Central + your State’s welfare schemes from myScheme.gov.in — with required documents and official apply links.',
        hi: '6 आसान सवाल चुनें और केंद्र व अपने राज्य की पात्र सरकारी योजनाएं जानें — ज़रूरी दस्तावेज़ और सीधे आवेदन लिंक के साथ।',
      },
      cta: { en: 'Check My Eligibility', hi: 'अपनी पात्रता जांचें' },
    },
  },
  parliament: {
    title: { en: 'Parliamentary Watch', hi: 'संसद निगरानी (Parliament Watch)' },
    subtitle: {
      en: '18th Lok Sabha questions, Rule 377 mentions, and debates tailored to your selected Constituency & State.',
      hi: 'आपके चयनित लोकसभा क्षेत्र व राज्य से जुड़े 18वीं लोकसभा के प्रश्न, नियम 377 और प्रमुख चर्चाएं।',
    },
    neutralityNote: {
      en: 'Context over scorecards: Question count alone never measures an MP’s work. Union Ministers and Presiding Officers answer on behalf of the Government rather than asking questions on the floor.',
      hi: 'अंकतालिका नहीं, सही संदर्भ: केवल सवालों की संख्या से सांसद के काम का आकलन नहीं होता। केंद्रीय मंत्री सदन में सवाल पूछने के बजाय सरकार की ओर से उत्तर देते हैं।',
    },
    whyItMatters: { en: 'Why it matters locally', hi: 'आपके क्षेत्र के लिए क्यों ज़रूरी' },
    ministryReply: { en: 'Government / Ministry reply gist', hi: 'सरकार / मंत्रालय का जवाब (संक्षेप में)' },
    summaryNote: {
      en: 'Plain-language summary — click the official Digital Sansad PDF / portal link below for verbatim text.',
      hi: 'सरल सारांश — मूल आधिकारिक उत्तर के लिए नीचे दिए गए डिजिटल संसद PDF / पोर्टल लिंक पर क्लिक करें।',
    },
    relevance: { en: 'Local relevance', hi: 'स्थानीय प्रासंगिकता' },
    cardView: { en: 'Plain Cards', hi: 'सरल कार्ड' },
    tableView: { en: 'Details Table', hi: 'विस्तृत तालिका' },
    allDistricts: { en: 'All State Records', hi: 'पूरा राज्य' },
    allTopics: { en: 'All Topics', hi: 'सभी विषय' },
    allMps: { en: 'All MPs / Members', hi: 'सभी सांसद' },
  },
  projects: {
    title: { en: 'Public Projects Tracker', hi: 'विकास परियोजना ट्रैकर' },
    subtitle: {
      en: 'Major highways, rail, metro, hospitals, water & urban works for your selected region — tracked from MoSPI PAIMANA and official agencies.',
      hi: 'आपके चयनित क्षेत्र व राज्य में सड़क, रेल, मेट्रो, अस्पताल और पेयजल के प्रमुख कार्य — PAIMANA व आधिकारिक विभागों के आधार पर।',
    },
    sanctioned: { en: 'Sanctioned Cost', hi: 'स्वीकृत लागत' },
    revised: { en: 'Revised / Current', hi: 'संशोधित लागत' },
    progress: { en: 'Physical Progress', hi: 'काम की प्रगति' },
    target: { en: 'Expected Completion', hi: 'अनुमानित पूर्णता' },
    originalTarget: { en: 'Original Target', hi: 'मूल लक्ष्य' },
    impactLabel: { en: 'What changes for citizens', hi: 'नागरिकों को सीधा लाभ' },
    mapTitle: { en: 'Interactive Project Map', hi: 'इंटरैक्टिव परियोजना नक्शा' },
    mapHint: { en: 'Tap any pin to inspect cost, timeline, and filter the project list below.', hi: 'लागत, समय-सीमा देखने व नीचे की सूची फ़िल्टर करने के लिए किसी भी पिन पर क्लिक करें।' },
    paimanaBadge: { en: 'PAIMANA (₹150+ Cr)', hi: 'PAIMANA (₹150+ करोड़)' },
    statusLabels: {
      announced: { en: 'Announced', hi: 'घोषित' },
      approved: { en: 'Cabinet Approved', hi: 'कैबिनेट स्वीकृत' },
      tendered: { en: 'Tendered', hi: 'टेंडर प्रक्रिया' },
      under_construction: { en: 'Under Construction', hi: 'निर्माणाधीन' },
      delayed: { en: 'Delayed / Bottleneck', hi: 'देरी / अटका हुआ' },
      completed: { en: 'Completed / Operational', hi: 'पूर्ण / चालू' },
    },
  },
  schemes: {
    title: { en: 'Government Schemes Finder', hi: 'सरकारी योजना खोजक' },
    subtitle: {
      en: 'Central + State welfare schemes curated from myScheme.gov.in and your State’s citizen service portal — with direct official links.',
      hi: 'myScheme.gov.in और आपके राज्य के आधिकारिक नागरिक सेवा पोर्टल से संकलित केंद्र व राज्य योजनाएं — सीधे आवेदन लिंक के साथ।',
    },
    personTab: { en: 'Schemes for Me (Individual)', hi: 'मेरे लिए योजनाएं (व्यक्तिगत)' },
    placeTab: { en: 'Area Schemes (District Level)', hi: 'इलाके के मिशन (जिला स्तर)' },
    wizardTitle: {
      en: 'Answer a few quick questions to filter schemes for your family',
      hi: 'अपने परिवार के लिए पात्र योजनाएं छांटने हेतु कुछ आसान सवाल चुनें',
    },
    resetFilters: { en: 'Reset answers', hi: 'रीसेट करें' },
    disclaimer: {
      en: 'Important: Scheme benefits, income limits, and deadlines are updated periodically by Central and State Governments. Always verify final eligibility on the linked official portal before applying.',
      hi: 'ज़रूरी सूचना: योजनाओं की राशि, आय सीमा और नियम समय-समय पर बदलते हैं। आवेदन से पहले नीचे दिए गए आधिकारिक सरकारी पोर्टल या myScheme.gov.in पर पात्रता अवश्य जांचें।',
    },
    documentsNeeded: { en: 'Documents usually needed', hi: 'आमतौर पर ज़रूरी दस्तावेज़' },
    howToApply: { en: 'Where & how to apply', hi: 'आवेदन कहां और कैसे करें' },
    applyOfficial: { en: 'Official Apply Portal', hi: 'आधिकारिक पोर्टल पर जाएं' },
    mySchemeLink: { en: 'View on myScheme.gov.in', hi: 'myScheme पर देखें' },
    matchedCount: { en: 'schemes match your profile', hi: 'योजनाएं आपकी जानकारी से मेल खाती हैं' },
  },
  trust: {
    verified: { en: 'Verified', hi: 'सत्यापित' },
    source: { en: 'Source', hi: 'स्रोत' },
    footerNote: {
      en: 'JanDarshak is an independent, non-partisan All-India civic guide compiling public records from ECI, Digital Sansad (OpenSansad), State Vidhan Sabha / NeVA portals, MoSPI PAIMANA, and myScheme.gov.in across all 543 Lok Sabha constituencies & 36 States/UTs. Always verify verbatim records and live eligibility on the linked official government portal.',
      hi: 'जनदर्शक एक स्वतंत्र, गैर-राजनीतिक अखिल भारतीय नागरिक गाइड है जो चुनाव आयोग (ECI), डिजिटल संसद, राज्य विधानसभा / NeVA पोर्टल, MoSPI PAIMANA और myScheme.gov.in से सभी 543 लोकसभा क्षेत्रों व 36 राज्यों/केंद्र शासित प्रदेशों की जानकारी सरल भाषा में प्रस्तुत करता है। मूल रिकॉर्ड और ताज़ा पात्रता के लिए संबंधित आधिकारिक पोर्टल अवश्य जांचें।',
    },
  },
};

export function t(obj: { en: string; hi: string }, lang: Lang): string {
  return obj[lang];
}
