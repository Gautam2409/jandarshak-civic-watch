import { GrievanceChannel } from '../types/civic';

/**
 * 100% Official Statutory Government Grievance & Helpline Portals.
 * JanDarshak NEVER collects complaints into a dead-end private form —
 * it routes citizens straight to legally tracked govt portals with SLA escalation.
 */
export const GRIEVANCE_CHANNELS: GrievanceChannel[] = [
  // ================= HARYANA (REWARI) =================
  {
    id: 'grv-hr-cm-window',
    scope: 'haryana',
    issueType: {
      en: 'Any Haryana Dept, HSVP, Police, Pension, PPP or Municipal Delay',
      hi: 'हरियाणा के किसी भी विभाग, HSVP, नगर परिषद, पेंशन या PPP की शिकायत',
    },
    portalName: { en: 'CM Window Haryana / Jan Samvad', hi: 'सीएम विंडो हरियाणा / जन संवाद' },
    helplineNumber: '1800-180-2024',
    howItWorks: {
      en: 'File online or at Rewari Mini Secretariat e-Disha counter; generates an official tracking ID escalated directly by CM Cell.',
      hi: 'ऑनलाइन या रेवाड़ी लघु सचिवालय काउंटर पर दर्ज करें; सीएम सेल द्वारा सीधी निगरानी व ट्रैकिंग नंबर मिलता है।',
    },
    officialUrl: 'https://cmharyanacell.nic.in/',
  },
  {
    id: 'grv-hr-harpath-ulb',
    scope: 'haryana',
    issueType: {
      en: 'Broken State Roads (PWD), Streetlights, Garbage or Sewage in Rewari/Dharuhera',
      hi: 'टूटी सड़क (PWD), स्ट्रीटलाइट, कचरा या सीवर जाम (रेवाड़ी / धारूहेड़ा / बावल)',
    },
    portalName: { en: 'ULB Haryana / Harpath Citizen Portal', hi: 'शहरी निकाय हरियाणा / हरपथ पोर्टल' },
    helplineNumber: '14420',
    howItWorks: {
      en: 'Geo-tagged road pothole & municipal sanitation complaints routed directly to the junior engineer responsible for that stretch.',
      hi: 'फोटो के साथ गड्ढे, कचरे या सीवर की शिकायत सीधे संबंधित जूनियर इंजीनियर (JE) के पास जाती है।',
    },
    officialUrl: 'https://ulbharyana.gov.in/',
  },
  {
    id: 'grv-hr-dhbvn-power',
    scope: 'haryana',
    issueType: {
      en: 'Power Cut, Transformer Fault or Wrong Electricity Bill (Rewari / Kosli / Bawal)',
      hi: 'बिजली कटौती, ट्रांसफॉर्मर खराबी या गलत बिल (रेवाड़ी / कोसली / बावल)',
    },
    portalName: { en: 'DHBVN Bijli Helpline', hi: 'दक्षिण हरियाणा बिजली हेल्पलाइन (DHBVN)' },
    helplineNumber: '1912',
    howItWorks: {
      en: '24×7 toll-free power fault helpline (dial 1912 or WhatsApp/online ticket) with automated restoration tracking.',
      hi: '24×7 टोल-फ्री नंबर 1912 पर कॉल या ऑनलाइन शिकायत दर्ज कर बिजली ठीक होने का समय जानें।',
    },
    officialUrl: 'https://www.dhbvn.org.in/',
  },

  // ================= RAJASTHAN (JAIPUR) =================
  {
    id: 'grv-rj-sampark-181',
    scope: 'rajasthan',
    issueType: {
      en: 'Any Rajasthan Govt Issue — Water (PHED), Roads, JDA, JMC, Ration, MAA Health',
      hi: 'राजस्थान सरकार के किसी भी विभाग — पानी (PHED), सड़क, JDA, नगर निगम या योजना की शिकायत',
    },
    portalName: { en: 'Rajasthan Sampark Portal & CM Helpline 181', hi: 'राजस्थान संपर्क पोर्टल एवं सीएम हेल्पलाइन 181' },
    helplineNumber: '181',
    howItWorks: {
      en: 'Dial 181 free from your mobile or submit on sampark.rajasthan.gov.in — officers cannot close your ticket without OTP/citizen verification.',
      hi: 'मोबाइल से 181 डायल करें या पोर्टल पर शिकायत करें — आपकी संतुष्टि और ओटीपी के बिना अधिकारी शिकायत बंद नहीं कर सकते।',
    },
    officialUrl: 'https://sampark.rajasthan.gov.in/',
  },
  {
    id: 'grv-rj-jda-jmc',
    scope: 'rajasthan',
    issueType: {
      en: 'Encroachment, Colony Roads, Streetlights, Garbage & Parkota Civic Issues (Jaipur)',
      hi: 'अतिक्रमण, कॉलोनी सड़क, स्ट्रीटलाइट, कचरा व परकोटा समस्याएं (जयपुर)',
    },
    portalName: { en: 'JDA & Jaipur Municipal Corp Citizen Desk', hi: 'JDA एवं जयपुर नगर निगम नागरिक सेवा' },
    helplineNumber: '0141-2563238',
    howItWorks: {
      en: 'Official JDA Citizen App / portal for Jaipur urban colonies, Sector roads, PRN issues, and municipal ward sanitation.',
      hi: 'जयपुर की कॉलोनियों, सेक्टर सड़कों, PRN और वार्ड सफाई की सीधी आधिकारिक शिकायत।',
    },
    officialUrl: 'https://jda.rajasthan.gov.in/',
  },
  {
    id: 'grv-rj-jvvnl-power',
    scope: 'rajasthan',
    issueType: {
      en: 'Power Outage, Loose Overhead Wires or Billing Issue in Jaipur',
      hi: 'जयपुर में बिजली गुल होना, लटकते तार या बिजली बिल की शिकायत',
    },
    portalName: { en: 'JVVNL Jaipur Discom Helpline', hi: 'जयपुर विद्युत वितरण निगम हेल्पलाइन (JVVNL)' },
    helplineNumber: '1912',
    howItWorks: {
      en: 'Dial 1912 or 1800-180-6507 (24×7) to report power cuts, sparking cables in Walled City/colonies, or transformer faults.',
      hi: '24×7 टोल-फ्री 1912 पर कॉल कर बिजली कटौती या खुले/स्पार्किंग तारों की तुरंत सूचना दें।',
    },
    officialUrl: 'https://energy.rajasthan.gov.in/jvvnl/',
  },

  // ================= CENTRAL GOVT (BOTH REWARI & JAIPUR) =================
  {
    id: 'grv-in-nhai-1033',
    scope: 'central',
    issueType: {
      en: 'NH-48, NH-352W, NH-11 or Ring Road Accidents, Potholes, FASTag & Highway Jams',
      hi: 'NH-48, NH-352W या हाईवे पर गड्ढे, जाम, दुर्घटना मदद या फास्टैग शिकायत',
    },
    portalName: { en: 'NHAI Highway Helpline & Rajmargyatra', hi: 'NHAI हाईवे हेल्पलाइन 1033 व राजमार्गयात्रा' },
    helplineNumber: '1033',
    howItWorks: {
      en: 'Dial 1033 anywhere on National Highways for 24×7 ambulance/crane help, or upload geo-tagged highway pothole/drain photos via Rajmargyatra app.',
      hi: 'नेशनल हाईवे पर 24×7 मदद के लिए 1033 डायल करें या राजमार्गयात्रा ऐप पर हाईवे की शिकायत दर्ज करें।',
    },
    officialUrl: 'https://nhai.gov.in/',
  },
  {
    id: 'grv-in-cpgrams-rail',
    scope: 'central',
    issueType: {
      en: 'Railways (139), Banks, Post Office, Passports, Central Schemes or Ministries',
      hi: 'रेलवे (139), बैंक, डाकघर, पासपोर्ट या किसी भी केंद्रीय मंत्रालय की शिकायत',
    },
    portalName: { en: 'CPGRAMS (Central Govt Public Grievance Portal)', hi: 'CPGRAMS (केंद्र सरकार जन शिकायत पोर्टल)' },
    helplineNumber: '139 (Railways)',
    howItWorks: {
      en: 'Prime Minister’s DARPG statutory grievance portal covering every Union Ministry, bank, insurance PSU, and central project with 21-day SLA.',
      hi: 'केंद्र सरकार के सभी मंत्रालयों, रेलवे, बैंकों व केंद्रीय योजनाओं की शिकायत (21 दिन में जवाब की समय-सीमा)।',
    },
    officialUrl: 'https://pgportal.gov.in/',
  },
];
