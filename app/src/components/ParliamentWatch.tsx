import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  BarChart3,
  Building2,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText,
  Info,
  Landmark,
  LayoutGrid,
  MapPin,
  MessageSquare,
  ScrollText,
  Search,
  Share2,
  Sparkles,
  Table2,
  UserRound,
} from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { PARLIAMENT_ITEMS } from '../data/parliament';
import { UI, t } from '../i18n/translations';
import { formatDate } from '../i18n/formatters';
import { matchesLocalityParliament } from '../utils/localityMatch';
import { ParliamentaryItem, ParliamentaryItemType } from '../types/civic';
import { SourceBadge } from './SourceBadge';
import { RelatedLinksBar } from './RelatedLinksBar';

const TYPE_LABELS: Record<ParliamentaryItemType, { en: string; hi: string; cls: string }> = {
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
  rule_377: {
    en: 'Rule 377 Mention',
    hi: 'नियम 377 विशेष उल्लेख',
    cls: 'bg-[#FBF1E1] text-[#8A500D] border-[#EAD2AC]',
  },
  debate: {
    en: 'House Debate',
    hi: 'सदन में बहस',
    cls: 'bg-[#E5F3ED] text-[#1E6B52] border-[#C3E2D5]',
  },
  committee_report: {
    en: 'Ministry / Cabinet Record',
    hi: 'मंत्रालय / कैबिनेट रिकॉर्ड',
    cls: 'bg-[#F3EDE3] text-[#18212D] border-[#D8CFC2]',
  },
  mplads: {
    en: 'MPLADS Work',
    hi: 'सांसद निधि (MPLADS)',
    cls: 'bg-[#E5F3ED] text-[#1E6B52] border-[#C3E2D5]',
  },
};

const TOPIC_OPTIONS: { id: string; label: { en: string; hi: string }; color: string }[] = [
  { id: 'all', label: { en: 'All Topics', hi: 'सभी विषय' }, color: '#18212D' },
  { id: 'roads_rail', label: { en: 'Roads & Rail', hi: 'सड़क व रेल' }, color: '#B54724' },
  { id: 'urban_metro', label: { en: 'Urban & Metro', hi: 'शहर व मेट्रो' }, color: '#214A70' },
  { id: 'health', label: { en: 'Health & AIIMS', hi: 'स्वास्थ्य व एम्स' }, color: '#1E6B52' },
  { id: 'water_energy', label: { en: 'Water & Solar', hi: 'पानी व सौर ऊर्जा' }, color: '#0F6E8C' },
  { id: 'industry_jobs', label: { en: 'Industry & Jobs', hi: 'उद्योग व रोजगार' }, color: '#8A500D' },
  { id: 'agriculture_rural', label: { en: 'Farmers & Rural', hi: 'किसान व ग्रामीण' }, color: '#4B6B2E' },
];

export const ParliamentWatch: React.FC = () => {
  const {
    lang,
    districtFilter,
    setDistrictFilter,
    selectedLocality,
    localityScope,
    setLocalityScope,
    setActiveTab,
    openShare,
  } = useCivic();

  const [topicFilter, setTopicFilter] = useState('all');
  const [mpFilter, setMpFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'date_desc' | 'relevance_desc'>('date_desc');
  const [searchText, setSearchText] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [expandedFacts, setExpandedFacts] = useState<Record<string, boolean>>({});

  const mpOptions = useMemo(() => {
    const map = new Map<string, { en: string; hi: string }>();
    PARLIAMENT_ITEMS.forEach((item) => {
      if (item.memberId) {
        map.set(item.memberId, item.memberName);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, []);

  // Base geo-filtered pool (used for the interactive topic breakdown bar)
  const geoPool = useMemo(() => {
    return PARLIAMENT_ITEMS.filter((item) => {
      if (selectedLocality && localityScope === 'locality' && districtFilter === selectedLocality.districtId) {
        return matchesLocalityParliament(item, selectedLocality);
      }
      if (districtFilter !== 'all' && !item.geoTags.districts.includes(districtFilter)) {
        return false;
      }
      return true;
    });
  }, [districtFilter, selectedLocality, localityScope]);

  // Interactive topic breakdown counts
  const topicBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    geoPool.forEach((item) => {
      counts[item.topic] = (counts[item.topic] ?? 0) + 1;
    });
    const maxCount = Math.max(1, ...Object.values(counts));
    return TOPIC_OPTIONS.filter((tOpt) => tOpt.id !== 'all')
      .map((tOpt) => ({
        ...tOpt,
        count: counts[tOpt.id] ?? 0,
        pct: Math.round(((counts[tOpt.id] ?? 0) / maxCount) * 100),
      }))
      .filter((tOpt) => tOpt.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [geoPool]);

  // Final filtered & sorted items (DEFAULT: Date newest first, then Relevance!)
  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return geoPool
      .filter((item) => {
        if (topicFilter !== 'all' && item.topic !== topicFilter) return false;
        if (mpFilter !== 'all' && item.memberId !== mpFilter) return false;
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
            item.ministry.en,
            item.ministry.hi,
            ...(item.geoTags.places ?? []),
          ]
            .join(' ')
            .toLowerCase();
          if (!blob.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date_desc') {
          return b.date.localeCompare(a.date) || b.relevanceScore - a.relevanceScore;
        }
        return b.relevanceScore - a.relevanceScore || b.date.localeCompare(a.date);
      });
  }, [geoPool, topicFilter, mpFilter, searchText, sortBy]);

  const toggleFacts = (id: string) => {
    setExpandedFacts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleShareItem = (item: ParliamentaryItem) => {
    openShare({
      title: `🏛️ ${t(item.title, lang)}`,
      body: `${lang === 'hi' ? 'पूछा' : 'Asked by'}: ${t(item.askedBy, lang)}\n${
        lang === 'hi' ? 'उत्तर दिया' : 'Answered by'
      }: ${t(item.answeredBy, lang)}\n${item.house} · ${formatDate(item.date, lang)}\n\n${t(
        item.summary,
        lang
      )}\n\n${t(UI.parliament.whyItMatters, lang)}: ${t(item.whyItMatters, lang)}\n\n${
        lang === 'hi' ? 'स्रोत' : 'Source'
      }: ${item.sources[0]?.url ?? 'https://sansad.in/'}`,
      pathQuery: `lang=${lang}&tab=parliament${selectedLocality ? `&area=${selectedLocality.id}` : ''}`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#214A70]">
            <Landmark className="w-4 h-4" />
            <span>{lang === 'hi' ? 'द्वार 1 · संसद रिकॉर्ड' : 'Door 1 · Parliamentary Records'}</span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#18212D] mt-1">
            {t(UI.parliament.title, lang)}
          </h1>
          <p className="text-sm sm:text-base text-[#525E6B] mt-1.5 max-w-2xl">
            {t(UI.parliament.subtitle, lang)}
          </p>
        </div>

        {/* Cross-link to Assemblies + View Toggle */}
        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            onClick={() => setActiveTab('assembly')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F9EAE4] hover:bg-[#F3DDD3] border border-[#EBC7B8] text-xs font-bold text-[#B54724] cursor-pointer"
          >
            <ScrollText className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'विधानसभा (विधायक) देखें' : 'State Assemblies (MLAs)'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <div className="inline-flex items-center bg-[#F3EDE3] p-1 rounded-xl border border-[#D8CFC2]">
          <button
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === 'cards' ? 'bg-white text-[#18212D] shadow-xs' : 'text-[#525E6B]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{t(UI.parliament.cardView, lang)}</span>
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === 'table' ? 'bg-white text-[#18212D] shadow-xs' : 'text-[#525E6B]'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>{t(UI.parliament.tableView, lang)}</span>
          </button>
          </div>
        </div>
      </div>

      {/* Active Locality Scope Banner */}
      {selectedLocality && districtFilter === selectedLocality.districtId && (
        <div className="rounded-xl bg-[#F9EAE4]/80 border border-[#EBC7B8] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs sm:text-sm">
          <div className="flex items-center gap-2 text-[#8C3317] font-medium">
            <MapPin className="w-4 h-4 shrink-0" />
            <span>
              {localityScope === 'locality'
                ? lang === 'hi'
                  ? `निर्वाचन क्षेत्र फ़िल्टर: ${t(selectedLocality.lokSabhaName, lang)} व ${t(selectedLocality.assemblyName, lang)} से जुड़े रिकॉर्ड`
                  : `Constituency filter: records touching ${t(selectedLocality.lokSabhaName, lang)} / ${t(selectedLocality.assemblyName, lang)}`
                : lang === 'hi'
                ? `पूरे जिले के रिकॉर्ड दिखाए जा रहे हैं`
                : `Showing all records for the full district`}
            </span>
          </div>
          <div className="inline-flex items-center bg-white p-0.5 rounded-lg border border-[#EBC7B8] self-start sm:self-auto">
            <button
              onClick={() => setLocalityScope('locality')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                localityScope === 'locality' ? 'bg-[#B54724] text-white' : 'text-[#525E6B]'
              }`}
            >
              {lang === 'hi' ? 'मेरी सीट' : 'My Constituency'}
            </button>
            <button
              onClick={() => setLocalityScope('district')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                localityScope === 'district' ? 'bg-[#B54724] text-white' : 'text-[#525E6B]'
              }`}
            >
              {lang === 'hi' ? 'पूरा जिला' : 'Full District'}
            </button>
          </div>
        </div>
      )}

      {/* INTERACTIVE PARLIAMENTARY PULSE PANEL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Interactive Topic Breakdown Bars */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#D8CFC2] p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#214A70]">
              <BarChart3 className="w-4 h-4" />
              <span>
                {lang === 'hi'
                  ? 'संसद में किस विषय पर कितनी चर्चा हुई (फ़िल्टर करने के लिए क्लिक करें)'
                  : 'What Parliament Discussed Most (Click any bar to filter)'}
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
                  className={`w-full text-left group flex items-center gap-3 p-1.5 rounded-lg transition-colors cursor-pointer ${
                    active ? 'bg-[#F3EDE3]' : 'hover:bg-[#FAF7F2]'
                  }`}
                >
                  <span className="w-28 sm:w-36 text-xs font-semibold text-[#18212D] truncate">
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

        {/* Context Note + Quick Stats */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white rounded-2xl border border-[#D8CFC2] p-4 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#525E6B]">
                {lang === 'hi' ? 'कुल रिकॉर्ड' : 'Matched Records'}
              </p>
              <p className="font-editorial text-3xl font-bold text-[#18212D] mt-1">{filtered.length}</p>
              <p className="text-[11px] text-[#525E6B] mt-0.5">
                {lang === 'hi' ? '18वीं लोकसभा व राज्यसभा' : '18th LS & Rajya Sabha'}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#D8CFC2] p-4 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#525E6B]">
                {lang === 'hi' ? 'औसत प्रासंगिकता' : 'Avg. Local Relevance'}
              </p>
              <p className="font-editorial text-3xl font-bold text-[#1E6B52] mt-1">
                {filtered.length > 0
                  ? Math.round(filtered.reduce((s, i) => s + i.relevanceScore, 0) / filtered.length)
                  : 0}
                %
              </p>
              <p className="text-[11px] text-[#525E6B] mt-0.5">
                {lang === 'hi' ? 'उच्च-प्राथमिकता फ़िल्टर' : 'Noise-filtered score'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#E8F0F8]/80 border border-[#C5D8EC] p-4 flex items-start gap-2.5 text-xs text-[#1B3A57]">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#214A70]" />
            <p className="leading-relaxed">{t(UI.parliament.neutralityNote, lang)}</p>
          </div>
        </div>
      </div>

      {/* Filter & Sort Bar */}
      <div className="bg-white rounded-2xl border border-[#D8CFC2] p-4 space-y-3.5 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Search */}
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-[#525E6B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={
                lang === 'hi'
                  ? 'एम्स, गडकरी, मेट्रो, परकोटा, कोसली खोजें...'
                  : 'Search AIIMS, Gadkari, Metro, Parkota...'
              }
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#214A70]"
            />
          </div>

          {/* District Filter */}
          <div className="md:col-span-3 flex items-center gap-1 bg-[#FAF7F2] p-1 rounded-xl border border-[#D8CFC2]">
            {(['all', 'rewari', 'jaipur'] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDistrictFilter(d)}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  districtFilter === d
                    ? 'bg-[#18212D] text-white'
                    : 'text-[#525E6B] hover:text-[#18212D]'
                }`}
              >
                {d === 'all'
                  ? lang === 'hi'
                    ? 'दोनों'
                    : 'Both'
                  : d === 'rewari'
                  ? lang === 'hi'
                    ? 'रेवाड़ी'
                    : 'Rewari'
                  : lang === 'hi'
                  ? 'जयपुर'
                  : 'Jaipur'}
              </button>
            ))}
          </div>

          {/* MP Filter */}
          <div className="md:col-span-2">
            <select
              value={mpFilter}
              onChange={(e) => setMpFilter(e.target.value)}
              aria-label="Filter by MP"
              className="w-full py-2 px-2.5 rounded-xl bg-[#FAF7F2] border border-[#D8CFC2] text-xs font-semibold text-[#18212D] focus:outline-none focus:border-[#214A70]"
            >
              <option value="all">{t(UI.parliament.allMps, lang)}</option>
              {mpOptions.map((mp) => (
                <option key={mp.id} value={mp.id}>
                  {t(mp.name, lang)}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Switch: Date First (Default) vs Relevance First */}
          <div className="md:col-span-3 flex items-center gap-1 bg-[#FAF7F2] p-1 rounded-xl border border-[#D8CFC2]">
            <button
              onClick={() => setSortBy('date_desc')}
              className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                sortBy === 'date_desc' ? 'bg-[#214A70] text-white' : 'text-[#525E6B]'
              }`}
              title="Sort by newest date first, then relevance"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'नवीनतम तारीख' : 'Newest Date'}</span>
            </button>
            <button
              onClick={() => setSortBy('relevance_desc')}
              className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                sortBy === 'relevance_desc' ? 'bg-[#214A70] text-white' : 'text-[#525E6B]'
              }`}
              title="Sort by highest local relevance first, then date"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'प्रासंगिकता' : 'Relevance'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* CARDS VIEW — Legislative Q&A Dialogue Style */}
      {viewMode === 'cards' ? (
        <div className="space-y-4">
          {filtered.map((item) => {
            const typeMeta = TYPE_LABELS[item.type];
            const isMatchingUserMp =
              selectedLocality && item.memberId && item.memberId === selectedLocality.mpId;
            const isExpanded = Boolean(expandedFacts[item.id]);

            return (
              <article
                key={item.id}
                className={`civic-card rounded-2xl border-l-4 border-l-[#1D4ED8] p-5 sm:p-6 transition-all ${
                  isMatchingUserMp ? 'ring-2 ring-[#1D4ED8]/25' : ''
                }`}
              >
                {/* Top Meta Row */}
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
                    <span className="text-xs font-medium text-[#525E6B]">{item.house}</span>
                    {isMatchingUserMp && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#18212D] text-white">
                        {lang === 'hi' ? 'आपके सांसद' : 'Your MP'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E5F3ED] text-[#1E6B52]"
                      title={t(item.relevanceReason, lang)}
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>
                        {t(UI.parliament.relevance, lang)}: {item.relevanceScore}%
                      </span>
                    </span>
                    <button
                      onClick={() => handleShareItem(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF7F2] hover:bg-[#F3EDE3] border border-[#D8CFC2] text-xs font-semibold text-[#18212D] cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{lang === 'hi' ? 'भेजें' : 'Share'}</span>
                    </button>
                  </div>
                </div>

                {/* Title */}
                <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#18212D] leading-snug">
                  {t(item.title, lang)}
                </h2>

                {/* Relevance explanation */}
                <p className="mt-2 text-xs text-[#047857] font-medium">
                  {lang === 'hi' ? 'क्यों प्रासंगिक है:' : 'Why relevant here:'} {t(item.relevanceReason, lang)}
                </p>

                {/* WHO ASKED vs WHO RESPONDED — Clean Legislative Exchange Strip */}
                <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  {/* Asked By Side */}
                  <div className="rounded-xl bg-[#FAF7F2] border border-[#E2D9CC] p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2.5 pb-2.5 mb-2.5 border-b border-[#EAE2D6]">
                        <div className="w-8 h-8 rounded-full bg-[#F9EAE4] text-[#B54724] flex items-center justify-center shrink-0">
                          <UserRound className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#B54724]">
                            {lang === 'hi' ? 'प्रश्न पूछा / मुद्दा उठाया' : 'Asked / Raised By'}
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
                  </div>

                  {/* Answered By Side */}
                  <div className="rounded-xl bg-[#F4F8FC] border border-[#C5D8EC] p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2.5 pb-2.5 mb-2.5 border-b border-[#D7E5F2]">
                        <div className="w-8 h-8 rounded-full bg-[#E8F0F8] text-[#214A70] flex items-center justify-center shrink-0">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#214A70]">
                            {lang === 'hi' ? 'सरकार की ओर से उत्तर दिया' : 'Responded By (Government)'}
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
                        {t(item.ministryAnswerGist, lang)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Why it matters locally */}
                <div className="mt-3.5 rounded-xl bg-[#E5F3ED]/60 border border-[#C3E2D5] p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E6B52] mb-1 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{t(UI.parliament.whyItMatters, lang)}</span>
                  </p>
                  <p className="text-sm text-[#18212D] leading-relaxed">
                    {t(item.whyItMatters, lang)}
                  </p>
                </div>

                {/* Direct Connected Projects & Schemes */}
                <RelatedLinksBar
                  projectIds={item.relatedProjectIds}
                  schemeIds={item.relatedSchemeIds}
                />

                {/* Expandable Key Facts Drawer (Interactive!) */}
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

                {/* Summary disclaimer + Geo Tags */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#525E6B]">
                  <span className="inline-flex items-center gap-1 italic">
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    {t(UI.parliament.summaryNote, lang)}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {item.geoTags.districts.map((d) => (
                      <span
                        key={d}
                        className="px-2 py-0.5 rounded bg-[#F3EDE3] text-[#18212D] font-semibold uppercase"
                      >
                        {d === 'rewari' ? (lang === 'hi' ? 'रेवाड़ी' : 'Rewari') : lang === 'hi' ? 'जयपुर' : 'Jaipur'}
                      </span>
                    ))}
                  </div>
                </div>

                <SourceBadge
                  sources={item.sources}
                  lastVerified={item.lastVerified}
                  lang={lang}
                />
              </article>
            );
          })}
        </div>
      ) : (
        /* POWER-USER DETAILS TABLE VIEW */
        <div className="bg-white rounded-2xl border border-[#D8CFC2] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F3EDE3] border-b border-[#D8CFC2] text-[#18212D]">
                  <th className="py-3 px-4 font-bold">{lang === 'hi' ? 'तारीख / सदन' : 'Date / House'}</th>
                  <th className="py-3 px-4 font-bold">{lang === 'hi' ? 'विषय' : 'Subject'}</th>
                  <th className="py-3 px-4 font-bold">{lang === 'hi' ? 'पूछा गया' : 'Asked By'}</th>
                  <th className="py-3 px-4 font-bold">{lang === 'hi' ? 'उत्तर दिया' : 'Answered By'}</th>
                  <th className="py-3 px-4 font-bold">{lang === 'hi' ? 'प्रासंगिकता' : 'Relevance'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE2D6]">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF7F2]">
                    <td className="py-3 px-4 whitespace-nowrap text-[#525E6B]">
                      <div className="font-semibold text-[#18212D]">{formatDate(item.date, lang)}</div>
                      <div className="text-[11px]">{item.house}</div>
                    </td>
                    <td className="py-3 px-4 max-w-md">
                      <div className="font-semibold text-[#18212D]">{t(item.title, lang)}</div>
                      <div className="text-xs text-[#525E6B] mt-0.5 line-clamp-2">
                        {t(item.ministryAnswerGist, lang)}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#18212D]">{t(item.askedBy, lang)}</div>
                      <div className="text-[11px] text-[#525E6B]">{t(item.askedByMeta, lang)}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#214A70]">{t(item.answeredBy, lang)}</div>
                      <div className="text-[11px] text-[#525E6B]">{t(item.ministry, lang)}</div>
                    </td>
                    <td className="py-3 px-4 font-bold text-[#1E6B52]">{item.relevanceScore}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
