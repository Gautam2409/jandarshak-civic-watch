import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckSquare,
  ExternalLink,
  IndianRupee,
  Search,
  Share2,
} from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { formatCrore } from '../i18n/formatters';
import { t } from '../i18n/translations';
import { TenderBusinessTier, TenderSector } from '../types/civic';

const TIER_META: Record<
  TenderBusinessTier,
  { label: { en: string; hi: string }; sub: { en: string; hi: string }; cls: string }
> = {
  msme_gem: {
    label: { en: 'Small Business / MSME / GeM', hi: 'छोटा व्यापार / MSME / GeM वेंडर' },
    sub: { en: 'Shops, dealers, service & supply vendors', hi: 'सप्लायर, डीलर, सर्विस व छोटे उद्यमी' },
    cls: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
  },
  mid_contractor: {
    label: { en: 'Mid-Size Contractor / Integrator', hi: 'मध्यम ठेकेदार / एजेंसी' },
    sub: { en: 'Electrical, civil, IT & water firms', hi: 'सिविल, इलेक्ट्रिकल, आईटी व पाइपलाइन फर्म' },
    cls: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
  },
  large_epc: {
    label: { en: 'Large EPC + Local Sub-Contracts', hi: 'बड़ी परियोजना + स्थानीय सब-कॉन्ट्रैक्ट' },
    sub: { en: 'Track prime bidders for material/sub-work', hi: 'मटेरियल व सब-वर्क के लिए बड़ी कंपनियों से जुड़ें' },
    cls: 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]',
  },
};

const STAGE_META = {
  open_now: {
    label: { en: 'Indicative Active Window (Verify NIT)', hi: 'संभावित चालू चरण (पोर्टल पर जांचें)' },
    cls: 'bg-[#047857] text-white',
  },
  pre_bid: {
    label: { en: 'Pre-Bid / Planning Stage', hi: 'प्री-बिड / तैयारी चरण' },
    cls: 'bg-[#1D4ED8] text-white',
  },
  upcoming_pipeline: {
    label: { en: 'Indicative Upcoming Pipeline', hi: 'आगामी संभावित अवसर — तैयारी रखें' },
    cls: 'bg-[#B45309] text-white',
  },
};

const SECTORS: { id: 'all' | TenderSector; label: { en: string; hi: string } }[] = [
  { id: 'all', label: { en: 'All Business Sectors', hi: 'सभी व्यापार क्षेत्र' } },
  { id: 'solar_energy', label: { en: 'Solar & Electrical', hi: 'सोलर व इलेक्ट्रिकल' } },
  { id: 'it_smart_tech', label: { en: 'IT, CCTV & Smart Tech', hi: 'आईटी, CCTV व स्मार्ट टेक' } },
  { id: 'medical_supply', label: { en: 'Hospital & Medical Supply', hi: 'अस्पताल व मेडिकल सप्लाई' } },
  { id: 'water_sanitation', label: { en: 'Water, Pipes & STP', hi: 'पानी, पाइपलाइन व STP' } },
  { id: 'industrial_parks', label: { en: 'Industrial Parks & Estates', hi: 'औद्योगिक क्षेत्र' } },
  { id: 'rail_metro_civil', label: { en: 'Metro, Railway & Civil', hi: 'मेट्रो, रेलवे व सिविल' } },
];

function formatTenderValue(cr: number, lang: 'en' | 'hi'): string {
  if (cr < 1) {
    const lakh = Math.round(cr * 100);
    return lang === 'hi' ? `~₹${lakh} लाख` : `~₹${lakh} Lakh`;
  }
  return `~${formatCrore(cr, lang)}`;
}

export const TendersTracker: React.FC = () => {
  const { lang, selectedLocality, activeStatePack, jumpToProject, openShare } = useCivic();
  const [tierFilter, setTierFilter] = useState<'all' | TenderBusinessTier>('all');
  const [sectorFilter, setSectorFilter] = useState<'all' | TenderSector>('all');
  const [stageFilter, setStageFilter] = useState<'all' | 'open_now' | 'pre_bid' | 'upcoming_pipeline'>('all');
  const [searchText, setSearchText] = useState('');

  const stateTenders = activeStatePack?.tenders ?? [];

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return stateTenders.filter((item) => {
      if (tierFilter !== 'all' && item.businessTier !== tierFilter) return false;
      if (sectorFilter !== 'all' && item.sector !== sectorFilter) return false;
      if (stageFilter !== 'all' && item.stage !== stageFilter) return false;
      if (q) {
        const blob = [
          item.title.en,
          item.title.hi,
          item.authority,
          item.plainOpportunity.en,
          item.plainOpportunity.hi,
          item.whoCanBid.en,
          item.whoCanBid.hi,
        ]
          .join(' ')
          .toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }, [stateTenders, tierFilter, sectorFilter, stageFilter, searchText]);

  if (!selectedLocality || !activeStatePack) return null;

  const ep = activeStatePack.eprocure;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B45309]">
            <Briefcase className="w-4 h-4" />
            <span>
              {lang === 'hi'
                ? `स्थानीय व्यापार एवं ई-निविदा गाइड · ${t(activeStatePack.stateName, lang)}`
                : `Business Opportunities & Govt Procurement · ${t(activeStatePack.stateName, lang)}`}
            </span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0F172A] mt-1">
            {lang === 'hi'
              ? `टेंडर और व्यापार अवसर (${t(activeStatePack.stateName, lang)})`
              : `Tenders & Business Opportunities (${t(activeStatePack.stateName, lang)})`}
          </h1>
          <p className="text-sm sm:text-base text-[#475569] mt-1.5 max-w-3xl">
            {lang === 'hi'
              ? 'केवल बड़े सड़क ठेकेदार ही नहीं — सोलर, आईटी, मेडिकल सप्लाई, पेयजल पाइपलाइन और रेलवे/सिविल से जुड़े स्थानीय MSME उद्यमियों के लिए तैयारी गाइड व आधिकारिक ई-निविदा पोर्टल।'
              : 'Built for local MSMEs, suppliers, service vendors, and contractors across Solar, IT, Medical Equipment, Water, and Civil Works — prepare registrations early and access official e-Procurement portals directly.'}
          </p>
        </div>

        {/* Official Portals Strip */}
        <div className="flex flex-wrap gap-2 self-start">
          <a
            href="https://gem.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] hover:border-[#0F172A] text-xs font-bold text-[#0F172A]"
          >
            <span>GeM Portal</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href="https://eprocure.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] hover:border-[#0F172A] text-xs font-bold text-[#0F172A]"
          >
            <span>Central CPPP</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href={ep.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-bold"
          >
            <span>{ep.name}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Mandatory Indicative Pipeline Notice */}
      <div className="rounded-xl bg-[#FFFBEB] border border-[#FCD34D] p-4 text-xs sm:text-sm text-[#78350F] leading-relaxed">
        <strong>
          {lang === 'hi'
            ? 'ज़रूरी सूचना — यह सांकेतिक अवसर गाइड (Indicative Pipeline) है, आधिकारिक NIT नहीं:'
            : 'Important — Indicative Opportunity Pipeline (Not an Official NIT):'}
        </strong>{' '}
        {lang === 'hi'
          ? `यहां दिए गए अनुमानित मूल्य और श्रेणियां आगामी सरकारी कार्यों की तैयारी व पंजीकरण के लिए हैं। बोली लगाने से पहले सटीक Tender ID, EMD राशि और अंतिम तिथि की जांच GeM, CPPP या ${ep.name} पोर्टल पर अवश्य करें।`
          : `Estimated values and categories below are derived from active public works to help MSMEs and contractors prepare registrations early. Always verify live Tender IDs, EMD amounts, and exact bid closing dates on GeM, CPPP, or ${ep.name} before bidding.`}
      </div>

      {/* 3 Big Visual Business-Size Filter Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {(['msme_gem', 'mid_contractor', 'large_epc'] as const).map((tier) => {
          const meta = TIER_META[tier];
          const active = tierFilter === tier;
          const count = stateTenders.filter((x) => x.businessTier === tier).length;

          return (
            <button
              key={tier}
              onClick={() => setTierFilter(active ? 'all' : tier)}
              className={`text-left rounded-2xl p-4 border-2 transition-all cursor-pointer ${
                active
                  ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-md'
                  : 'bg-white text-[#0F172A] border-[#DCE3EC] hover:border-[#94A3B8]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold">{t(meta.label, lang)}</span>
                <span
                  className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                    active ? 'bg-white/20 text-white' : 'bg-[#F1F5F9] text-[#0F172A]'
                  }`}
                >
                  {count}
                </span>
              </div>
              <p className={`text-xs mt-1 ${active ? 'text-[#CBD5E1]' : 'text-[#475569]'}`}>
                {t(meta.sub, lang)}
              </p>
            </button>
          );
        })}
      </div>

      {/* Search & Stage Filter Bar */}
      <div className="civic-card rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-8 relative">
            <Search className="w-4 h-4 text-[#475569] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={
                lang === 'hi'
                  ? 'सोलर, अस्पताल, मेट्रो, पाइपलाइन, सिविल खोजें...'
                  : 'Search Solar, Hospital, Metro, Pipeline, Civil...'
              }
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F172A]"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={stageFilter}
              onChange={(e) =>
                setStageFilter(
                  e.target.value as 'all' | 'open_now' | 'pre_bid' | 'upcoming_pipeline'
                )
              }
              className="w-full py-2 px-3 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-xs font-bold text-[#0F172A]"
            >
              <option value="all">
                {lang === 'hi' ? 'सभी चरण (संभावित चालू + आगामी)' : 'All Pipeline Stages'}
              </option>
              <option value="open_now">
                {lang === 'hi' ? 'संभावित चालू चरण (NIT जांचें)' : 'Indicative Active Window'}
              </option>
              <option value="pre_bid">
                {lang === 'hi' ? 'प्री-बिड चरण' : 'Pre-Bid / Planning Stage'}
              </option>
              <option value="upcoming_pipeline">
                {lang === 'hi' ? 'आगामी संभावित अवसर' : 'Upcoming Pipeline'}
              </option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {SECTORS.map((sec) => (
            <button
              key={sec.id}
              onClick={() => setSectorFilter(sec.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border shrink-0 transition-colors cursor-pointer ${
                sectorFilter === sec.id
                  ? 'bg-[#B45309] text-white border-[#B45309]'
                  : 'bg-[#F8FAFC] text-[#0F172A] border-[#CBD5E1] hover:border-[#B45309]'
              }`}
            >
              {t(sec.label, lang)}
            </button>
          ))}
        </div>
      </div>

      {/* Tender Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filtered.map((item) => {
          const tier = TIER_META[item.businessTier];
          const stage = STAGE_META[item.stage];

          return (
            <article
              key={item.id}
              className="civic-card civic-card-hover rounded-2xl p-5 sm:p-6 border-t-4 border-t-[#B45309] flex flex-col justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${stage.cls}`}>
                      {t(stage.label, lang)}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${tier.cls}`}
                    >
                      {t(tier.label, lang)}
                    </span>
                  </div>

                  <button
                    onClick={() =>
                      openShare({
                        title: `💼 ${t(item.title, lang)}`,
                        body: `${item.authority} · ${formatTenderValue(item.estimatedValueCr, lang)}\n\n${t(
                          item.plainOpportunity,
                          lang
                        )}\n\n${lang === 'hi' ? 'पोर्टल' : 'Portal'}: ${item.portalUrl}`,
                        pathQuery: `lang=${lang}&tab=tenders&area=${selectedLocality.id}`,
                      })
                    }
                    className="p-1.5 rounded-lg bg-[#F8FAFC] hover:bg-[#E2E8F0] border border-[#CBD5E1] text-[#0F172A] cursor-pointer"
                    title="Share"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <h2 className="font-editorial text-xl font-bold text-[#0F172A] leading-snug">
                  {t(item.title, lang)}
                </h2>
                <p className="text-xs font-semibold text-[#475569] mt-1">
                  {item.authority} · {t(activeStatePack.stateName, lang)}
                </p>

                <div className="mt-3.5 grid grid-cols-2 gap-3 bg-[#F8FAFC] rounded-xl p-3 border border-[#E2E8F0]">
                  <div>
                    <span className="text-[11px] font-semibold text-[#475569] flex items-center gap-1">
                      <IndianRupee className="w-3 h-3" />
                      {lang === 'hi' ? 'अनुमानित पैकेज मूल्य' : 'Est. Package Scale'}
                    </span>
                    <p className="text-base font-extrabold text-[#0F172A] mt-0.5">
                      {formatTenderValue(item.estimatedValueCr, lang)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-[#475569]">
                      {lang === 'hi' ? 'बोली / समय-सीमा' : 'Bidding Window'}
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-[#B45309] mt-0.5">
                      {t(item.bidDeadlineOrWindow, lang)}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-[#1E293B] mt-3.5 leading-relaxed">
                  {t(item.plainOpportunity, lang)}
                </p>

                <div className="mt-3 rounded-xl bg-[#EFF6FF]/70 border border-[#BFDBFE] p-3 text-xs text-[#1E3A8A]">
                  <strong className="uppercase tracking-wider text-[10px] block mb-0.5">
                    {lang === 'hi' ? 'कौन बोली लगा सकता है:' : 'Who can bid / participate:'}
                  </strong>
                  {t(item.whoCanBid, lang)}
                </div>

                <div className="mt-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#475569] flex items-center gap-1">
                    <CheckSquare className="w-3.5 h-3.5 text-[#047857]" />
                    <span>
                      {lang === 'hi'
                        ? 'बोली के लिए ये पंजीकरण / कागज़ात तैयार रखें:'
                        : 'Prepare these registrations & docs:'}
                    </span>
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-[#334155]">
                    {item.prepChecklist.map((c, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="text-[#047857] font-bold">✓</span>
                        <span>{t(c, lang)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                <a
                  href={item.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-bold transition-colors"
                >
                  <span>
                    {lang === 'hi' ? `${item.portalName} पर देखें` : `Open ${item.portalName}`}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                {item.relatedProjectId && (
                  <button
                    onClick={() => jumpToProject(item.relatedProjectId!)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#FDBA74] text-xs font-bold text-[#9A3412] cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'मुख्य प्रोजेक्ट देखें' : 'View Parent Project'}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
