import React from 'react';
import { ArrowRight, Briefcase, Building2, Gift, Info, Landmark, MapPin, ScrollText } from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { UI, t } from '../i18n/translations';
import { PARLIAMENT_ITEMS } from '../data/parliament';
import { ASSEMBLY_ITEMS } from '../data/assembly';
import { PROJECTS } from '../data/projects';
import { SCHEMES } from '../data/schemes';
import { BUSINESS_TENDERS } from '../data/tenders';
import { DISTRICTS } from '../data/geographies';
import { formatCrore } from '../i18n/formatters';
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
    districtFilter,
    setDistrictFilter,
    setLocalityScope,
  } = useCivic();

  const activeDistrict =
    selectedLocality?.districtId ?? (districtFilter === 'all' ? null : districtFilter);

  const parlCount = selectedLocality
    ? PARLIAMENT_ITEMS.filter((item) => matchesLocalityParliament(item, selectedLocality)).length
    : PARLIAMENT_ITEMS.filter((item) =>
        activeDistrict ? item.geoTags.districts.includes(activeDistrict) : true
      ).length;

  const asmCount = selectedLocality
    ? ASSEMBLY_ITEMS.filter((item) => matchesLocalityAssembly(item, selectedLocality)).length
    : ASSEMBLY_ITEMS.filter((item) =>
        activeDistrict ? item.geoTags.districts.includes(activeDistrict) : true
      ).length;

  const filteredProjects = selectedLocality
    ? PROJECTS.filter((p) => matchesLocalityProject(p, selectedLocality))
    : PROJECTS.filter((p) => (activeDistrict ? p.districtId === activeDistrict : true));

  const totalProjectValueCr = filteredProjects.reduce(
    (sum, p) => sum + (p.revisedCostCr ?? p.sanctionedCostCr),
    0
  );

  const activeState = activeDistrict ? DISTRICTS[activeDistrict].stateId : null;
  const schemeCount = SCHEMES.filter(
    (s) => s.kind === 'person' && (activeState ? s.rules.states.includes(activeState) : true)
  ).length;

  const doors = [
    {
      id: 'parliament' as const,
      icon: <Landmark className="w-6 h-6 text-[#1D4ED8]" />,
      accentBg: 'bg-[#EFF6FF]',
      topBar: 'border-t-4 border-t-[#1D4ED8]',
      ctaColor: 'text-[#1D4ED8]',
      stat:
        lang === 'hi'
          ? `${parlCount} संसद रिकॉर्ड (लोकसभा / राज्यसभा)`
          : `${parlCount} Parliament records (LS / RS)`,
      title: { en: 'What is my MP doing in Parliament?', hi: 'मेरे सांसद संसद में क्या कर रहे हैं?' },
      desc: {
        en: 'Lok Sabha & Rajya Sabha questions, Rule 377 mentions, and Union Ministry replies concerning Rewari & Jaipur — with who asked and who answered.',
        hi: 'रेवाड़ी और जयपुर से जुड़े लोकसभा व राज्यसभा के सवाल, नियम 377 और केंद्रीय मंत्रालयों के जवाब — किसने पूछा और किसने उत्तर दिया।',
      },
      cta: UI.doors.parliament.cta,
    },
    {
      id: 'assembly' as const,
      icon: <ScrollText className="w-6 h-6 text-[#C2410C]" />,
      accentBg: 'bg-[#FFF7ED]',
      topBar: 'border-t-4 border-t-[#C2410C]',
      ctaColor: 'text-[#C2410C]',
      stat:
        lang === 'hi'
          ? `${asmCount} विधानसभा रिकॉर्ड (हरियाणा / राजस्थान)`
          : `${asmCount} Vidhan Sabha records`,
      title: { en: 'What is my MLA doing in the Assembly?', hi: 'मेरे विधायक विधानसभा में क्या कर रहे हैं?' },
      desc: {
        en: 'Haryana & Rajasthan Vidhan Sabha questions, calling-attention motions, and state budgets covering HSVP, JDA, local water, drainage, and state hospitals.',
        hi: 'हरियाणा व राजस्थान विधानसभा में स्थानीय सड़कों, पेयजल, निकासी, HSVP/JDA, राज्य अस्पतालों और बजट पर विधायकों के सवाल व जवाब।',
      },
      cta: { en: 'Open Assembly Watch', hi: 'विधानसभा रिकॉर्ड देखें' },
    },
    {
      id: 'projects' as const,
      icon: <Building2 className="w-6 h-6 text-[#0F172A]" />,
      accentBg: 'bg-[#F1F5F9]',
      topBar: 'border-t-4 border-t-[#0F172A]',
      ctaColor: 'text-[#0F172A]',
      stat:
        lang === 'hi'
          ? `${filteredProjects.length} परियोजनाएं · ${formatCrore(totalProjectValueCr, lang)}`
          : `${filteredProjects.length} works · ${formatCrore(totalProjectValueCr, lang)}`,
      title: UI.doors.projects.title,
      desc: {
        en: 'Both Central (NHAI, Railways, AIIMS) and State (HSVP, JDA, PHED, RIICO) works — real budgets, progress bars, delays, and interactive map pins.',
        hi: 'केंद्र (NHAI, रेलवे, एम्स) और राज्य (HSVP, JDA, PHED, RIICO) दोनों की परियोजनाएं — बजट, प्रगति, देरी और इंटरैक्टिव नक्शे के साथ।',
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
          ? `${schemeCount} व्यक्तिगत योजनाएं + 6 जिला मिशन`
          : `${schemeCount} personal schemes + 6 area missions`,
      title: UI.doors.schemes.title,
      desc: UI.doors.schemes.desc,
      cta: UI.doors.schemes.cta,
    },
  ];

  return (
    <section className="mt-10 space-y-8">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#18212D]">
              {lang === 'hi'
                ? 'चार आसान रास्ते — बिना किसी सरकारी उलझन के'
                : 'Four simple doors — no department jargon'}
            </h2>
            {selectedLocality && (
              <p className="text-xs sm:text-sm text-[#525E6B] mt-1">
                {lang === 'hi'
                  ? `${t(selectedLocality.name, lang)} के अनुसार फ़िल्टर किया गया`
                  : `Tailored to ${t(selectedLocality.name, lang)}`}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {doors.map((door) => (
            <button
              key={door.id}
              onClick={() => {
                if (selectedLocality && (door.id === 'parliament' || door.id === 'assembly' || door.id === 'projects')) {
                  setLocalityScope('locality');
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
              {lang === 'hi' ? 'स्थानीय उद्यमियों व सप्लायर्स के लिए' : 'For Local Businesses, Vendors & Contractors'}
            </span>
            <h3 className="font-editorial text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5">
              {lang === 'hi'
                ? 'सरकारी टेंडर और व्यापार अवसर (सोलर, आईटी, मेडिकल, रेलवे व सिविल)'
                : 'Track Open & Upcoming Govt Tenders Across Solar, IT, Medical, Water & Metro'}
            </h3>
            <p className="text-xs sm:text-sm text-[#475569] mt-1">
              {lang === 'hi'
                ? `${BUSINESS_TENDERS.length} प्रमुख स्थानीय निविदाएं व आगामी पैकेज — जानें कौन बोली लगा सकता है और कौन से कागज़ात तैयार रखने हैं।`
                : `${BUSINESS_TENDERS.length} tracked local procurement packages — see who qualifies and prepare registrations before deadlines.`}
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

      {/* Two-District Civic Context Strip */}
      <div className="rounded-2xl bg-[#F3EDE3] border border-[#D8CFC2] p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#525E6B] mb-4">
          <Info className="w-4 h-4 text-[#B54724]" />
          <span>
            {lang === 'hi'
              ? 'दोनों जिलों की प्रशासनिक व चुनावी समझ (क्यों इलाका चुनना ज़रूरी है)'
              : 'Why Geography Comes First — Two Districts at a Glance'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(['rewari', 'jaipur'] as const).map((dId) => {
            const d = DISTRICTS[dId];
            const dProjects = PROJECTS.filter((p) => p.districtId === dId).length;
            const dParl = PARLIAMENT_ITEMS.filter((p) => p.geoTags.districts.includes(dId)).length;
            const dAsm = ASSEMBLY_ITEMS.filter((a) => a.geoTags.districts.includes(dId)).length;
            const isSelected = activeDistrict === dId;

            return (
              <div
                key={dId}
                className={`rounded-xl bg-white p-4 border transition-all ${
                  isSelected ? 'border-[#18212D] ring-1 ring-[#18212D]' : 'border-[#E2D9CC]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#B54724]" />
                      <h3 className="font-editorial text-lg font-bold text-[#18212D]">
                        {t(d.name, lang)}, {t(d.stateName, lang)}
                      </h3>
                    </div>
                    <p className="text-xs text-[#525E6B] mt-0.5">{t(d.tagline, lang)}</p>
                  </div>
                  <button
                    onClick={() => {
                      setDistrictFilter(dId);
                      setActiveTab('projects');
                    }}
                    className="text-xs font-semibold text-[#214A70] hover:text-[#B54724] shrink-0 cursor-pointer"
                  >
                    {lang === 'hi' ? 'देखें →' : 'Explore →'}
                  </button>
                </div>

                <p className="text-xs text-[#3C4B57] mt-3 leading-relaxed bg-[#FAF7F2] p-3 rounded-lg border border-[#EAE2D6]">
                  {t(d.boundaryNote, lang)}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-medium text-[#525E6B]">
                  <span className="px-2 py-0.5 rounded bg-[#E8F0F8] text-[#214A70]">
                    {dParl} {lang === 'hi' ? 'संसद' : 'Parliament'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#FBF1E1] text-[#8A500D]">
                    {dAsm} {lang === 'hi' ? 'विधानसभा' : 'Assembly'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#F9EAE4] text-[#B54724]">
                    {dProjects} {lang === 'hi' ? 'प्रोजेक्ट्स' : 'Projects'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#E5F3ED] text-[#1E6B52]">
                    {t(d.stateIdentityRail.portalName, lang)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
