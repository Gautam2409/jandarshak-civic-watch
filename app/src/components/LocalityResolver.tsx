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
  Loader2,
  MapPin,
  ScrollText,
  Search,
  Share2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { UI, t } from '../i18n/translations';
import { searchIndiaEntries } from '../utils/search';
import {
  matchesLocalityAssembly,
  matchesLocalityParliament,
  matchesLocalityProject,
} from '../utils/localityMatch';
import { IndiaSearchEntry, Representative } from '../types/civic';
import { SourceBadge } from './SourceBadge';

interface LocalityResolverProps {
  /** When rendered as the mandatory gate on Parliament/Assembly/Projects/Schemes/Tenders tabs */
  gateTabLabel?: { en: string; hi: string };
}

export const LocalityResolver: React.FC<LocalityResolverProps> = ({ gateTabLabel }) => {
  const {
    lang,
    indiaIndex,
    activeStatePack,
    isLoadingData,
    selectedLocality,
    selectAreaById,
    clearSelectedArea,
    setActiveTab,
    setLocalityScope,
    allSchemesForState,
    openShare,
  } = useCivic();

  const [selectedStateId, setSelectedStateId] = useState<string>(
    selectedLocality?.stateId ?? ''
  );
  const [query, setQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const entries = indiaIndex?.entries ?? [];
  const states = indiaIndex?.states ?? [];

  // Entries inside the chosen state for the clean Step-2 dropdown
  const stateEntries = useMemo(() => {
    const sid = selectedStateId || selectedLocality?.stateId || '';
    if (!sid) return { pcs: [], districts: [], localities: [] };
    const inState = entries.filter((e) => e.stateId === sid);
    return {
      pcs: inState.filter((e) => e.kind === 'pc').sort((a, b) => a.name.en.localeCompare(b.name.en)),
      districts: inState
        .filter((e) => e.kind === 'district')
        .sort((a, b) => a.name.en.localeCompare(b.name.en)),
      localities: inState
        .filter((e) => e.kind === 'locality')
        .sort((a, b) => a.name.en.localeCompare(b.name.en)),
    };
  }, [entries, selectedStateId, selectedLocality]);

  // Instant search results across all 543 LS seats, 658 Districts & Localities
  const matches = useMemo(
    () => searchIndiaEntries(entries, query, query.trim() ? undefined : selectedStateId || undefined).slice(0, 10),
    [entries, query, selectedStateId]
  );

  const quickPicks = useMemo(() => {
    if (!indiaIndex) return [];
    return indiaIndex.quickPickIds
      .map((id) => entries.find((e) => e.id === id))
      .filter(Boolean) as IndiaSearchEntry[];
  }, [indiaIndex, entries]);

  const handleSelectEntry = async (entryId: string, stateId?: string) => {
    if (stateId) setSelectedStateId(stateId);
    setQuery('');
    setIsDropdownOpen(false);
    await selectAreaById(entryId);
  };

  // Resolve active MPs, MLAs, District & Civic Portals from activeStatePack
  const resolvedMps = useMemo(() => {
    if (!selectedLocality || !activeStatePack) return [];
    const ids = selectedLocality.allMpIds?.length
      ? selectedLocality.allMpIds
      : [selectedLocality.mpId];
    return ids.map((id) => activeStatePack.representatives[id]).filter(Boolean) as Representative[];
  }, [selectedLocality, activeStatePack]);

  const resolvedMlas = useMemo(() => {
    if (!selectedLocality || !activeStatePack) return [];
    if (selectedLocality.selectionKind === 'locality') {
      const primary = activeStatePack.representatives[selectedLocality.mlaId];
      return primary ? [primary] : [];
    }
    const ids = selectedLocality.allMlaIds?.length
      ? selectedLocality.allMlaIds
      : [selectedLocality.mlaId];
    return ids.map((id) => activeStatePack.representatives[id]).filter(Boolean) as Representative[];
  }, [selectedLocality, activeStatePack]);

  const district =
    selectedLocality && activeStatePack
      ? activeStatePack.districts[selectedLocality.districtId] ?? null
      : null;

  const agencies = useMemo(() => {
    if (!selectedLocality || !activeStatePack) return [];
    return selectedLocality.authorityIds
      .map((id) => activeStatePack.authorities[id])
      .filter(Boolean);
  }, [selectedLocality, activeStatePack]);

  // Live counts for the 4 in-card jump buttons
  const localityMetrics = useMemo(() => {
    if (!selectedLocality || !activeStatePack) return null;
    const parlExact = activeStatePack.parliamentItems.filter((item) =>
      matchesLocalityParliament(item, selectedLocality)
    );
    const asmExact = activeStatePack.assemblyItems.filter((item) =>
      matchesLocalityAssembly(item, selectedLocality)
    );
    const projExact = activeStatePack.projects.filter((p) =>
      matchesLocalityProject(p, selectedLocality)
    );
    const schemes = allSchemesForState.filter(
      (s) =>
        s.kind === 'person' &&
        (s.rules.states.includes('all') || s.rules.states.includes(selectedLocality.stateId))
    );
    return {
      parlCount: parlExact.length || activeStatePack.parliamentItems.length,
      asmCount: resolvedMlas.length,
      asmRecordsCount: asmExact.length,
      projCount: projExact.length || activeStatePack.projects.length,
      isStatewideProjFallback: projExact.length === 0,
      schemeCount: schemes.length,
    };
  }, [selectedLocality, activeStatePack, allSchemesForState, resolvedMlas]);

  const handleShareLocality = () => {
    if (!selectedLocality || !district || resolvedMps.length === 0) return;
    const primaryMla = resolvedMlas[0];
    const title =
      lang === 'hi'
        ? `📍 ${selectedLocality.name.hi} — जनप्रतिनिधि व विकास ट्रैकर (जनदर्शक)`
        : `📍 ${selectedLocality.name.en} — Civic Profile (JanDarshak)`;
    const body =
      lang === 'hi'
        ? `सांसद (लोकसभा): ${resolvedMps.map((m) => `${m.name.hi} (${m.party})`).join(', ')}\n${
            primaryMla ? `विधायक / विधानसभा: ${primaryMla.name.hi} (${primaryMla.party})${resolvedMlas.length > 1 ? ` + ${resolvedMlas.length - 1} अन्य` : ''}\n` : ''
          }जिला/राज्य: ${district.name.hi}, ${district.stateName.hi}\nयोजना पोर्टल: ${district.stateIdentityRail.portalName.hi}`
        : `MP (Lok Sabha): ${resolvedMps.map((m) => `${m.name.en} (${m.party})`).join(', ')}\n${
            primaryMla ? `MLA / Assembly: ${primaryMla.name.en} (${primaryMla.party})${resolvedMlas.length > 1 ? ` + ${resolvedMlas.length - 1} more` : ''}\n` : ''
          }District/State: ${district.name.en}, ${district.stateName.en}\nSchemes Portal: ${district.stateIdentityRail.portalName.en}`;
    openShare({
      title,
      body,
      pathQuery: `lang=${lang}&area=${selectedLocality.id}`,
    });
  };

  return (
    <section className="relative">
      {/* MANDATORY AREA SELECTOR CARD */}
      <div className="bg-white rounded-2xl border-2 border-[#0F172A]/15 shadow-sm p-4 sm:p-6">
        {gateTabLabel && !selectedLocality && (
          <div className="mb-4 rounded-xl bg-[#FFF7ED] border border-[#FDBA74] px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#9A3412]">
            <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[#C2410C]" />
            <div>
              <strong>
                {lang === 'hi'
                  ? `${t(gateTabLabel, lang)} देखने के लिए पहले अपना क्षेत्र चुनें:`
                  : `Mandatory Step 1 — Select your Constituency or District to view ${t(gateTabLabel, lang)}:`}
              </strong>{' '}
              {lang === 'hi'
                ? 'नीचे अपना राज्य व लोकसभा क्षेत्र या जिला चुनते ही आपके इलाके का पूरा डेटा खुल जाएगा।'
                : 'Pick any Lok Sabha Constituency or District below so we show accurate data strictly for your area.'}
            </div>
          </div>
        )}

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
              onClick={clearSelectedArea}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#B54724] hover:text-[#18212D] cursor-pointer self-start sm:self-auto"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t(UI.resolver.clearSelection, lang)}</span>
            </button>
          )}
        </div>

        {/* EASY 2-STEP DROPDOWNS: State/UT -> Constituency or District */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
          <div className="min-w-0">
            <select
              aria-label={lang === 'hi' ? 'राज्य या केंद्र शासित प्रदेश चुनें' : 'Select State or UT'}
              value={selectedStateId || selectedLocality?.stateId || ''}
              onChange={(e) => {
                setSelectedStateId(e.target.value);
              }}
              className="w-full max-w-full truncate py-2.5 px-3 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] focus:border-[#0F172A] focus:outline-none text-sm font-semibold text-[#0F172A]"
            >
              <option value="">
                {lang === 'hi'
                  ? '1. अपना राज्य / केंद्र शासित प्रदेश चुनें (36)...'
                  : '1. Choose State / Union Territory (36)...'}
              </option>
              {states.map((st) => (
                <option key={st.id} value={st.id}>
                  {t(st.name, lang)} ({st.lsCount} LS)
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <select
              aria-label={lang === 'hi' ? 'लोकसभा क्षेत्र या जिला चुनें' : 'Select Constituency or District'}
              value={selectedLocality?.id ?? ''}
              disabled={!(selectedStateId || selectedLocality?.stateId)}
              onChange={(e) => {
                if (e.target.value) {
                  handleSelectEntry(e.target.value, selectedStateId || selectedLocality?.stateId);
                }
              }}
              className="w-full max-w-full truncate py-2.5 px-3 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] focus:border-[#0F172A] focus:outline-none text-sm font-semibold text-[#0F172A] disabled:opacity-60"
            >
              <option value="">
                {selectedStateId || selectedLocality?.stateId
                  ? lang === 'hi'
                    ? '2. लोकसभा क्षेत्र या जिला चुनें...'
                    : '2. Choose Constituency or District...'
                  : lang === 'hi'
                  ? '2. पहले राज्य चुनें (या नीचे सीधे खोजें)'
                  : '2. Pick a State first (or search directly below)'}
              </option>

              {stateEntries.localities.length > 0 && (
                <optgroup
                  label={lang === 'hi' ? 'शहर व स्थानीय इलाके (Featured)' : 'Towns & Localities (Featured)'}
                >
                  {stateEntries.localities.map((e) => (
                    <option key={e.id} value={e.id}>
                      {t(e.name, lang)}
                    </option>
                  ))}
                </optgroup>
              )}

              {stateEntries.pcs.length > 0 && (
                <optgroup
                  label={
                    lang === 'hi'
                      ? `लोकसभा निर्वाचन क्षेत्र (${stateEntries.pcs.length})`
                      : `Lok Sabha Constituencies (${stateEntries.pcs.length})`
                  }
                >
                  {stateEntries.pcs.map((e) => (
                    <option key={e.id} value={e.id}>
                      {t(e.name, lang)} — {t(e.subtitle, lang).split('·')[0].trim()}
                    </option>
                  ))}
                </optgroup>
              )}

              {stateEntries.districts.length > 0 && (
                <optgroup
                  label={
                    lang === 'hi'
                      ? `प्रशासनिक जिले (${stateEntries.districts.length})`
                      : `Administrative Districts (${stateEntries.districts.length})`
                  }
                >
                  {stateEntries.districts.map((e) => (
                    <option key={e.id} value={e.id}>
                      {t(e.name, lang)}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>
        </div>

        {/* OR INSTANT ALL-INDIA SEARCH INPUT */}
        <div className="relative">
          <div className="relative flex items-center">
            <Search className="w-5 h-5 text-[#525E6B] absolute left-3.5 pointer-events-none" />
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
              className="w-full pl-11 pr-10 py-3 rounded-xl bg-[#FAF7F2] border border-[#C9BCAE] focus:border-[#B54724] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B54724]/15 text-sm sm:text-base text-[#18212D] placeholder:text-[#78838F] transition-all"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 p-1 rounded-md text-[#525E6B] hover:bg-[#EAE2D6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Search Dropdown Results */}
          {isDropdownOpen && query.trim().length > 0 && (
            <div className="mt-2 rounded-xl bg-white border border-[#C9BCAE] shadow-lg overflow-hidden max-h-80 overflow-y-auto z-30">
              {matches.length === 0 ? (
                <div className="p-4 text-sm text-[#525E6B]">{t(UI.resolver.noResults, lang)}</div>
              ) : (
                <ul className="divide-y divide-[#F0E9DE]">
                  {matches.map((entry) => {
                    const isSelected = selectedLocality?.id === entry.id;
                    const badgeMeta =
                      entry.kind === 'pc'
                        ? {
                            label: lang === 'hi' ? 'लोकसभा' : 'Lok Sabha',
                            cls: 'bg-[#EFF6FF] text-[#1D4ED8]',
                          }
                        : entry.kind === 'district'
                        ? {
                            label: lang === 'hi' ? 'जिला' : 'District',
                            cls: 'bg-[#FFF7ED] text-[#C2410C]',
                          }
                        : {
                            label: lang === 'hi' ? 'स्थानीय' : 'Locality',
                            cls: 'bg-[#ECFDF5] text-[#047857]',
                          };

                    return (
                      <li key={entry.id}>
                        <button
                          onClick={() => handleSelectEntry(entry.id, entry.stateId)}
                          className={`w-full text-left px-4 py-3 hover:bg-[#FAF7F2] transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                            isSelected ? 'bg-[#F9EAE4]/60' : ''
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-[#18212D] truncate">
                              {t(entry.name, lang)}
                            </div>
                            <div className="text-xs text-[#525E6B] mt-0.5 truncate">
                              {t(entry.subtitle, lang)}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeMeta.cls}`}>
                              {badgeMeta.label}
                            </span>
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#0F172A]">
                              {t(entry.stateName, lang)}
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <div className="px-4 py-2 bg-[#FAF7F2] border-t border-[#EAE2D6] flex justify-end">
                <button
                  onClick={() => setIsDropdownOpen(false)}
                  className="text-xs font-medium text-[#525E6B] hover:text-[#18212D] cursor-pointer"
                >
                  {lang === 'hi' ? 'सूची बंद करें' : 'Close list'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* All-India Quick Pick Chips */}
        {quickPicks.length > 0 && (
          <div className="mt-3.5 flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5">
            <span className="text-xs font-semibold text-[#525E6B] shrink-0">
              {t(UI.resolver.quickPicks, lang)}
            </span>
            {quickPicks.map((qp) => {
              const active = selectedLocality?.id === qp.id;
              const cleanLabel = t(qp.name, lang)
                .replace(/\(Lok Sabha\)/gi, '')
                .replace(/\(लोकसभा\)/g, '')
                .split('(')[0]
                .split('/')[0]
                .trim();
              return (
                <button
                  key={qp.id}
                  onClick={() => handleSelectEntry(qp.id, qp.stateId)}
                  className={`px-3 py-1.5 sm:py-1 rounded-full text-xs font-medium border transition-all cursor-pointer focus:outline-none shrink-0 ${
                    active
                      ? 'bg-[#0F172A] text-white border-[#0F172A] font-bold'
                      : 'bg-[#FAF7F2] text-[#18212D] border-[#D8CFC2] hover:border-[#B54724] hover:text-[#B54724]'
                  }`}
                >
                  {cleanLabel}
                </button>
              );
            })}
          </div>
        )}

        {isLoadingData && (
          <div className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-[#214A70]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>
              {lang === 'hi' ? 'आपके क्षेत्र का डेटा लोड हो रहा है...' : 'Loading constituency & state records...'}
            </span>
          </div>
        )}
      </div>

      {/* RESOLVED MAGIC RESULT CARD (Rendered only on Home tab when an area is active) */}
      {!gateTabLabel &&
        selectedLocality &&
        activeStatePack &&
        district &&
        resolvedMps.length > 0 &&
        localityMetrics && (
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

            {/* IN-CARD FILTERED JUMP STRIP */}
            <div className="bg-[#F3EDE3] border-b border-[#D8CFC2] px-5 py-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#525E6B] mb-2.5">
                {lang === 'hi'
                  ? `${t(selectedLocality.name, lang)} (${t(district.stateName, lang)}) के लिए उपलब्ध ट्रैकर्स:`
                  : `Civic records resolved for ${t(selectedLocality.name, lang)} (${t(district.stateName, lang)}):`}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <button
                  onClick={() => {
                    setLocalityScope(selectedLocality.selectionKind === 'district' ? 'district' : 'locality');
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
                        {localityMetrics.parlCount} {lang === 'hi' ? 'संसद रिकॉर्ड' : 'Parliament Q&As'}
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
                    setLocalityScope(selectedLocality.selectionKind === 'district' ? 'district' : 'locality');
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
                        {activeStatePack.hasAssembly
                          ? lang === 'hi'
                            ? `${localityMetrics.asmCount} विधायक · ${localityMetrics.asmRecordsCount} रिकॉर्ड`
                            : `${localityMetrics.asmCount} MLA(s) · ${localityMetrics.asmRecordsCount} Records`
                          : lang === 'hi'
                          ? 'केंद्र शासित प्रशासन'
                          : 'UT Governance'}
                      </div>
                      <div className="text-[11px] text-[#525E6B] truncate">
                        {t(activeStatePack.assemblyInfo.name, lang)}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#A66316] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>

                <button
                  onClick={() => {
                    setLocalityScope(selectedLocality.selectionKind === 'district' ? 'district' : 'locality');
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
                        {localityMetrics.isStatewideProjFallback
                          ? lang === 'hi'
                            ? 'राज्य परियोजनाएं'
                            : 'State Flagship Works'
                          : lang === 'hi'
                          ? 'प्रोजेक्ट्स व कॉरिडोर'
                          : 'Projects & Corridors'}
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

            {/* Boundary Vintage / Multi-Seat Split District Callout */}
            {(selectedLocality.administrativeDistrictNote ||
              resolvedMps.length > 1 ||
              (district.lokSabhaIds && district.lokSabhaIds.length > 1) ||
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
              {/* MP Column (Supports 1 MP or Multi-MP Split District!) */}
              <div className="rounded-xl bg-[#FAF7F2] border border-[#E2D9CC] p-4 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#214A70]">
                      <Landmark className="w-3.5 h-3.5" />
                      {resolvedMps.length > 1
                        ? lang === 'hi'
                          ? `जिले के सांसद (${resolvedMps.length} लोकसभा सीटें)`
                          : `Lok Sabha MPs Covering This District (${resolvedMps.length})`
                        : t(UI.resolver.mpLabel, lang)}
                    </span>
                    {resolvedMps.length === 1 && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#E8F0F8] text-[#214A70]">
                        {resolvedMps[0].party}
                      </span>
                    )}
                  </div>

                  {resolvedMps.length === 1 ? (
                    <div className="mt-2">
                      <h3 className="font-editorial text-xl font-bold text-[#18212D]">
                        {t(resolvedMps[0].name, lang)}
                      </h3>
                      <p className="text-xs font-medium text-[#525E6B] mt-0.5">
                        {t(resolvedMps[0].constituencyName, lang)} · {resolvedMps[0].term}
                      </p>
                      {resolvedMps[0].ministerialPortfolio && (
                        <p className="mt-2 text-xs font-medium text-[#8C3317] bg-[#F9EAE4] px-2.5 py-1.5 rounded-lg border border-[#EBC7B8]">
                          {t(resolvedMps[0].ministerialPortfolio, lang)}
                        </p>
                      )}
                      {resolvedMps[0].civicContextNote && (
                        <p className="mt-2 text-xs text-[#525E6B] leading-relaxed">
                          {t(resolvedMps[0].civicContextNote, lang)}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="mt-2.5 space-y-2 max-h-64 overflow-y-auto pr-1">
                      {resolvedMps.map((mpItem) => (
                        <div
                          key={mpItem.id}
                          className="p-2.5 rounded-lg bg-white border border-[#E2D9CC] flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#18212D]">
                              {t(mpItem.name, lang)}
                            </div>
                            <div className="text-xs text-[#525E6B] truncate">
                              {t(mpItem.constituencyName, lang)}
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#E8F0F8] text-[#214A70]">
                              {mpItem.party}
                            </span>
                            <button
                              onClick={() => handleSelectEntry(mpItem.constituencyId, selectedLocality.stateId)}
                              className="text-[11px] font-bold text-[#B54724] hover:underline cursor-pointer"
                            >
                              {lang === 'hi' ? 'यह सीट चुनें →' : 'Focus seat →'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {resolvedMps.length === 1 && (
                  <div className="pt-2.5 border-t border-[#E2D9CC] flex items-center justify-between">
                    <a
                      href={resolvedMps[0].officialProfileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#214A70] hover:text-[#B54724]"
                    >
                      <span>{t(UI.resolver.officialProfile, lang)}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <span className="text-[11px] text-[#525E6B]">{t(resolvedMps[0].house, lang)}</span>
                  </div>
                )}
              </div>

              {/* MLA Column (Single MLA for Sub-locality OR Full Assembly Segment Roster for PC / District!) */}
              <div className="rounded-xl bg-[#FAF7F2] border border-[#E2D9CC] p-4 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#B54724]">
                      {resolvedMlas.length > 1 ? (
                        <Users className="w-3.5 h-3.5" />
                      ) : (
                        <UserCheck className="w-3.5 h-3.5" />
                      )}
                      {resolvedMlas.length > 1
                        ? lang === 'hi'
                          ? `निर्वाचित विधायक (${resolvedMlas.length} विधानसभा सीटें)`
                          : `Elected MLAs (${resolvedMlas.length} Assembly Segments)`
                        : t(UI.resolver.mlaLabel, lang)}
                    </span>
                    {resolvedMlas.length === 1 && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#F9EAE4] text-[#B54724]">
                        {resolvedMlas[0].party}
                      </span>
                    )}
                  </div>

                  {resolvedMlas.length === 1 ? (
                    <div className="mt-2">
                      <h3 className="font-editorial text-xl font-bold text-[#18212D]">
                        {t(resolvedMlas[0].name, lang)}
                      </h3>
                      <p className="text-xs font-medium text-[#525E6B] mt-0.5">
                        {t(resolvedMlas[0].constituencyName, lang)} · {resolvedMlas[0].term}
                      </p>
                      {resolvedMlas[0].ministerialPortfolio && (
                        <p className="mt-2 text-xs font-medium text-[#1E6B52] bg-[#E5F3ED] px-2.5 py-1.5 rounded-lg border border-[#C3E2D5]">
                          {t(resolvedMlas[0].ministerialPortfolio, lang)}
                        </p>
                      )}
                      <p className="mt-2 text-xs text-[#525E6B] leading-relaxed">
                        {lang === 'hi'
                          ? 'सड़क, पानी, स्कूल, अस्पताल और राज्य योजनाओं से जुड़े स्थानीय काम विधानसभा और राज्य प्रशासन के दायरे में आते हैं।'
                          : 'Local roads, state hospitals, water supply, schools, and state welfare schemes fall under your MLA and State Government.'}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
                      {resolvedMlas.map((mlaItem) => (
                        <div
                          key={mlaItem.id}
                          className="p-2.5 rounded-lg bg-white border border-[#E2D9CC] flex flex-col justify-between"
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <span className="text-xs font-bold text-[#18212D] leading-snug">
                              {t(mlaItem.name, lang)}
                            </span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F9EAE4] text-[#B54724] shrink-0">
                              {mlaItem.party}
                            </span>
                          </div>
                          <span className="text-[11px] text-[#525E6B] mt-1 truncate">
                            {t(mlaItem.constituencyName, lang)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-2.5 border-t border-[#E2D9CC] flex items-center justify-between">
                  <a
                    href={activeStatePack.assemblyInfo.nevaUrl ?? activeStatePack.assemblyInfo.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#214A70] hover:text-[#B54724]"
                  >
                    <span>
                      {lang === 'hi' ? 'आधिकारिक विधानसभा पोर्टल' : 'Official Assembly Portal'}
                    </span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <span className="text-[11px] text-[#525E6B] truncate max-w-[160px]">
                    {t(activeStatePack.assemblyInfo.name, lang)}
                  </span>
                </div>
              </div>
            </div>

            {/* Civic Portals + State Identity Rail */}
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
                        <span className="text-xs font-bold text-[#18212D] group-hover:text-[#B54724] truncate">
                          {ag.shortName}
                        </span>
                        <ExternalLink className="w-3 h-3 text-[#525E6B] shrink-0" />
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
                  <span className="truncate">{t(district.stateIdentityRail.portalName, lang)}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            </div>

            <div className="px-5 pb-4">
              <SourceBadge
                sources={[
                  resolvedMps[0].source,
                  ...(resolvedMlas[0] ? [resolvedMlas[0].source] : []),
                ]}
                lastVerified={resolvedMps[0].source.retrievedAt}
                lang={lang}
                compact
              />
            </div>
          </div>
        )}
    </section>
  );
};
