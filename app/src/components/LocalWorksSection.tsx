import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, ExternalLink, MapPin, Share2, Sparkles } from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { LOCAL_FUND_WORKS } from '../data/localWorks';
import { t } from '../i18n/translations';
import { SourceBadge } from './SourceBadge';

export const LocalWorksSection: React.FC = () => {
  const { lang, districtFilter, selectedLocality, localityScope, openShare } = useCivic();
  const [fundFilter, setFundFilter] = useState<'all' | 'MPLADS' | 'MLALADS'>('all');

  const filtered = useMemo(() => {
    return LOCAL_FUND_WORKS.filter((w) => {
      if (selectedLocality && localityScope === 'locality' && districtFilter === selectedLocality.districtId) {
        if (w.assemblyId !== selectedLocality.assemblyId && w.lokSabhaId !== selectedLocality.lokSabhaId) {
          return false;
        }
      } else if (districtFilter !== 'all' && w.districtId !== districtFilter) {
        return false;
      }
      if (fundFilter !== 'all' && w.fundType !== fundFilter) return false;
      return true;
    });
  }, [districtFilter, selectedLocality, localityScope, fundFilter]);

  const totalLakh = useMemo(() => filtered.reduce((s, w) => s + w.costLakh, 0), [filtered]);

  return (
    <div className="space-y-5">
      {/* Friendly Citizen Explainer Banner */}
      <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#047857]">
            <Sparkles className="w-4 h-4" />
            <span>
              {lang === 'hi'
                ? 'सांसद निधि (MPLADS) और विधायक कोष (MLA-LAD) के मोहल्ला-स्तरीय काम'
                : 'Neighborhood MP & MLA Constituency Fund Works'}
            </span>
          </div>
          <p className="text-sm text-[#064E3B] mt-1 leading-relaxed max-w-3xl">
            {lang === 'hi'
              ? 'बड़े हाईवे और मेट्रो के अलावा, हर सांसद को ₹5 करोड़/वर्ष (eSakshi पोर्टल) और विधायकों को स्थानीय विकास कोष मिलता है — जिससे आपकी गली की टाइल सड़क, पार्क जिम, स्कूल कमरे, आरओ प्याऊ और सोलर लाइटें लगती हैं।'
              : 'Beyond mega-highways, every MP receives ₹5 Crore/year (tracked on MoSPI eSakshi) and MLAs receive local area grants for everyday neighborhood needs: paved lanes, RO water coolers, solar lights, open gyms, and school labs.'}
          </p>
        </div>

        <a
          href="https://mplads.mospi.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold shrink-0 self-start md:self-center"
        >
          <span>{lang === 'hi' ? 'आधिकारिक eSakshi पोर्टल' : 'Official eSakshi Portal'}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Filter & Summary Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-[#DCE3EC] p-3.5">
        <div className="flex items-center gap-1.5">
          {(['all', 'MPLADS', 'MLALADS'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFundFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                fundFilter === f
                  ? 'bg-[#0F172A] text-white'
                  : 'bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A] border border-[#DCE3EC]'
              }`}
            >
              {f === 'all'
                ? lang === 'hi'
                  ? 'सभी स्थानीय काम'
                  : 'All Local Works'
                : f === 'MPLADS'
                ? lang === 'hi'
                  ? 'सांसद निधि (MPLADS)'
                  : 'MP Fund (MPLADS)'
                : lang === 'hi'
                ? 'विधायक कोष (MLA Fund)'
                : 'MLA Local Fund'}
            </button>
          ))}
        </div>

        <span className="text-xs font-bold text-[#0F172A]">
          {filtered.length} {lang === 'hi' ? 'स्थानीय कार्य' : 'neighborhood works'} ·{' '}
          <span className="text-[#047857]">
            ₹{totalLakh.toLocaleString('en-IN')} {lang === 'hi' ? 'लाख' : 'Lakh'}
          </span>
        </span>
      </div>

      {/* Local Works Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((w) => {
          const statusMeta =
            w.status === 'completed'
              ? { label: { en: 'Completed', hi: 'पूरा हो चुका' }, cls: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]' }
              : w.status === 'in_progress'
              ? { label: { en: 'Work Going On', hi: 'काम चल रहा है' }, cls: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' }
              : { label: { en: 'Sanctioned', hi: 'स्वीकृत' }, cls: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]' };

          return (
            <article
              key={w.id}
              className="civic-card civic-card-hover rounded-2xl p-5 border-l-4 border-l-[#047857] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        w.fundType === 'MPLADS'
                          ? 'bg-[#EFF6FF] text-[#1E40AF]'
                          : 'bg-[#FFF7ED] text-[#C2410C]'
                      }`}
                    >
                      {w.fundType === 'MPLADS'
                        ? lang === 'hi'
                          ? 'सांसद निधि (MPLADS)'
                          : 'MP Fund (MPLADS)'
                        : lang === 'hi'
                        ? 'विधायक कोष (MLA-LAD)'
                        : 'MLA Local Fund'}
                    </span>
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusMeta.cls}`}>
                      {w.status === 'completed' ? (
                        <CheckCircle2 className="w-3 h-3 inline mr-1" />
                      ) : (
                        <Clock className="w-3 h-3 inline mr-1" />
                      )}
                      {t(statusMeta.label, lang)}
                    </span>
                  </div>

                  <span className="text-sm font-extrabold text-[#0F172A] bg-[#F8FAFC] px-2.5 py-1 rounded-lg border border-[#DCE3EC]">
                    ₹{w.costLakh} {lang === 'hi' ? 'लाख' : 'Lakh'}
                  </span>
                </div>

                <h3 className="font-editorial text-lg sm:text-xl font-bold text-[#0F172A] leading-snug">
                  {t(w.title, lang)}
                </h3>

                <p className="text-xs font-semibold text-[#475569] mt-1.5 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#C2410C] shrink-0" />
                  <span>{t(w.locationDetail, lang)}</span>
                </p>

                <p className="text-xs text-[#1E40AF] font-semibold mt-1">
                  {lang === 'hi' ? 'अनुशंसा:' : 'Recommended by:'} {t(w.recommendedBy, lang)}
                </p>

                <div className="mt-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-xs sm:text-sm text-[#0F172A] leading-relaxed">
                  <span className="font-bold text-[#047857]">
                    {lang === 'hi' ? 'सीधा फायदा: ' : 'Neighborhood benefit: '}
                  </span>
                  {t(w.citizenBenefit, lang)}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between">
                <SourceBadge
                  sources={[w.portalSource]}
                  lastVerified={w.lastVerified}
                  lang={lang}
                  compact
                />
                <button
                  onClick={() =>
                    openShare({
                      title: `🏘️ ${t(w.title, lang)} (₹${w.costLakh} Lakh)`,
                      body: `${t(w.locationDetail, lang)}\n${t(w.recommendedBy, lang)}\n\n${t(w.citizenBenefit, lang)}`,
                      pathQuery: `lang=${lang}&tab=projects`,
                    })
                  }
                  className="p-1.5 rounded-lg bg-[#F8FAFC] hover:bg-[#E2E8F0] border border-[#DCE3EC] text-[#0F172A] cursor-pointer shrink-0"
                  title="Share"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
