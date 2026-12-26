import { Lang } from '../types/civic';

export const UI = {
  brand: {
    name: { en: 'JanDarshak', hi: 'जनदर्शक' },
    subtitle: {
      en: 'Rewari & Jaipur Civic Watch',
      hi: 'रेवाड़ी और जयपुर नागरिक मंच',
    },
    edition: {
      en: 'Independent Local Think Tank · Config-Driven Open Data',
      hi: 'स्वतंत्र स्थानीय थिंक टैंक · खुला नागरिक डेटा',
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
      en: 'Plain-language public records for citizens of Rewari & Jaipur',
      hi: 'रेवाड़ी और जयपुर के नागरिकों के लिए सरल भाषा में सरकारी जानकारी',
    },
    headline: {
      en: 'Know your MP, what is being built near you, and which schemes you can claim.',
      hi: 'अपने सांसद, अपने आसपास के काम और अपने हक की सरकारी योजनाएं जानें।',
    },
    subtext: {
      en: 'District and constituency boundaries rarely match. Pick your locality once — we automatically map your MP, MLA, local authorities, projects, and benefits.',
      hi: 'जिले और लोकसभा क्षेत्र की सीमाएं अक्सर अलग होती हैं। बस अपना इलाका चुनें — हम आपके सांसद, विधायक, विभाग, काम और योजनाएं अपने आप दिखा देंगे।',
    },
  },
  resolver: {
    label: {
      en: 'Step 1 · Pick your town, village, or locality',
      hi: 'कदम 1 · अपना शहर, गांव या कॉलोनी चुनें',
    },
    placeholder: {
      en: 'Type Rewari, रेवाड़ी, Kosli, Bawal, Malviya Nagar, Sanganer, Bassi...',
      hi: 'रेवाड़ी, Rewari, कोसली, बावल, मालवीय नगर, सांगानेर, बस्सी लिखें...',
    },
    quickPicks: {
      en: 'Quick picks:',
      hi: 'प्रमुख इलाके:',
    },
    yourRepsTitle: {
      en: 'Your Elected Representatives & Local Authorities',
      hi: 'आपके जनप्रतिनिधि और स्थानीय विभाग',
    },
    mpLabel: { en: 'Member of Parliament (Lok Sabha)', hi: 'सांसद (लोकसभा)' },
    mlaLabel: { en: 'Member of Legislative Assembly (MLA)', hi: 'विधायक (विधानसभा)' },
    districtLabel: { en: 'District & State', hi: 'जिला और राज्य' },
    authoritiesLabel: { en: 'Local Civic Agencies', hi: 'स्थानीय विकास प्राधिकरण' },
    identityRailLabel: { en: 'Key State ID & Portal for Schemes', hi: 'योजनाओं के लिए राज्य पहचान पत्र व पोर्टल' },
    boundaryAlertTitle: { en: 'Geography Note', hi: 'सीमा संबंधी ज़रूरी जानकारी' },
    clearSelection: { en: 'Show both districts', hi: 'दोनों जिले देखें' },
    shareCard: { en: 'Share on WhatsApp', hi: 'व्हाट्सऐप पर भेजें' },
    officialProfile: { en: 'Official profile', hi: 'आधिकारिक प्रोफ़ाइल' },
    noResults: {
      en: 'No exact match found. Try a nearby town like Rewari, Kosli, Bawal, Dharuhera, Sanganer, Malviya Nagar, Jhotwara, or Bassi.',
      hi: 'कोई सटीक मिलान नहीं मिला। कृपया रेवाड़ी, कोसली, बावल, धारूहेड़ा, सांगानेर, मालवीय नगर, झोटवाड़ा या बस्सी खोजें।',
    },
  },
  doors: {
    heading: {
      en: 'Three simple doors — no department jargon',
      hi: 'तीन आसान रास्ते — बिना किसी सरकारी उलझन के',
    },
    parliament: {
      title: { en: 'What is my MP/MLA doing?', hi: 'मेरे सांसद और विधायक क्या कर रहे हैं?' },
      desc: {
        en: 'Parliamentary questions, debates, and ministry answers touching Rewari & Jaipur — summarized in plain words with official Sansad links.',
        hi: 'रेवाड़ी और जयपुर से जुड़े संसद के सवाल, बहस और मंत्रालयों के जवाब — सरल भाषा और आधिकारिक संसद लिंक के साथ।',
      },
      cta: { en: 'Open Parliament Watch', hi: 'संसद रिकॉर्ड देखें' },
    },
    projects: {
      title: { en: 'What is being built near me?', hi: 'मेरे आसपास क्या बन रहा है?' },
      desc: {
        en: 'Highways (NHAI), Metro, AIIMS, Railways, HSVP & JDA works — real budgets, progress bars, delays, and what changes for your commute.',
        hi: 'हाईवे (NHAI), मेट्रो, एम्स, रेलवे, HSVP और JDA के काम — असली बजट, काम की रफ्तार, देरी और आपको क्या फायदा होगा।',
      },
      cta: { en: 'Explore Projects & Map', hi: 'परियोजनाएं और नक्शा देखें' },
    },
    schemes: {
      title: { en: 'What schemes can I get?', hi: 'मुझे कौन सी सरकारी योजना मिल सकती है?' },
      desc: {
        en: 'Answer 6 simple questions to find Haryana, Rajasthan & Central schemes you qualify for — with documents and official apply links.',
        hi: '6 आसान सवालों के जवाब दें और जानें हरियाणा, राजस्थान व केंद्र की किन योजनाओं का लाभ आपको मिल सकता है।',
      },
      cta: { en: 'Check My Eligibility', hi: 'अपनी पात्रता जांचें' },
    },
  },
  parliament: {
    title: { en: 'Parliamentary Watch', hi: 'संसद निगरानी (Parliament Watch)' },
    subtitle: {
      en: 'Lok Sabha & Rajya Sabha questions, Rule 377 mentions, and debates relevant to Rewari & Jaipur.',
      hi: 'रेवाड़ी और जयपुर से जुड़े लोकसभा व राज्यसभा के सवाल, नियम 377 और प्रमुख चर्चाएं।',
    },
    neutralityNote: {
      en: 'Context over scorecards: Question count alone never measures an MP’s work. For example, Union Ministers (such as Gurgaon MP Rao Inderjit Singh) answer questions on behalf of the Government rather than asking them in the House.',
      hi: 'अंकतालिका नहीं, सही संदर्भ: केवल सवालों की संख्या से सांसद के काम का आकलन नहीं किया जा सकता। उदाहरण के लिए, केंद्रीय मंत्री (जैसे गुरुग्राम सांसद राव इंद्रजीत सिंह) सदन में सवाल पूछने के बजाय सरकार की ओर से जवाब देते हैं।',
    },
    whyItMatters: { en: 'Why it matters locally', hi: 'आपके इलाके के लिए क्यों ज़रूरी' },
    ministryReply: { en: 'Government / Ministry reply gist', hi: 'सरकार / मंत्रालय का जवाब (संक्षेप में)' },
    summaryNote: {
      en: 'Plain-language summary for readability — always click the official Sansad record below for verbatim text.',
      hi: 'सरल समझ के लिए संक्षिप्त विवरण — मूल आधिकारिक रिकॉर्ड के लिए नीचे दिए गए संसद लिंक पर क्लिक करें।',
    },
    relevance: { en: 'Local relevance', hi: 'स्थानीय प्रासंगिकता' },
    cardView: { en: 'Plain Cards', hi: 'सरल कार्ड' },
    tableView: { en: 'Details Table', hi: 'विस्तृत तालिका' },
    allDistricts: { en: 'Both Districts', hi: 'दोनों जिले' },
    allTopics: { en: 'All Topics', hi: 'सभी विषय' },
    allMps: { en: 'All MPs / Members', hi: 'सभी सांसद' },
  },
  projects: {
    title: { en: 'Public Projects Tracker', hi: 'विकास परियोजना ट्रैकर' },
    subtitle: {
      en: 'Major roads, rail, metro, hospitals, water & urban works across Rewari and Jaipur — tracked from MoSPI PAIMANA and agency records.',
      hi: 'रेवाड़ी और जयपुर में सड़क, रेल, मेट्रो, अस्पताल, पानी और शहरी विकास के बड़े काम — PAIMANA और सरकारी विभागों के आंकड़ों के आधार पर।',
    },
    sanctioned: { en: 'Sanctioned Cost', hi: 'स्वीकृत लागत' },
    revised: { en: 'Revised / Current', hi: 'संशोधित लागत' },
    progress: { en: 'Physical Progress', hi: 'काम की प्रगति' },
    target: { en: 'Expected Completion', hi: 'अनुमानित पूर्णता' },
    originalTarget: { en: 'Original Target', hi: 'मूल लक्ष्य' },
    impactLabel: { en: 'What changes for you', hi: 'आपके जीवन पर असर' },
    mapTitle: { en: 'Interactive Project Map', hi: 'इंटरैक्टिव परियोजना नक्शा' },
    mapHint: { en: 'Tap any pin to inspect cost, delay, and local impact.', hi: 'लागत, प्रगति और असर देखने के लिए किसी भी पिन पर क्लिक करें।' },
    paimanaBadge: { en: 'Big Projects (₹150+ Cr)', hi: 'बड़े प्रोजेक्ट (₹150+ करोड़)' },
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
      en: 'Curated from myScheme.gov.in, Haryana Antyodaya Saral, and Rajasthan Jan Aadhaar / e-Mitra — linking directly to official apply portals.',
      hi: 'myScheme.gov.in, हरियाणा अंत्योदय सरल और राजस्थान जन आधार / ई-मित्र से संकलित — सीधे आधिकारिक पोर्टल के लिंक के साथ।',
    },
    personTab: { en: 'Schemes for Me (Individual)', hi: 'मेरे लिए योजनाएं (व्यक्तिगत)' },
    placeTab: { en: 'Area Schemes (District Level)', hi: 'इलाके की योजनाएं (जिला स्तर)' },
    wizardTitle: {
      en: 'Answer a few quick questions to filter schemes for you',
      hi: 'अपने लिए सही योजनाएं छांटने के लिए कुछ आसान सवाल चुनें',
    },
    resetFilters: { en: 'Reset answers', hi: 'रीसेट करें' },
    disclaimer: {
      en: 'Important: Scheme amounts, income caps, and deadlines change from time to time. Always verify final eligibility on the official government portal linked below before applying.',
      hi: 'ज़रूरी सूचना: योजनाओं की राशि, आय सीमा और तारीखें समय-समय पर बदलती रहती हैं। आवेदन करने से पहले नीचे दिए गए आधिकारिक सरकारी पोर्टल पर पात्रता ज़रूर जांच लें।',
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
      en: 'JanDarshak is an independent, non-partisan civic guide summarizing public records from Digital Sansad, State Vidhan Sabha bulletins, MoSPI PAIMANA, and myScheme.gov.in. Always check the linked official government portal for verbatim records and live eligibility.',
      hi: 'जनदर्शक एक स्वतंत्र और गैर-राजनीतिक नागरिक गाइड है जो डिजिटल संसद, विधानसभा बुलेटिन, PAIMANA और myScheme.gov.in से जानकारी संकलित करता है। मूल रिकॉर्ड और ताज़ा पात्रता के लिए संबंधित आधिकारिक पोर्टल अवश्य जांचें।',
    },
  },
};

export function t(obj: { en: string; hi: string }, lang: Lang): string {
  return obj[lang];
}
