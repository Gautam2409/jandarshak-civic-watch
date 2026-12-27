import React from 'react';
import { CheckCircle2, Compass, Landmark, Gift, Building2 } from 'lucide-react';
import { CivicProvider, useCivic } from './context/CivicContext';
import { Header } from './components/Header';
import { LocalityResolver } from './components/LocalityResolver';
import { HomeDoors } from './components/HomeDoors';
import { GrievanceRouter } from './components/GrievanceRouter';
import { ParliamentWatch } from './components/ParliamentWatch';
import { AssemblyWatch } from './components/AssemblyWatch';
import { ProjectsTracker } from './components/ProjectsTracker';
import { SchemeFinder } from './components/SchemeFinder';
import { AreaMissions } from './components/AreaMissions';
import { TendersTracker } from './components/TendersTracker';
import { ShareModal } from './components/ShareModal';
import { UI, t } from './i18n/translations';

const MandatoryOverviewCards: React.FC = () => {
  const { lang, indiaIndex } = useCivic();
  const steps = [
    {
      icon: <Compass className="w-5 h-5 text-[#C2410C]" />,
      title: {
        en: '1. Select Your Constituency or District',
        hi: '1. अपना लोकसभा क्षेत्र या जिला चुनें',
      },
      desc: {
        en: 'Covers all 543 Lok Sabha seats, 658 administrative districts, and 4,123 Assembly segments across 36 States & UTs.',
        hi: 'सभी 36 राज्यों/केंद्र शासित प्रदेशों की 543 लोकसभा सीटें, 658 जिले और 4,123 विधानसभा क्षेत्र शामिल।',
      },
    },
    {
      icon: <Landmark className="w-5 h-5 text-[#1D4ED8]" />,
      title: {
        en: '2. Track Your MP, MLAs & Legislative Records',
        hi: '2. अपने सांसद, विधायक और सदन के सवाल देखें',
      },
      desc: {
        en: 'See 18th Lok Sabha Q&As with verbatim Digital Sansad PDF links, plus your area’s elected MLAs & Vidhan Sabha portals.',
        hi: 'मूल डिजिटल संसद PDF लिंक के साथ 18वीं लोकसभा के सवाल-जवाब और आपके क्षेत्र के सभी निर्वाचित विधायक।',
      },
    },
    {
      icon: <Building2 className="w-5 h-5 text-[#0F172A]" />,
      title: {
        en: '3. Inspect Map Projects & Procurement',
        hi: '3. इंटरैक्टिव नक्शे पर प्रोजेक्ट्स व टेंडर देखें',
      },
      desc: {
        en: 'Track NHAI highways, Metro, AIIMS, Railways, MPLADS eSakshi portals, and State e-Procurement opportunities.',
        hi: 'हाईवे, मेट्रो, एम्स, रेलवे की प्रगति व बजट नक्शे पर देखें और सरकारी ई-टेंडर पोर्टल जानें।',
      },
    },
    {
      icon: <Gift className="w-5 h-5 text-[#047857]" />,
      title: {
        en: '4. Claim Central + State Welfare Schemes',
        hi: '4. केंद्र व अपने राज्य की सरकारी योजनाएं पाएं',
      },
      desc: {
        en: 'Filter 580+ high-impact schemes from myScheme.gov.in with strict eligibility rules and statutory CM helpline links.',
        hi: 'पात्रता प्रश्नों से केंद्र व अपने राज्य की योजनाएं छांटें और सीधे आधिकारिक पोर्टल से आवेदन करें।',
      },
    },
  ];

  return (
    <section className="rounded-2xl bg-white border border-[#DCE3EC] p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#047857]">
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {lang === 'hi'
                ? 'क्षेत्र चुनना क्यों अनिवार्य है?'
                : 'Why Selecting Your Constituency or District Comes First'}
            </span>
          </span>
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#0F172A] mt-1">
            {lang === 'hi'
              ? 'ऊपर अपना क्षेत्र चुनें — हम केवल आपके इलाके से जुड़ी सटीक जानकारी दिखाएंगे'
              : 'Pick your area above to unlock hyper-relevant records without nationwide clutter'}
          </h2>
        </div>
        {indiaIndex && (
          <div className="flex flex-wrap gap-2 text-xs font-bold shrink-0">
            <span className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] text-[#1D4ED8]">
              {indiaIndex.totalLokSabhaSeats} {lang === 'hi' ? 'लोकसभा' : 'Lok Sabha'}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#FFF7ED] text-[#C2410C]">
              {indiaIndex.totalAssemblySeats.toLocaleString('en-IN')} {lang === 'hi' ? 'विधायक' : 'MLAs'}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#ECFDF5] text-[#047857]">
              {indiaIndex.totalStates} {lang === 'hi' ? 'राज्य / UT' : 'States & UTs'}
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {steps.map((s, idx) => (
          <div key={idx} className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2">
            <div className="w-9 h-9 rounded-lg bg-white border border-[#DCE3EC] flex items-center justify-center shadow-2xs">
              {s.icon}
            </div>
            <h3 className="text-sm font-bold text-[#0F172A] leading-snug">{t(s.title, lang)}</h3>
            <p className="text-xs text-[#475569] leading-relaxed">{t(s.desc, lang)}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

const MainShell: React.FC = () => {
  const { lang, activeTab, selectedLocality, activeStatePack } = useCivic();

  const renderGatedTab = (
    tabLabel: { en: string; hi: string },
    content: React.ReactNode
  ) => {
    if (!selectedLocality || !activeStatePack) {
      return (
        <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10 space-y-6">
          <LocalityResolver gateTabLabel={tabLabel} />
          <MandatoryOverviewCards />
        </div>
      );
    }
    return <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10">{content}</div>;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-[#0F172A] overflow-x-clip">
      <Header />

      <main className="flex-1">
        {activeTab === 'home' && (
          <div>
            <div className="hero-mesh text-white border-b border-[#1E293B]">
              <div className="max-w-6xl mx-auto px-4 pt-6 pb-14 sm:pt-11 sm:pb-20">
                <div className="max-w-3xl">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[#FDBA74] text-[11px] sm:text-xs font-bold tracking-wide">
                    {t(UI.hero.eyebrow, lang)}
                  </span>
                  <h1 className="font-editorial text-2xl sm:text-5xl font-bold text-white tracking-tight leading-[1.16] mt-3">
                    {t(UI.hero.headline, lang)}
                  </h1>
                  <p className="text-xs sm:text-base text-[#CBD5E1] mt-2.5 sm:mt-3.5 leading-relaxed">
                    {t(UI.hero.subtext, lang)}
                  </p>
                </div>
              </div>
            </div>

            <div className="max-w-6xl mx-auto px-3 sm:px-4 -mt-8 sm:-mt-11 pb-12 space-y-8 sm:space-y-10">
              <LocalityResolver />
              {selectedLocality && activeStatePack ? (
                <>
                  <HomeDoors />
                  <GrievanceRouter />
                </>
              ) : (
                <MandatoryOverviewCards />
              )}
            </div>
          </div>
        )}

        {activeTab === 'parliament' &&
          renderGatedTab(UI.nav.parliament, <ParliamentWatch />)}

        {activeTab === 'assembly' &&
          renderGatedTab(UI.nav.assembly, <AssemblyWatch />)}

        {activeTab === 'projects' &&
          renderGatedTab(UI.nav.projects, <ProjectsTracker />)}

        {activeTab === 'schemes' &&
          renderGatedTab(UI.nav.schemes, <SchemeFinder />)}

        {activeTab === 'area_schemes' &&
          renderGatedTab(UI.nav.areaSchemes, <AreaMissions />)}

        {activeTab === 'tenders' &&
          renderGatedTab(UI.nav.tenders, <TendersTracker />)}
      </main>

      {/* Editorial Footer */}
      <footer className="bg-[#0F172A] text-[#CBD5E1] mt-12 pb-20 md:pb-0">
        <div className="max-w-6xl mx-auto px-4 py-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <span className="font-editorial text-xl font-bold text-white">
                {t(UI.brand.name, lang)}
              </span>
              <span className="ml-2 text-xs text-[#FDBA74]">{t(UI.brand.subtitle, lang)}</span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <a
                href="https://sansad.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white underline underline-offset-2"
              >
                Digital Sansad
              </a>
              <a
                href="https://www.eci.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white underline underline-offset-2"
              >
                ECI
              </a>
              <a
                href="https://neva.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white underline underline-offset-2"
              >
                NeVA Vidhan Sabha
              </a>
              <a
                href="https://www.cspm.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white underline underline-offset-2"
              >
                MoSPI PAIMANA
              </a>
              <a
                href="https://mplads.mospi.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white underline underline-offset-2"
              >
                MPLADS eSakshi
              </a>
              <a
                href="https://www.myscheme.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white underline underline-offset-2"
              >
                myScheme.gov.in
              </a>
              <a
                href="https://pgportal.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white underline underline-offset-2"
              >
                CPGRAMS
              </a>
            </div>
          </div>
          <p className="text-xs text-[#94A3B8] leading-relaxed max-w-4xl">
            {t(UI.trust.footerNote, lang)}
          </p>
        </div>
      </footer>

      <ShareModal />
    </div>
  );
};

export default function App() {
  return (
    <CivicProvider>
      <MainShell />
    </CivicProvider>
  );
}
