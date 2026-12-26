import React, { useEffect, useState } from 'react';
import { Briefcase, Building2, Compass, Gift, Landmark, Languages, MapPin, RefreshCw, ScrollText, X } from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { UI, t } from '../i18n/translations';
import { formatDate } from '../i18n/formatters';
import { ActiveTab } from '../types/civic';

export const Header: React.FC = () => {
  const { lang, toggleLang, activeTab, setActiveTab, selectedLocality, setSelectedLocality } = useCivic();
  const [lastRefreshedDate, setLastRefreshedDate] = useState<string | null>(null);

  useEffect(() => {
    fetch('./refresh-status.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.lastRefreshedDate) setLastRefreshedDate(data.lastRefreshedDate);
      })
      .catch(() => {
        // non-blocking
      });
  }, []);

  const navItems: { id: ActiveTab; matchIds?: ActiveTab[]; label: { en: string; hi: string }; icon: React.ReactNode }[] = [
    { id: 'home', label: UI.nav.home, icon: <Compass className="w-4 h-4" /> },
    { id: 'parliament', label: UI.nav.parliament, icon: <Landmark className="w-4 h-4" /> },
    { id: 'assembly', label: UI.nav.assembly, icon: <ScrollText className="w-4 h-4" /> },
    { id: 'projects', label: UI.nav.projects, icon: <Building2 className="w-4 h-4" /> },
    { id: 'schemes', matchIds: ['schemes', 'area_schemes'], label: UI.nav.schemes, icon: <Gift className="w-4 h-4" /> },
    { id: 'tenders', label: UI.nav.tenders, icon: <Briefcase className="w-4 h-4" /> },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#DCE3EC] shadow-2xs">
        {/* Prominent Last Updated & Provenance Strip (visible on BOTH mobile and desktop) */}
        <div className="bg-[#0F172A] text-[#E2E8F0] text-[11px] sm:text-xs py-1.5 px-3 sm:px-4">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-white shrink-0">
              <span className="w-2 h-2 rounded-full bg-[#34D399]" />
              <RefreshCw className="w-3 h-3 text-[#6EE7B7]" />
              <span>
                {lang === 'hi'
                  ? `अंतिम अपडेट: ${formatDate(lastRefreshedDate ?? '2026-12-26', lang)}`
                  : `Last updated: ${formatDate(lastRefreshedDate ?? '2026-12-26', lang)}`}
              </span>
            </span>
            <span className="truncate text-[#94A3B8] text-[10px] sm:text-xs">
              {lang === 'hi'
                ? 'आधिकारिक पोर्टल संदर्भ · स्वतंत्र नागरिक गाइड'
                : 'Official portal references · Independent civic guide'}
            </span>
          </div>
        </div>

        {/* Main masthead bar — slim & crisp on mobile */}
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
          <button
            onClick={() => setActiveTab('home')}
            className="text-left group flex items-center gap-2 sm:gap-2.5 cursor-pointer shrink-0"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-[#C2410C] to-[#9A3412] text-white flex items-center justify-center font-editorial font-bold text-base sm:text-lg shadow-xs">
              {lang === 'hi' ? 'ज' : 'J'}
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-editorial text-lg sm:text-2xl font-bold tracking-tight text-[#0F172A] leading-none">
                  {t(UI.brand.name, lang)}
                </span>
                <span className="hidden xl:inline text-xs font-bold text-[#C2410C]">
                  {lang === 'en' ? 'जनदर्शक' : 'JanDarshak'}
                </span>
              </div>
              <p className="text-[10px] sm:text-xs text-[#475569] leading-tight mt-0.5 font-medium">
                {t(UI.brand.subtitle, lang)}
              </p>
            </div>
          </button>

          {/* Desktop navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-xl border border-[#DCE3EC]">
            {navItems.map((item) => {
              const active = item.matchIds ? item.matchIds.includes(activeTab) : activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs lg:text-sm transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0F172A] text-white font-bold shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A] font-semibold'
                  }`}
                >
                  {item.icon}
                  <span>{t(item.label, lang)}</span>
                </button>
              );
            })}
          </nav>

          {/* Right controls: Selected Locality pill (visible on mobile too!) + EN/HI Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {selectedLocality && (
              <div className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg bg-[#FFF7ED] border border-[#FDBA74] text-[11px] sm:text-xs font-bold text-[#9A3412] max-w-[115px] sm:max-w-[175px]">
                <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-[#C2410C]" />
                <span className="truncate">{t(selectedLocality.name, lang).split('(')[0].split('/')[0].trim()}</span>
                <button
                  onClick={() => setSelectedLocality(null)}
                  aria-label="Clear locality"
                  className="p-0.5 rounded hover:bg-[#FED7AA] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            <button
              onClick={toggleLang}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border-2 border-[#0F172A] bg-white hover:bg-[#0F172A] hover:text-white text-[#0F172A] text-xs sm:text-sm font-bold transition-colors cursor-pointer shrink-0"
              title="Switch Language / भाषा बदलें"
            >
              <Languages className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>{lang === 'en' ? 'हिन्दी' : 'EN'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Native-Style Fixed Bottom Navigation Bar for Mobile Phones */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-[#CBD5E1] shadow-[0_-4px_16px_rgba(15,23,42,0.08)] px-1 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-6 gap-0.5">
          {navItems.map((item) => {
            const active = item.matchIds ? item.matchIds.includes(activeTab) : activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-0.5 rounded-xl min-h-[50px] text-[10px] transition-colors cursor-pointer ${
                  active ? 'bg-[#0F172A] text-white font-bold shadow-xs' : 'text-[#475569] font-medium'
                }`}
              >
                {item.icon}
                <span className="truncate max-w-full leading-none mt-0.5">{t(item.label, lang)}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
