import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building,
  Building2,
  CheckCircle2,
  ExternalLink,
  Gift,
  IdCard,
  Landmark,
  MapPin,
  ScrollText,
  Search,
  Share2,
  UserCheck,
  X,
} from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { AUTHORITIES, DISTRICTS, LOCALITIES, QUICK_PICK_IDS } from '../data/geographies';
import { REPRESENTATIVES } from '../data/representatives';
import { PARLIAMENT_ITEMS } from '../data/parliament';
import { ASSEMBLY_ITEMS } from '../data/assembly';
import { PROJECTS } from '../data/projects';
import { SCHEMES } from '../data/schemes';
import { UI, t } from '../i18n/translations';
import { searchLocalities } from '../utils/search';
import {
  matchesLocalityAssembly,
  matchesLocalityParliament,
  matchesLocalityProject,
} from '../utils/localityMatch';
import { Locality } from '../types/civic';
import { SourceBadge } from './SourceBadge';

export const LocalityResolver: React.FC = () => {
  const {
    lang,
    selectedLocality,
    setSelectedLocality,
    setActiveTab,
    setLocalityScope,
    openShare,
  } = useCivic();
  const [query, setQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const matches = useMemo(() => searchLocalities(LOCALITIES, query).slice(0, 8), [query]);
  const quickPicks = useMemo(
    () => QUICK_PICK_IDS.map((id) => LOCALITIES.find((l) => l.id === id)).filter(Boolean) as Locality[],
    []
  );

  const handleSelect = (loc: Locality) => {
    setSelectedLocality(loc);
    setQuery('');
    setIsDropdownOpen(false);
  };

  const mp = selectedLocality ? REPRESENTATIVES[selectedLocality.mpId] : null;
  const mla = selectedLocality ? REPRESENTATIVES[selectedLocality.mlaId] : null;
  const district = selectedLocality ? DISTRICTS[selectedLocality.districtId] : null;
  const agencies = selectedLocality
    ? selectedLocality.authorityIds.map((id) => AUTHORITIES[id]).filter(Boolean)
    : [];

  // Live locality-filtered counts for the in-card quick jump bar
  const localityMetrics = useMemo(() => {
    if (!selectedLocality) return null;
    const parl = PARLIAMENT_ITEMS.filter((item) => matchesLocalityParliament(item, selectedLocality));
    const asm = ASSEMBLY_ITEMS.filter((item) => matchesLocalityAssembly(item, selectedLocality));
    const projs = PROJECTS.filter((p) => matchesLocalityProject(p, selectedLocality));
    const schemes = SCHEMES.filter(
      (s) => s.kind === 'person' && s.rules.states.includes(selectedLocality.stateId)
    );
    return {
      parlCount: parl.length,
      asmCount: asm.length,
      projCount: projs.length,
      schemeCount: schemes.length,
    };
  }, [selectedLocality]);

  const handleShareLocality = () => {
    if (!selectedLocality || !mp || !mla || !district) return;
    const title =
      lang === 'hi'
        ? `📍 ${selectedLocality.name.hi} — आपके जनप्रतिनिधि (जनदर्शक)`
        : `📍 ${selectedLocality.name.en} — Elected Representatives (JanDarshak)`;
    const body =
      lang === 'hi'
        ? `सांसद (लोकसभा): ${mp.name.hi} (${mp.party}) — ${selectedLocality.lokSabhaName.hi}\nविधायक (विधानसभा): ${mla.name.hi} (${mla.party}) — ${selectedLocality.assemblyName.hi}\nजिला: ${district.name.hi}, ${district.stateName.hi}\nमुख्य योजना पोर्टल: ${district.stateIdentityRail.portalName.hi}`
        : `MP (Lok Sabha): ${mp.name.en} (${mp.party}) — ${selectedLocality.lokSabhaName.en}\nMLA (Assembly): ${mla.name.en} (${mla.party}) — ${selectedLocality.assemblyName.en}\nDistrict: ${district.name.en}, ${district.stateName.en}\nState Schemes Portal: ${district.stateIdentityRail.portalName.en}`;
    openShare({
      title,
      body,
      pathQuery: `lang=${lang}&area=${selectedLocality.id}`,
    });
  };

  return (
    <section className="relative">
      {/* Search Card */}
      <div className="bg-white rounded-2xl border border-[#D8CFC2] shadow-sm p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <label
            htmlFor="locality-search"
            className="text-xs font-bold uppercase tracking-wider text-[#B54724] flex items-center gap-1.5"
          >
            <MapPin className="w-4 h-4" />
            <span>{t(UI.resolver.label, lang)}</span>
          </label>
          {selectedLocality && (
            <button
              onClick={() => setSelectedLocality(null)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#525E6B] hover:text-[#18212D] cursor-pointer self-start sm:self-auto"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t(UI.resolver.clearSelection, lang)}</span>
            </button>
          )}
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-5 h-5 text-[#525E6B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="locality-search"
            type="text"
            value={query}
            onFocus={() => setIsDropdownOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsDropdownOpen(true);
            }}
            placeholder={t(UI.resolver.placeholder, lang)}
            className="w-full pl-11 pr-10 py-3.5 rounded-xl bg-[#FAF7F2] border border-[#C9BCAE] focus:border-[#B54724] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B54724]/15 text-sm sm:text-base text-[#18212D] placeholder:text-[#78838F] transition-all"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#525E6B] hover:bg-[#EAE2D6] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Dropdown results */}
          {isDropdownOpen && (query.trim().length > 0 || !selectedLocality) && (
            <div className="mt-2 rounded-xl bg-white border border-[#C9BCAE] shadow-lg overflow-hidden max-h-80 overflow-y-auto z-30">
              {matches.length === 0 ? (
                <div className="p-4 text-sm text-[#525E6B]">{t(UI.resolver.noResults, lang)}</div>
              ) : (
                <ul className="divide-y divide-[#F0E9DE]">
                  {matches.map((loc) => {
                    const dist = DISTRICTS[loc.districtId];
                    const isSelected = selectedLocality?.id === loc.id;
                    return (
                      <li key={loc.id}>
                        <button
                          onClick={() => handleSelect(loc)}
                          className={`w-full text-left px-4 py-3 hover:bg-[#FAF7F2] transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                            isSelected ? 'bg-[#F9EAE4]/60' : ''
                          }`}
                        >
                          <div>
                            <div className="font-semibold text-sm text-[#18212D]">
                              {t(loc.name, lang)}
                            </div>
                            <div className="text-xs text-[#525E6B] mt-0.5">
                              {t(loc.assemblyName, lang)} · {t(loc.lokSabhaName, lang)} ·{' '}
                              {t(dist.stateName, lang)}
                              {loc.pinHint ? ` · PIN ${loc.pinHint}` : ''}
                            </div>
                          </div>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                              loc.districtId === 'rewari'
                                ? 'bg-[#E8F0F8] text-[#214A70]'
                                : 'bg-[#F9EAE4] text-[#B54724]'
                            }`}
                          >
                            {t(dist.name, lang)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {isDropdownOpen && (
                <div className="px-4 py-2 bg-[#FAF7F2] border-t border-[#EAE2D6] flex justify-end">
                  <button
                    onClick={() => setIsDropdownOpen(false)}
                    className="text-xs font-medium text-[#525E6B] hover:text-[#18212D] cursor-pointer"
                  >
                    {lang === 'hi' ? 'सूची बंद करें' : 'Close list'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quick pick chips — single horizontal swipe rail on mobile, clean wrap on desktop */}
        <div className="mt-3.5 flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5">
          <span className="text-xs font-medium text-[#525E6B] shrink-0">{t(UI.resolver.quickPicks, lang)}</span>
          {quickPicks.map((loc) => {
            const active = selectedLocality?.id === loc.id;
            return (
              <button
                key={loc.id}
                onClick={() => handleSelect(loc)}
                className={`px-3 py-1.5 sm:py-1 rounded-full text-xs font-medium border transition-all cursor-pointer focus:outline-none shrink-0 ${
                  active
                    ? 'bg-[#0F172A] text-white border-[#0F172A] font-bold'
                    : 'bg-[#FAF7F2] text-[#18212D] border-[#D8CFC2] hover:border-[#B54724] hover:text-[#B54724]'
                }`}
              >
                {t(loc.name, lang).split('(')[0].split('/')[0].trim()}
              </button>
            );
          })}
        </div>
      </div>

      {/* RESOLVED MAGIC RESULT CARD */}
      {selectedLocality && mp && mla && district && localityMetrics && (
        <div className="mt-5 rounded-2xl bg-white border-2 border-[#18212D] shadow-md overflow-hidden">
          {/* Resolved Header */}
          <div className="bg-[#18212D] text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#F2B8A2]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t(UI.resolver.yourRepsTitle, lang)}</span>
              </div>
              <h2 className="font-editorial text-xl sm:text-2xl font-bold mt-1">
                {t(selectedLocality.name, lang)}
              </h2>
              <p className="text-xs text-[#D1C9BC] mt-0.5">
                {t(district.name, lang)}, {t(district.stateName, lang)} ·{' '}
                {t(selectedLocality.assemblyName, lang)} · {t(selectedLocality.lokSabhaName, lang)}
              </p>
            </div>
            <button
              onClick={handleShareLocality}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold transition-colors cursor-pointer self-start sm:self-center shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{t(UI.resolver.shareCard, lang)}</span>
            </button>
          </div>

          {/* IN-CARD FILTERED JUMP STRIP: Directly links to filtered Parliament, Projects & Schemes for this exact locality */}
          <div className="bg-[#F3EDE3] border-b border-[#D8CFC2] px-5 py-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#525E6B] mb-2.5">
              {lang === 'hi'
                ? `${t(selectedLocality.assemblyName, lang)} व ${t(selectedLocality.lokSabhaName, lang)} के अनुसार फ़िल्टर किया गया डेटा:`
                : `Constituency & district records for ${t(selectedLocality.assemblyName, lang)} / ${t(selectedLocality.lokSabhaName, lang)}:`}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <button
                onClick={() => {
                  setLocalityScope('locality');
                  setActiveTab('parliament');
                }}
                className="group flex items-center justify-between gap-2 p-3 rounded-xl bg-white border border-[#C5D8EC] hover:border-[#214A70] hover:shadow-xs transition-all text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#E8F0F8] text-[#214A70] flex items-center justify-center shrink-0">
                    <Landmark className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#18212D] group-hover:text-[#214A70] truncate">
                      {localityMetrics.parlCount}{' '}
                      {lang === 'hi' ? 'संसद रिकॉर्ड' : 'Parliament'}
                    </div>
                    <div className="text-[11px] text-[#525E6B] truncate">
                      {t(selectedLocality.lokSabhaName, lang)}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#214A70] shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                onClick={() => {
                  setLocalityScope('locality');
                  setActiveTab('assembly');
                }}
                className="group flex items-center justify-between gap-2 p-3 rounded-xl bg-white border border-[#EAD2AC] hover:border-[#A66316] hover:shadow-xs transition-all text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#FBF1E1] text-[#A66316] flex items-center justify-center shrink-0">
                    <ScrollText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#18212D] group-hover:text-[#A66316] truncate">
                      {localityMetrics.asmCount}{' '}
                      {lang === 'hi' ? 'विधानसभा रिकॉर्ड' : 'Vidhan Sabha'}
                    </div>
                    <div className="text-[11px] text-[#525E6B] truncate">
                      {t(selectedLocality.assemblyName, lang)}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#A66316] shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                onClick={() => {
                  setLocalityScope('locality');
                  setActiveTab('projects');
                }}
                className="group flex items-center justify-between gap-2 p-3 rounded-xl bg-white border border-[#EBC7B8] hover:border-[#B54724] hover:shadow-xs transition-all text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#F9EAE4] text-[#B54724] flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#18212D] group-hover:text-[#B54724] truncate">
                      {localityMetrics.projCount}{' '}
                      {lang === 'hi' ? 'प्रोजेक्ट्स (स्थानीय व कॉरिडोर)' : 'Projects (Local + Corridor)'}
                    </div>
                    <div className="text-[11px] text-[#525E6B] truncate">
                      {lang === 'hi' ? 'बजट, प्रगति और नक्शा देखें' : 'Inspect progress & map'}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#B54724] shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                onClick={() => setActiveTab('schemes')}
                className="group flex items-center justify-between gap-2 p-3 rounded-xl bg-white border border-[#C3E2D5] hover:border-[#1E6B52] hover:shadow-xs transition-all text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#E5F3ED] text-[#1E6B52] flex items-center justify-center shrink-0">
                    <Gift className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#18212D] group-hover:text-[#1E6B52] truncate">
                      {localityMetrics.schemeCount}{' '}
                      {lang === 'hi' ? 'व्यक्तिगत योजनाएं' : 'Personal Schemes'}
                    </div>
                    <div className="text-[11px] text-[#525E6B] truncate">
                      {t(district.stateName, lang)} + {lang === 'hi' ? 'केंद्र' : 'Central'}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#1E6B52] shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </div>

          {/* Boundary Vintage / Split Constituency Callout */}
          {(selectedLocality.administrativeDistrictNote ||
            selectedLocality.lokSabhaId === 'ls-rohtak' ||
            selectedLocality.lokSabhaId === 'ls-dausa' ||
            selectedLocality.lokSabhaId === 'ls-sikar') && (
            <div className="px-5 py-3 bg-[#FBF1E1] border-b border-[#EAD2AC] flex items-start gap-2.5 text-xs sm:text-sm text-[#6E400C]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#A66316]" />
              <div>
                <span className="font-bold">{t(UI.resolver.boundaryAlertTitle, lang)}: </span>
                <span>
                  {selectedLocality.administrativeDistrictNote
                    ? t(selectedLocality.administrativeDistrictNote, lang)
                    : t(district.boundaryNote, lang)}
                </span>
              </div>
            </div>
          )}

          {/* MP & MLA Grid */}
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* MP Card */}
            <div className="rounded-xl bg-[#FAF7F2] border border-[#E2D9CC] p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#214A70]">
                    <Landmark className="w-3.5 h-3.5" />
                    {t(UI.resolver.mpLabel, lang)}
                  </span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#E8F0F8] text-[#214A70]">
                    {mp.party}
                  </span>
                </div>
                <h3 className="font-editorial text-xl font-bold text-[#18212D] mt-2">
                  {t(mp.name, lang)}
                </h3>
                <p className="text-xs font-medium text-[#525E6B] mt-0.5">
                  {t(mp.constituencyName, lang)} · {mp.term}
                </p>
                {mp.ministerialPortfolio && (
                  <p className="mt-2 text-xs font-medium text-[#8C3317] bg-[#F9EAE4] px-2.5 py-1.5 rounded-lg border border-[#EBC7B8]">
                    {t(mp.ministerialPortfolio, lang)}
                  </p>
                )}
                {mp.civicContextNote && (
                  <p className="mt-2 text-xs text-[#525E6B] leading-relaxed">
                    {t(mp.civicContextNote, lang)}
                  </p>
                )}
              </div>
              <div className="mt-3 pt-2.5 border-t border-[#E2D9CC] flex items-center justify-between">
                <a
                  href={mp.officialProfileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#214A70] hover:text-[#B54724]"
                >
                  <span>{t(UI.resolver.officialProfile, lang)}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <span className="text-[11px] text-[#525E6B]">{t(mp.house, lang)}</span>
              </div>
            </div>

            {/* MLA Card */}
            <div className="rounded-xl bg-[#FAF7F2] border border-[#E2D9CC] p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#B54724]">
                    <UserCheck className="w-3.5 h-3.5" />
                    {t(UI.resolver.mlaLabel, lang)}
                  </span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#F9EAE4] text-[#B54724]">
                    {mla.party}
                  </span>
                </div>
                <h3 className="font-editorial text-xl font-bold text-[#18212D] mt-2">
                  {t(mla.name, lang)}
                </h3>
                <p className="text-xs font-medium text-[#525E6B] mt-0.5">
                  {t(mla.constituencyName, lang)} · {mla.term}
                </p>
                {mla.ministerialPortfolio && (
                  <p className="mt-2 text-xs font-medium text-[#1E6B52] bg-[#E5F3ED] px-2.5 py-1.5 rounded-lg border border-[#C3E2D5]">
                    {t(mla.ministerialPortfolio, lang)}
                  </p>
                )}
                <p className="mt-2 text-xs text-[#525E6B] leading-relaxed">
                  {lang === 'hi'
                    ? 'सड़क, पानी, स्कूल, अस्पताल और राज्य योजनाओं से जुड़े स्थानीय काम विधानसभा और जिला प्रशासन के दायरे में आते हैं।'
                    : 'Local roads, state hospitals, water supply, schools, and state welfare schemes fall under your MLA and State Government.'}
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-[#E2D9CC] flex items-center justify-between">
                <a
                  href={mla.officialProfileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#214A70] hover:text-[#B54724]"
                >
                  <span>{t(UI.resolver.officialProfile, lang)}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <span className="text-[11px] text-[#525E6B]">{t(mla.house, lang)}</span>
              </div>
            </div>
          </div>

          {/* Local Civic Agencies + State Identity Rail */}
          <div className="px-5 pb-5 grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-xl border border-[#E2D9CC] p-4 bg-white">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#525E6B] mb-2.5">
                <Building className="w-3.5 h-3.5" />
                <span>{t(UI.resolver.authoritiesLabel, lang)}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {agencies.map((ag) => (
                  <a
                    key={ag.id}
                    href={ag.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group p-2.5 rounded-lg bg-[#FAF7F2] hover:bg-[#F3EDE3] border border-[#EAE2D6] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-[#18212D] group-hover:text-[#B54724]">
                        {ag.shortName}
                      </span>
                      <ExternalLink className="w-3 h-3 text-[#525E6B]" />
                    </div>
                    <p className="text-[11px] text-[#525E6B] mt-0.5 leading-snug">
                      {t(ag.role, lang)}
                    </p>
                  </a>
                ))}
              </div>
            </div>

            {/* State Identity Rail */}
            <div className="rounded-xl border border-[#C3E2D5] bg-[#E5F3ED]/60 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1E6B52] mb-2">
                  <IdCard className="w-3.5 h-3.5" />
                  <span>{t(UI.resolver.identityRailLabel, lang)}</span>
                </div>
                <p className="text-sm font-bold text-[#18212D]">
                  {t(district.stateIdentityRail.idName, lang)}
                </p>
                <p className="text-xs text-[#3C4B57] mt-1.5 leading-relaxed">
                  {lang === 'hi' ? 'ऑफ़लाइन मदद:' : 'Offline help:'}{' '}
                  <strong>{t(district.stateIdentityRail.offlineCenter, lang)}</strong>
                </p>
              </div>
              <a
                href={district.stateIdentityRail.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1E6B52] hover:bg-[#175541] text-white text-xs font-semibold transition-colors"
              >
                <span>{t(district.stateIdentityRail.portalName, lang)}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="px-5 pb-4">
            <SourceBadge
              sources={[mp.source, mla.source]}
              lastVerified={mp.source.retrievedAt}
              lang={lang}
              compact
            />
          </div>
        </div>
      )}
    </section>
  );
};
