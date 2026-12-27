import React from 'react';
import { ArrowRight, Briefcase, Building2, Gift, Info, Landmark, MapPin, ScrollText } from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { UI, t } from '../i18n/translations';
import {
  matchesLocalityAssembly,
  matchesLocalityParliament,
  matchesLocalityProject,
} from '../utils/localityMatch';

export const HomeDoors: React.FC = () => {
  const {
    lang,
    setActiveTab,
    selectedLocality,
    activeStatePack,
    allSchemesForState,
    setLocalityScope,
  } = useCivic();

  if (!selectedLocality || !activeStatePack) return null;

  const district = activeStatePack.districts[selectedLocality.districtId];
  const parlExact = activeStatePack.parliamentItems.filter((item) =>
    matchesLocalityParliament(item, selectedLocality)
  );
  const parlCount = parlExact.length || activeStatePack.parliamentItems.length;

  const mlaCount = selectedLocality.allMlaIds?.length ?? 1;
  const asmCount = activeStatePack.assemblyItems.filter((item) =>
    matchesLocalityAssembly(item, selectedLocality)
  ).length;

  const projExact = activeStatePack.projects.filter((p) =>
    matchesLocalityProject(p, selectedLocality)
  );
  const projCount = projExact.length || activeStatePack.projects.length;

  const personSchemeCount = allSchemesForState.filter(
    (s) =>
      s.kind === 'person' &&
      (s.rules.states.includes('all') || s.rules.states.includes(selectedLocality.stateId))
  ).length;
  const areaMissionCount = allSchemesForState.filter((s) => s.kind === 'place').length;

  const doors = [
    {
      id: 'parliament' as const,
      icon: <Landmark className="w-6 h-6 text-[#1D4ED8]" />,
      accentBg: 'bg-[#EFF6FF]',
      topBar: 'border-t-4 border-t-[#1D4ED8]',
      ctaColor: 'text-[#1D4ED8]',
      stat:
        lang === 'hi'
          ? `${parlCount} संसद रिकॉर्ड (18वीं लोकसभा)`
          : `${parlCount} Parliament records (18th LS)`,
      title: UI.doors.parliament.title,
      desc: {
        en: `18th Lok Sabha questions, Rule 377 mentions, and Union Ministry replies relevant to ${t(
          selectedLocality.lokSabhaName,
          'en'
        )} — with verbatim Digital Sansad PDF links.`,
        hi: `${t(
          selectedLocality.lokSabhaName,
          'hi'
        )} से जुड़े 18वीं लोकसभा के सवाल, नियम 377 और केंद्रीय मंत्रालयों के जवाब — आधिकारिक संसद PDF लिंक के साथ।`,
      },
      cta: UI.doors.parliament.cta,
    },
    {
      id: 'assembly' as const,
      icon: <ScrollText className="w-6 h-6 text-[#C2410C]" />,
      accentBg: 'bg-[#FFF7ED]',
      topBar: 'border-t-4 border-t-[#C2410C]',
      ctaColor: 'text-[#C2410C]',
      stat: activeStatePack.hasAssembly
        ? lang === 'hi'
          ? `${mlaCount} विधायक · ${asmCount} विधानसभा रिकॉर्ड`
          : `${mlaCount} MLA(s) · ${asmCount} Vidhan Sabha records`
        : lang === 'hi'
        ? 'केंद्र शासित प्रशासन'
        : 'UT Local Governance',
      title: {
        en: activeStatePack.hasAssembly
          ? 'Who are my MLAs & what is in the State Assembly?'
          : 'How is local governance structured in my UT?',
        hi: activeStatePack.hasAssembly
          ? 'मेरे विधायक कौन हैं और विधानसभा में क्या मुद्दे हैं?'
          : 'केंद्र शासित प्रदेश का स्थानीय प्रशासन कैसे चलता है?',
      },
      desc: {
        en: `Full elected MLA roster for ${t(selectedLocality.name, 'en')}, state legislative & budget highlights, and direct access to ${t(
          activeStatePack.assemblyInfo.name,
          'en'
        )}.`,
        hi: `${t(selectedLocality.name, 'hi')} के निर्वाचित विधायकों की सूची, राज्य बजट/विधानसभा विषय और ${t(
          activeStatePack.assemblyInfo.name,
          'hi'
        )} का सीधा आधिकारिक पोर्टल।`,
      },
      cta: { en: 'Open Assembly Watch', hi: 'विधानसभा निगरानी खोलें' },
    },
    {
      id: 'projects' as const,
      icon: <Building2 className="w-6 h-6 text-[#0F172A]" />,
      accentBg: 'bg-[#F1F5F9]',
      topBar: 'border-t-4 border-t-[#0F172A]',
      ctaColor: 'text-[#0F172A]',
      stat:
        lang === 'hi'
          ? `${projCount} ट्रैक की गई परियोजनाएं`
          : `${projCount} tracked infrastructure works`,
      title: UI.doors.projects.title,
      desc: {
        en: `Central & ${t(
          activeStatePack.stateName,
          'en'
        )} infrastructure works — highways, railways, metro, hospitals & water — with budgets, progress bars, and interactive map pins.`,
        hi: `केंद्र और ${t(
          activeStatePack.stateName,
          'hi'
        )} की प्रमुख परियोजनाएं — हाईवे, रेल, मेट्रो, अस्पताल व पेयजल — बजट, प्रगति और इंटरैक्टिव नक्शे के साथ।`,
      },
      cta: UI.doors.projects.cta,
    },
    {
      id: 'schemes' as const,
      icon: <Gift className="w-6 h-6 text-[#047857]" />,
      accentBg: 'bg-[#ECFDF5]',
      topBar: 'border-t-4 border-t-[#047857]',
      ctaColor: 'text-[#047857]',
      stat:
        lang === 'hi'
          ? `${personSchemeCount} व्यक्तिगत योजनाएं + ${areaMissionCount} मिशन`
          : `${personSchemeCount} personal schemes + ${areaMissionCount} missions`,
      title: UI.doors.schemes.title,
      desc: {
        en: `Answer 6 simple questions to filter Central + ${t(
          activeStatePack.stateName,
          'en'
        )} welfare schemes from myScheme.gov.in — with documents & apply portals.`,
        hi: `6 आसान सवाल चुनें और केंद्र व ${t(
          activeStatePack.stateName,
          'hi'
        )} की पात्र सरकारी योजनाएं जानें — दस्तावेज़ और आधिकारिक आवेदन पोर्टल के साथ।`,
      },
      cta: UI.doors.schemes.cta,
    },
  ];

  return (
    <section className="mt-10 space-y-8">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#18212D]">
              {t(UI.doors.heading, lang)}
            </h2>
            <p className="text-xs sm:text-sm text-[#525E6B] mt-1">
              {lang === 'hi'
                ? `${t(selectedLocality.name, lang)} (${t(activeStatePack.stateName, lang)}) के अनुसार फ़िल्टर किया गया`
                : `Tailored to ${t(selectedLocality.name, lang)} (${t(activeStatePack.stateName, lang)})`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {doors.map((door) => (
            <button
              key={door.id}
              onClick={() => {
                if (door.id === 'parliament' || door.id === 'assembly' || door.id === 'projects') {
                  setLocalityScope(
                    selectedLocality.selectionKind === 'district' ? 'district' : 'locality'
                  );
                }
                setActiveTab(door.id);
              }}
              className={`group text-left civic-card civic-card-hover rounded-2xl ${door.topBar} p-6 flex flex-col justify-between cursor-pointer`}
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className={`w-12 h-12 rounded-xl ${door.accentBg} flex items-center justify-center`}>
                    {door.icon}
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#FAF7F2] border border-[#E2D9CC] text-[#18212D]">
                    {door.stat}
                  </span>
                </div>

                <h3 className="font-editorial text-xl font-bold text-[#18212D] leading-snug group-hover:text-[#B54724] transition-colors">
                  {t(door.title, lang)}
                </h3>
                <p className="text-sm text-[#525E6B] mt-2.5 leading-relaxed">
                  {t(door.desc, lang)}
                </p>
              </div>

              <div className={`mt-5 pt-4 border-t border-[#F0E9DE] inline-flex items-center gap-1.5 text-sm font-bold ${door.ctaColor}`}>
                <span>{t(door.cta, lang)}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Local Business & Tender Opportunities Banner */}
      <div className="civic-card rounded-2xl border-l-4 border-l-[#B45309] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] flex items-center justify-center shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
              {lang === 'hi'
                ? 'स्थानीय उद्यमियों, MSME व सप्लायर्स के लिए'
                : 'For Local Businesses, MSMEs, Vendors & Contractors'}
            </span>
            <h3 className="font-editorial text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5">
              {lang === 'hi'
                ? `${t(activeStatePack.stateName, lang)} व केंद्र की सरकारी निविदाएं (GeM, CPPP एवं ${activeStatePack.eprocure.name})`
                : `Track Indicative Govt Tender Opportunities on GeM, CPPP & ${activeStatePack.eprocure.name}`}
            </h3>
            <p className="text-xs sm:text-sm text-[#475569] mt-1">
              {lang === 'hi'
                ? `${activeStatePack.tenders.length} सांकेतिक निविदा श्रेणियां — जानें कौन बोली लगा सकता है और कौन से पंजीकरण तैयार रखें।`
                : `${activeStatePack.tenders.length} indicative procurement categories — check eligibility checklists and direct official e-Tender portals.`}
            </p>
          </div>
        </div>
        <button
          onClick={() => setActiveTab('tenders')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs sm:text-sm font-bold shrink-0 self-start md:self-center cursor-pointer"
        >
          <span>{lang === 'hi' ? 'टेंडर ट्रैकर खोलें' : 'Explore Tenders'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Selected District & State Geography Context Card */}
      {district && (
        <div className="rounded-2xl bg-[#F3EDE3] border border-[#D8CFC2] p-5 sm:p-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#525E6B] mb-3">
            <Info className="w-4 h-4 text-[#B54724]" />
            <span>
              {lang === 'hi'
                ? 'जिले और निर्वाचन क्षेत्र की प्रशासनिक समझ'
                : 'District vs. Constituency Geography at a Glance'}
            </span>
          </div>

          <div className="rounded-xl bg-white p-4 border border-[#E2D9CC]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#B54724]" />
                  <h3 className="font-editorial text-lg font-bold text-[#18212D]">
                    {t(district.name, lang)}, {t(district.stateName, lang)}
                  </h3>
                </div>
                <p className="text-xs text-[#525E6B] mt-0.5">{t(district.tagline, lang)}</p>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#FAF7F2] border border-[#E2D9CC] text-[#525E6B] self-start">
                {t(district.boundaryVintage, lang)}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#3C4B57] mt-3 leading-relaxed bg-[#FAF7F2] p-3 rounded-lg border border-[#EAE2D6]">
              {t(district.boundaryNote, lang)}
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
