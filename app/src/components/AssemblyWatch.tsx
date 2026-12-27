import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  BarChart3,
  Building2,
  Calendar,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Info,
  Landmark,
  LayoutGrid,
  MapPin,
  MessageSquare,
  ScrollText,
  Search,
  Share2,
  Table2,
  UserCheck,
  UserRound,
} from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { UI, t } from '../i18n/translations';
import { formatDate } from '../i18n/formatters';
import { matchesLocalityAssembly } from '../utils/localityMatch';
import { AssemblyItem, AssemblyItemType, Representative } from '../types/civic';
import { SourceBadge } from './SourceBadge';
import { RelatedLinksBar } from './RelatedLinksBar';

const TYPE_LABELS: Record<AssemblyItemType, { en: string; hi: string; cls: string }> = {
  starred_question: {
    en: 'Starred Question',
    hi: 'तारांकित प्रश्न',
    cls: 'bg-[#F9EAE4] text-[#B54724] border-[#EBC7B8]',
  },
  unstarred_question: {
    en: 'Unstarred Question',
    hi: 'अतारांकित प्रश्न',
    cls: 'bg-[#E8F0F8] text-[#214A70] border-[#C5D8EC]',
  },
  calling_attention: {
    en: 'Calling Attention',
    hi: 'ध्यानाकर्षण प्रस्ताव',
    cls: 'bg-[#FBEAEA] text-[#9F2E2E] border-[#ECC8C8]',
  },
  zero_hour: {
    en: 'Zero Hour Mention',
    hi: 'शून्यकाल उल्लेख',
    cls: 'bg-[#FBF1E1] text-[#8A500D] border-[#EAD2AC]',
  },
  budget_statement: {
    en: 'State Budget / Statement',
    hi: 'राज्य बजट / वक्तव्य',
    cls: 'bg-[#E5F3ED] text-[#1E6B52] border-[#C3E2D5]',
  },
  assembly_debate: {
    en: 'Assembly Debate',
    hi: 'विधानसभा बहस',
    cls: 'bg-[#F3EDE3] text-[#18212D] border-[#D8CFC2]',
  },
};

const TOPIC_OPTIONS: { id: string; label: { en: string; hi: string }; color: string }[] = [
  { id: 'all', label: { en: 'All Topics', hi: 'सभी विषय' }, color: '#18212D' },
  { id: 'roads_urban', label: { en: 'Roads, Urban & Transport', hi: 'सड़क, शहरी विकास व परिवहन' }, color: '#B54724' },
  { id: 'water_drainage', label: { en: 'Water & Drainage', hi: 'पेयजल व जल निकासी' }, color: '#0F6E8C' },
  { id: 'health', label: { en: 'Hospitals & Health', hi: 'अस्पताल व स्वास्थ्य' }, color: '#1E6B52' },
  { id: 'welfare_jobs', label: { en: 'Welfare & Jobs', hi: 'जनकल्याण व रोजगार' }, color: '#8A500D' },
  { id: 'governance_boundaries', label: { en: 'Districts & Governance', hi: 'जिले व प्रशासन' }, color: '#214A70' },
];

export const AssemblyWatch: React.FC = () => {
  const { lang, activeStatePack, selectedLocality, setActiveTab, openShare } = useCivic();

  const [scopeMode, setScopeMode] = useState<'area' | 'state'>('area');
  const [topicFilter, setTopicFilter] = useState('all');
  const [mlaFilter, setMlaFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc'>('date_desc');
  const [searchText, setSearchText] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [expandedFacts, setExpandedFacts] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setScopeMode('area');
    setTopicFilter('all');
    setMlaFilter('all');
    setSearchText('');
  }, [selectedLocality?.id]);

  const allItems = activeStatePack?.assemblyItems ?? [];

  // Elected MLA(s) strictly for the selected locality, district, or Lok Sabha constituency
  const areaMlas = useMemo(() => {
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

  const areaMatches = useMemo(() => {
    if (!selectedLocality) return [];
    return allItems.filter((item) => matchesLocalityAssembly(item, selectedLocality));
  }, [allItems, selectedLocality]);

  const hasAreaQuestions = Boolean(activeStatePack?.hasAssembly && areaMatches.length > 0);

  const geoPool = useMemo(() => {
    if (!selectedLocality || scopeMode === 'state') return allItems;
    return areaMatches.length > 0 ? areaMatches : allItems;
  }, [allItems, selectedLocality, scopeMode, areaMatches]);

  const mlaOptions = useMemo(() => {
    const map = new Map<string, { en: string; hi: string }>();
    // Include MLAs in the user's selected area plus any MLA in the currently visible records pool
    areaMlas.forEach((m) => {
      if (m.party !== 'UT Admin') {
        map.set(m.id, m.name);
      }
    });
    geoPool.forEach((item) => {
      if (item.mlaId && !map.has(item.mlaId)) {
        map.set(item.mlaId, {
          en: item.askedBy.en.split('&')[0].trim(),
          hi: item.askedBy.hi.split('व')[0].trim(),
        });
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [areaMlas, geoPool]);

  const topicBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    geoPool.forEach((item) => {
      counts[item.topic] = (counts[item.topic] ?? 0) + 1;
    });
    const maxCount = Math.max(1, ...Object.values(counts));
    return TOPIC_OPTIONS.filter((opt) => opt.id !== 'all')
      .map((opt) => ({
        ...opt,
        count: counts[opt.id] ?? 0,
        pct: Math.round(((counts[opt.id] ?? 0) / maxCount) * 100),
      }))
      .filter((opt) => opt.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [geoPool]);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return geoPool
      .filter((item) => {
        if (topicFilter !== 'all' && item.topic !== topicFilter) return false;
        if (mlaFilter !== 'all') {
          // Match specific MLA Q&A OR statewide budget items if no individual Q&A exists for that MLA yet
          const hasSpecificMlaItems = geoPool.some((x) => x.mlaId === mlaFilter);
          if (hasSpecificMlaItems) {
            if (item.mlaId !== mlaFilter) return false;
          } else if (item.mlaId && item.mlaId !== mlaFilter) {
            return false;
          }
        }
        if (q) {
          const blob = [
            item.title.en,
            item.title.hi,
            item.summary.en,
            item.summary.hi,
            item.askedBy.en,
            item.askedBy.hi,
            item.answeredBy.en,
            item.answeredBy.hi,
            item.department.en,
            item.department.hi,
            ...(item.geoTags.places ?? []),
          ]
            .join(' ')
            .toLowerCase();
          if (!blob.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        sortBy === 'date_desc' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)
      );
  }, [geoPool, topicFilter, mlaFilter, searchText, sortBy]);

  if (!selectedLocality || !activeStatePack) return null;

  const toggleFacts = (id: string) => {
    setExpandedFacts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleShareItem = (item: AssemblyItem) => {
    openShare({
      title: `🏛️ ${t(item.title, lang)}`,
      body: `${item.assembly} · ${formatDate(item.date, lang)}\n${
        lang === 'hi' ? 'पूछा / उठाया' : 'Raised by'
      }: ${t(item.askedBy, lang)}\n${lang === 'hi' ? 'उत्तर दिया' : 'Answered by'}: ${t(
        item.answeredBy,
        lang
      )}\n\n${t(item.summary, lang)}`,
      pathQuery: `lang=${lang}&tab=assembly&area=${selectedLocality.id}`,
    });
  };

  const asmInfo = activeStatePack.assemblyInfo;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B54724]">
            <ScrollText className="w-4 h-4" />
            <span>{t(asmInfo.name, lang)}</span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#18212D] mt-1">
            {lang === 'hi' ? 'विधानसभा निगरानी (Assembly Watch)' : 'Legislative Assembly Watch'}
          </h1>
          <p className="text-sm sm:text-base text-[#525E6B] mt-1.5 max-w-2xl">
            {activeStatePack.hasAssembly
              ? lang === 'hi'
                ? `${t(selectedLocality.name, lang)} के निर्वाचित विधायक (MLAs), राज्य बजट/विधानसभा रिकॉर्ड और ${t(
                    asmInfo.name,
                    lang
                  )} का सीधा आधिकारिक पोर्टल।`
                : `Elected MLAs for ${t(selectedLocality.name, lang)}, state legislative & budget records, and direct access to ${t(
                    asmInfo.name,
                    lang
                  )}.`
              : lang === 'hi'
              ? `${t(activeStatePack.stateName, lang)} में विधानसभा नहीं है — स्थानीय कार्य केंद्र शासित प्रदेश प्रशासन और स्थानीय निकायों के माध्यम से संचालित होते हैं।`
              : `${t(activeStatePack.stateName, lang)} is a Union Territory without a Legislative Assembly — local civic works run via UT Administration and local councils.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          {hasAreaQuestions && (
            <a
              href={asmInfo.nevaUrl ?? asmInfo.portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#FDBA74] text-xs font-bold text-[#9A3412]"
            >
              <span>{lang === 'hi' ? 'आधिकारिक विधानसभा पोर्टल' : 'Assembly Portal'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          <button
            onClick={() => setActiveTab('parliament')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E8F0F8] hover:bg-[#D8E7F5] border border-[#C5D8EC] text-xs font-bold text-[#214A70] cursor-pointer"
          >
            <Landmark className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'संसद (सांसद) देखें' : 'Parliament (MPs)'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {allItems.length > 0 && (
            <div className="inline-flex items-center bg-[#F3EDE3] p-1 rounded-xl border border-[#D8CFC2]">
              <button
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  viewMode === 'cards' ? 'bg-white text-[#18212D] shadow-xs' : 'text-[#525E6B]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{t(UI.parliament.cardView, lang)}</span>
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  viewMode === 'table' ? 'bg-white text-[#18212D] shadow-xs' : 'text-[#525E6B]'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>{t(UI.parliament.tableView, lang)}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ELECTED MLAs ROSTER + OFFICIAL STATE ASSEMBLY / NeVA LAUNCHER (Shown when area-specific Q&As are unavailable or UT has no Assembly) */}
      {!hasAreaQuestions && (
      <div className="rounded-2xl bg-white border-2 border-[#0F172A]/15 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#E2E8F0]">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B54724]">
              <UserCheck className="w-4 h-4" />
              <span>
                {activeStatePack.hasAssembly
                  ? selectedLocality.selectionKind === 'locality'
                    ? lang === 'hi'
                      ? `${t(selectedLocality.name, lang)} के वर्तमान निर्वाचित विधायक`
                      : `Sitting MLA for ${t(selectedLocality.name, lang)}`
                    : lang === 'hi'
                    ? `${t(selectedLocality.name, lang)} के वर्तमान निर्वाचित विधायक (${areaMlas.length})`
                    : `Sitting MLAs in ${t(selectedLocality.name, lang)} (${areaMlas.length})`
                  : lang === 'hi'
                  ? 'केंद्र शासित प्रदेश प्रशासनिक संरचना'
                  : 'Union Territory Governance Structure'}
              </span>
            </span>
            <p className="text-xs text-[#475569] mt-0.5">
              {activeStatePack.hasAssembly
                ? lang === 'hi'
                  ? `कुल राज्य विधानसभा सीटें: ${asmInfo.seats} · आधिकारिक ECI चुनाव परिणामों से सत्यापित`
                  : `Total State Assembly strength: ${asmInfo.seats} seats · Verified from ECI election results`
                : lang === 'hi'
                ? 'संसदीय निगरानी लोकसभा सांसद और गृह मंत्रालय के माध्यम से होती है'
                : 'Legislative oversight operates through your Lok Sabha MP and Union Home Ministry'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {asmInfo.nevaUrl && (
              <a
                href={asmInfo.nevaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-bold transition-colors"
              >
                <span>{lang === 'hi' ? 'NeVA ई-विधान प्रश्न पोर्टल' : 'Open NeVA Digital Assembly'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <a
              href={asmInfo.portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-bold transition-colors"
            >
              <span>
                {lang === 'hi' ? 'आधिकारिक पोर्टल खोलें' : `Official ${activeStatePack.hasAssembly ? 'Assembly' : 'UT'} Portal`}
              </span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {areaMlas.map((m) => {
            const isActiveMla = mlaFilter === m.id;
            return (
              <button
                key={m.id}
                onClick={() => {
                  if (m.party !== 'UT Admin') {
                    setMlaFilter(isActiveMla ? 'all' : m.id);
                  }
                }}
                className={`text-left rounded-xl p-3.5 border transition-all cursor-pointer flex flex-col justify-between ${
                  isActiveMla
                    ? 'bg-[#FFF7ED] border-[#C2410C] ring-2 ring-[#C2410C]/20'
                    : 'bg-[#FAF7F2] border-[#E2D9CC] hover:border-[#B54724]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-bold text-sm text-[#18212D] leading-snug">
                    {t(m.name, lang)}
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#F9EAE4] text-[#B54724] shrink-0">
                    {m.party}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-[#525E6B]">
                  <span className="truncate">{t(m.constituencyName, lang)}</span>
                  <span className="text-[11px] shrink-0">{m.term}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
      )}

      {activeStatePack.hasAssembly && allItems.length > 0 && (
        <>
          {/* Scope Banner */}
          <div className="rounded-xl bg-[#F9EAE4]/80 border border-[#EBC7B8] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs sm:text-sm">
            <div className="flex items-center gap-2 text-[#8C3317] font-medium">
              <MapPin className="w-4 h-4 shrink-0" />
              <span>
                {scopeMode === 'area'
                  ? lang === 'hi'
                    ? `विधानसभा रिकॉर्ड: ${t(selectedLocality.name, lang)} से संबंधित विषय (राज्य बजट व नीतियों सहित)`
                    : `Showing Vidhan Sabha records relevant to ${t(selectedLocality.name, lang)} (includes state budget & policy items)`
                  : lang === 'hi'
                  ? `पूरे ${t(activeStatePack.stateName, lang)} के सभी संकलित विधानसभा रिकॉर्ड`
                  : `Showing all curated Vidhan Sabha records in ${t(activeStatePack.stateName, lang)}`}
              </span>
            </div>
            <div className="inline-flex items-center bg-white p-0.5 rounded-lg border border-[#EBC7B8] self-start sm:self-auto">
              <button
                onClick={() => setScopeMode('area')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  scopeMode === 'area' ? 'bg-[#B54724] text-white' : 'text-[#525E6B]'
                }`}
              >
                {lang === 'hi' ? 'मेरा क्षेत्र' : 'My Area'}
              </button>
              <button
                onClick={() => setScopeMode('state')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  scopeMode === 'state' ? 'bg-[#B54724] text-white' : 'text-[#525E6B]'
                }`}
              >
                {lang === 'hi'
                  ? `पूरा ${t(activeStatePack.stateName, lang)}`
                  : `All ${t(activeStatePack.stateName, lang)}`}
              </button>
            </div>
          </div>

          {/* Interactive Assembly Pulse Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-[#D8CFC2] p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B54724]">
                  <BarChart3 className="w-4 h-4" />
                  <span>
                    {lang === 'hi'
                      ? 'विधानसभा विषयों का विभाजन (फ़िल्टर के लिए क्लिक करें)'
                      : 'State Assembly Issues Breakdown (Click any bar to filter)'}
                  </span>
                </div>
                {topicFilter !== 'all' && (
                  <button
                    onClick={() => setTopicFilter('all')}
                    className="text-xs font-semibold text-[#B54724] hover:underline cursor-pointer"
                  >
                    {lang === 'hi' ? 'सभी दिखाएं' : 'Show all'}
                  </button>
                )}
              </div>
              <div className="space-y-2.5">
                {topicBreakdown.map((tb) => {
                  const active = topicFilter === tb.id;
                  return (
                    <button
                      key={tb.id}
                      onClick={() => setTopicFilter(active ? 'all' : tb.id)}
                      className={`w-full text-left flex items-center gap-3 p-1.5 rounded-lg transition-colors cursor-pointer ${
                        active ? 'bg-[#F3EDE3]' : 'hover:bg-[#FAF7F2]'
                      }`}
                    >
                      <span className="w-36 sm:w-44 text-xs font-semibold text-[#18212D] truncate">
                        {t(tb.label, lang)}
                      </span>
                      <div className="flex-1 h-2.5 rounded-full bg-[#EFE9DF] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.max(12, tb.pct)}%`,
                            backgroundColor: active ? '#18212D' : tb.color,
                          }}
                        />
                      </div>
                      <span className="w-8 text-right text-xs font-bold text-[#18212D]">{tb.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white rounded-2xl border border-[#D8CFC2] p-4 shadow-xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#525E6B]">
                    {lang === 'hi' ? 'विधानसभा रिकॉर्ड' : 'Curated Records'}
                  </p>
                  <p className="font-editorial text-3xl font-bold text-[#18212D] mt-1">{filtered.length}</p>
                  <p className="text-[11px] text-[#525E6B] mt-0.5 truncate">
                    {t(asmInfo.name, lang)}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-[#D8CFC2] p-4 shadow-xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#525E6B]">
                    {lang === 'hi' ? 'इस क्षेत्र के विधायक' : 'MLAs in Your Area'}
                  </p>
                  <p className="font-editorial text-3xl font-bold text-[#B54724] mt-1">
                    {areaMlas.length}
                  </p>
                  <p className="text-[11px] text-[#525E6B] mt-0.5">
                    {lang === 'hi' ? `कुल राज्य सीटें: ${asmInfo.seats}` : `of ${asmInfo.seats} state seats`}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#FBF1E1]/90 border border-[#EAD2AC] p-4 flex items-start gap-2.5 text-xs text-[#6E400C]">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#A66316]" />
                <p className="leading-relaxed">
                  {lang === 'hi'
                    ? 'भारत की राज्य विधानसभाओं के प्रश्नोत्तर अलग-अलग क्षेत्रीय PDF बुलेटिनों में प्रकाशित होते हैं। ऊपर दिए गए आधिकारिक विधानसभा / NeVA पोर्टल बटन से आप सत्र के मूल प्रश्नोत्तर सीधे खोल सकते हैं।'
                    : 'State Vidhan Sabha Q&As across India are published as regional-language session PDFs rather than a single national API. Use the official Assembly / NeVA portal button above for verbatim session proceedings.'}
                </p>
              </div>
            </div>
          </div>

          {/* Filter & Sort Bar */}
          <div className="bg-white rounded-2xl border border-[#D8CFC2] p-4 shadow-xs">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 text-[#525E6B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder={
                    lang === 'hi'
                      ? 'बजट, सड़क, पेयजल, अस्पताल, योजना खोजें...'
                      : 'Search budget, roads, water, hospital, scheme...'
                  }
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#B54724]"
                />
              </div>

              <div className="md:col-span-4">
                <select
                  value={mlaFilter}
                  onChange={(e) => setMlaFilter(e.target.value)}
                  aria-label="Filter by MLA"
                  className="w-full py-2 px-2.5 rounded-xl bg-[#FAF7F2] border border-[#D8CFC2] text-xs font-semibold text-[#18212D] focus:outline-none focus:border-[#B54724]"
                >
                  <option value="all">{lang === 'hi' ? 'सभी विधायक (MLAs)' : 'All MLAs'}</option>
                  {mlaOptions.map((mla) => (
                    <option key={mla.id} value={mla.id}>
                      {t(mla.name, lang)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3 flex items-center gap-1 bg-[#FAF7F2] p-1 rounded-xl border border-[#D8CFC2]">
                <button
                  onClick={() => setSortBy(sortBy === 'date_desc' ? 'date_asc' : 'date_desc')}
                  className="w-full inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-semibold cursor-pointer bg-[#B54724] text-white"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <span>
                    {sortBy === 'date_desc'
                      ? lang === 'hi'
                        ? 'नवीनतम पहले'
                        : 'Newest First'
                      : lang === 'hi'
                      ? 'पुराने पहले'
                      : 'Oldest First'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* CARDS OR TABLE */}
          {viewMode === 'cards' ? (
            <div className="space-y-4">
              {filtered.map((item) => {
                const typeMeta = TYPE_LABELS[item.type];
                const isMatchingUserMla =
                  Boolean(item.mlaId && areaMlas.some((m) => m.id === item.mlaId));
                const isExpanded = Boolean(expandedFacts[item.id]);

                return (
                  <article
                    key={item.id}
                    className={`civic-card rounded-2xl border-l-4 border-l-[#C2410C] p-5 sm:p-6 transition-all ${
                      isMatchingUserMla ? 'ring-2 ring-[#C2410C]/25' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${typeMeta.cls}`}
                        >
                          {t(typeMeta, lang)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#18212D] bg-[#F3EDE3] px-2.5 py-0.5 rounded-full">
                          <Calendar className="w-3 h-3 text-[#B54724]" />
                          {formatDate(item.date, lang)}
                        </span>
                        <span className="text-xs font-semibold text-[#525E6B]">{item.assembly}</span>
                        {isMatchingUserMla && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#18212D] text-white">
                            {lang === 'hi' ? 'आपके विधायक' : 'Your MLA'}
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => handleShareItem(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF7F2] hover:bg-[#F3EDE3] border border-[#D8CFC2] text-xs font-semibold text-[#18212D] cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{lang === 'hi' ? 'भेजें' : 'Share'}</span>
                      </button>
                    </div>

                    <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#18212D] leading-snug">
                      {t(item.title, lang)}
                    </h2>

                    <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                      <div className="rounded-xl bg-[#FAF7F2] border border-[#E2D9CC] p-4">
                        <div className="flex items-center gap-2.5 pb-2.5 mb-2.5 border-b border-[#EAE2D6]">
                          <div className="w-8 h-8 rounded-full bg-[#F9EAE4] text-[#B54724] flex items-center justify-center shrink-0">
                            <UserRound className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#B54724]">
                              {item.type === 'budget_statement'
                                ? lang === 'hi'
                                  ? 'बजट / नीति प्रस्ताव'
                                  : 'Budget / Legislative Record'
                                : lang === 'hi'
                                ? 'प्रश्न पूछा / मुद्दा उठाया (विधायक)'
                                : 'Raised By (MLA)'}
                            </p>
                            <p className="text-sm font-bold text-[#18212D] truncate">
                              {t(item.askedBy, lang)}
                            </p>
                            <p className="text-[11px] text-[#525E6B] truncate">
                              {t(item.askedByMeta, lang)}
                            </p>
                          </div>
                        </div>
                        <p className="text-sm text-[#18212D] leading-relaxed">{t(item.summary, lang)}</p>
                      </div>

                      <div className="rounded-xl bg-[#F4F8FC] border border-[#C5D8EC] p-4">
                        <div className="flex items-center gap-2.5 pb-2.5 mb-2.5 border-b border-[#D7E5F2]">
                          <div className="w-8 h-8 rounded-full bg-[#E8F0F8] text-[#214A70] flex items-center justify-center shrink-0">
                            <Building2 className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#214A70]">
                              {lang === 'hi' ? 'राज्य सरकार का उत्तर' : 'Responded By (State Govt)'}
                            </p>
                            <p className="text-sm font-bold text-[#18212D] truncate">
                              {t(item.answeredBy, lang)}
                            </p>
                            <p className="text-[11px] text-[#525E6B] truncate">
                              {t(item.answeredByRole, lang)}
                            </p>
                          </div>
                        </div>
                        <p className="text-sm text-[#18212D] leading-relaxed">
                          {t(item.govtAnswerGist, lang)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3.5 rounded-xl bg-[#E5F3ED]/60 border border-[#C3E2D5] p-3.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E6B52] mb-1 flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{t(UI.parliament.whyItMatters, lang)}</span>
                      </p>
                      <p className="text-sm text-[#18212D] leading-relaxed">
                        {t(item.whyItMatters, lang)}
                      </p>
                    </div>

                    <RelatedLinksBar
                      projectIds={item.relatedProjectIds}
                      schemeIds={item.relatedSchemeIds}
                    />

                    {item.keyFacts && item.keyFacts.length > 0 && (
                      <div className="mt-3">
                        <button
                          onClick={() => toggleFacts(item.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#214A70] hover:text-[#B54724] cursor-pointer"
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          <span>
                            {isExpanded
                              ? lang === 'hi'
                                ? 'मुख्य आंकड़े छिपाएं'
                                : 'Hide key official figures'
                              : lang === 'hi'
                              ? `मुख्य आंकड़े देखें (${item.keyFacts.length})`
                              : `Inspect key official figures (${item.keyFacts.length})`}
                          </span>
                        </button>
                        {isExpanded && (
                          <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {item.keyFacts.map((fact, idx) => (
                              <li
                                key={idx}
                                className="text-xs text-[#18212D] bg-[#FAF7F2] border border-[#EAE2D6] rounded-lg px-3 py-2 font-medium"
                              >
                                • {t(fact, lang)}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#525E6B]">
                      <span className="inline-flex items-center gap-1 italic">
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        {t(item.session, lang)}
                      </span>
                    </div>

                    <SourceBadge sources={item.sources} lastVerified={item.lastVerified} lang={lang} />
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#D8CFC2] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[#F3EDE3] border-b border-[#D8CFC2] text-[#18212D]">
                      <th className="py-3 px-4 font-bold">{lang === 'hi' ? 'तारीख / विधानसभा' : 'Date / Assembly'}</th>
                      <th className="py-3 px-4 font-bold">{lang === 'hi' ? 'विषय' : 'Subject'}</th>
                      <th className="py-3 px-4 font-bold">{lang === 'hi' ? 'उठाया गया' : 'Raised By'}</th>
                      <th className="py-3 px-4 font-bold">{lang === 'hi' ? 'उत्तर दिया' : 'Answered By'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE2D6]">
                    {filtered.map((item) => (
                      <tr key={item.id} className="hover:bg-[#FAF7F2]">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-semibold text-[#18212D]">{formatDate(item.date, lang)}</div>
                          <div className="text-[11px] text-[#525E6B]">{item.assembly}</div>
                        </td>
                        <td className="py-3 px-4 max-w-md">
                          <div className="font-semibold text-[#18212D]">{t(item.title, lang)}</div>
                          <div className="text-xs text-[#525E6B] mt-0.5 line-clamp-2">
                            {t(item.govtAnswerGist, lang)}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#18212D]">{t(item.askedBy, lang)}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#214A70]">{t(item.answeredBy, lang)}</div>
                          <div className="text-[11px] text-[#525E6B]">{t(item.department, lang)}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
