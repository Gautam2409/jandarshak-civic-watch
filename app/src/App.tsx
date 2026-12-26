import React from 'react';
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

const MainShell: React.FC = () => {
  const { lang, activeTab } = useCivic();

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-[#0F172A]">
      <Header />

      <main className="flex-1">
        {activeTab === 'home' && (
          <div>
            {/* High-contrast Deep Indigo Civic Hero — compact on mobile so search sits above the fold */}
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

            {/* Overlapping Crisp White Locality Search + Doors + Official Grievance Router */}
            <div className="max-w-6xl mx-auto px-3 sm:px-4 -mt-8 sm:-mt-11 pb-12 space-y-8 sm:space-y-10">
              <LocalityResolver />
              <HomeDoors />
              <GrievanceRouter />
            </div>
          </div>
        )}

        {activeTab === 'parliament' && (
          <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10">
            <ParliamentWatch />
          </div>
        )}

        {activeTab === 'assembly' && (
          <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10">
            <AssemblyWatch />
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10">
            <ProjectsTracker />
          </div>
        )}

        {activeTab === 'schemes' && (
          <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10">
            <SchemeFinder />
          </div>
        )}

        {activeTab === 'area_schemes' && (
          <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10">
            <AreaMissions />
          </div>
        )}

        {activeTab === 'tenders' && (
          <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10">
            <TendersTracker />
          </div>
        )}
      </main>

      {/* Editorial Footer (extra bottom padding on mobile for fixed bottom navigation bar) */}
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
                href="https://saralharyana.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white underline underline-offset-2"
              >
                Saral Haryana
              </a>
              <a
                href="https://sso.rajasthan.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white underline underline-offset-2"
              >
                Rajasthan SSO / e-Mitra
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
