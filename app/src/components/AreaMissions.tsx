import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Database,
  ExternalLink,
  Gift,
  MapPinned,
  Sparkles,
  X,
} from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { SCHEMES } from '../data/schemes';
import { t } from '../i18n/translations';
import { formatDate } from '../i18n/formatters';
import { SourceBadge } from './SourceBadge';

export const AreaMissions: React.FC = () => {
  const {
    lang,
    districtFilter,
    setDistrictFilter,
    setActiveTab,
    spotlightSchemeId,
    setSpotlightSchemeId,
  } = useCivic();
  const [openSnapshots, setOpenSnapshots] = useState<Record<string, boolean>>({
    'place-jjm-har-ghar-jal': true, // Open first card by default so user immediately discovers the inline official data feature!
  });

  const spotlightMission = useMemo(
    () =>
      spotlightSchemeId
        ? SCHEMES.find((s) => s.id === spotlightSchemeId && s.kind === 'place') ?? null
        : null,
    [spotlightSchemeId]
  );

  const placeSchemes = useMemo(() => {
    if (spotlightMission) return [spotlightMission];
    return SCHEMES.filter((s) => s.kind === 'place').filter((s) => {
      if (districtFilter === 'all') return true;
      return s.districtCoverage?.some((cov) => cov.districtId === districtFilter) ?? true;
    });
  }, [districtFilter, spotlightMission]);

  const toggleSnapshot = (id: string) => {
    setOpenSnapshots((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
          <MapPinned className="w-4 h-4" />
          <span>
            {lang === 'hi'
              ? 'जिला व शहर स्तरीय मिशन'
              : 'District & City-Level Development Missions'}
          </span>
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0F172A] mt-1">
          {lang === 'hi' ? 'इलाके की सरकारी योजनाएं (जिला मिशन)' : 'Area Schemes & Civic Missions'}
        </h1>
        <p className="text-sm sm:text-base text-[#475569] mt-1.5 max-w-2xl">
          {lang === 'hi'
            ? 'जल जीवन मिशन, अमृत 2.0, स्मार्ट सिटी, अमृत भारत स्टेशन और ग्रामीण सड़कों की जिले-वार स्थिति — आधिकारिक आंकड़े सीधे कार्ड के अंदर देखें।'
            : 'Track district-wide missions like Jal Jeevan Mission, AMRUT 2.0, Jaipur Smart City, Amrit Bharat Stations, and PMGSY — with official data tables toggleable right inside each card.'}
        </p>
      </div>

      {/* UNMISSABLE 2-CARD VISUAL SWITCHER */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <button
          onClick={() => setActiveTab('schemes')}
          className="text-left rounded-2xl p-4 border-2 bg-white text-[#0F172A] border-[#DCE3EC] hover:border-[#047857] flex items-start justify-between gap-3 cursor-pointer transition-all"
        >
          <div>
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4 text-[#047857]" />
              <span className="text-sm sm:text-base font-bold">
                {lang === 'hi' ? 'मेरे और परिवार के लिए योजनाएं' : 'Schemes for Me & My Family'}
              </span>
            </div>
            <p className="text-xs text-[#475569] mt-1">
              {lang === 'hi'
                ? 'स्वास्थ्य बीमा, महिला सहायता, छात्रवृत्ति, किसान सम्मान, सोलर व पेंशन'
                : 'Health cover, women DBT, scholarships, farmer support, solar & pensions'}
            </p>
          </div>
          <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#047857] shrink-0">
            34
          </span>
        </button>

        <button
          onClick={() => setActiveTab('area_schemes')}
          className="text-left rounded-2xl p-4 border-2 bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-md flex items-start justify-between gap-3 cursor-pointer"
        >
          <div>
            <div className="flex items-center gap-2">
              <MapPinned className="w-4 h-4 text-[#93C5FD]" />
              <span className="text-sm sm:text-base font-bold">
                {lang === 'hi' ? 'जिले और इलाके के मिशन' : 'District & Area Public Missions'}
              </span>
            </div>
            <p className="text-xs text-[#DBEAFE] mt-1">
              {lang === 'hi'
                ? 'जल जीवन मिशन, अमृत 2.0, स्मार्ट सिटी, अमृत भारत स्टेशन व ग्रामीण सड़कें'
                : 'Jal Jeevan Mission, AMRUT 2.0, Smart City, Amrit Bharat Stations & PMGSY'}
            </p>
          </div>
          <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-white/20 text-white shrink-0">
            6
          </span>
        </button>
      </div>

      {spotlightMission && (
        <div className="rounded-2xl bg-[#0F172A] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <Sparkles className="w-4 h-4 text-[#93C5FD] shrink-0" />
            <span>
              <strong>{lang === 'hi' ? 'चयनित मिशन:' : 'Linked Area Mission:'}</strong>{' '}
              {t(spotlightMission.name, lang)}
            </span>
          </div>
          <button
            onClick={() => setSpotlightSchemeId(null)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'सभी 6 जिला मिशन देखें' : 'Show all 6 missions'}</span>
          </button>
        </div>
      )}

      {/* District Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-[#D8CFC2] p-3.5 shadow-xs">
        <div className="flex items-center gap-1 bg-[#FAF7F2] p-1 rounded-xl border border-[#D8CFC2]">
          {(['all', 'rewari', 'jaipur'] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDistrictFilter(d)}
              className={`py-1.5 px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                districtFilter === d
                  ? 'bg-[#18212D] text-white'
                  : 'text-[#525E6B] hover:text-[#18212D]'
              }`}
            >
              {d === 'all'
                ? lang === 'hi'
                  ? 'दोनों जिले'
                  : 'Both Districts'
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
        <span className="text-xs text-[#525E6B] font-medium">
          {lang === 'hi'
            ? `${placeSchemes.length} सक्रिय जिला-स्तरीय मिशन`
            : `${placeSchemes.length} active district-level missions`}
        </span>
      </div>

      {/* Mission Cards with Inline Official Data Toggle */}
      <div className="space-y-5">
        {placeSchemes.map((s) => {
          const isOpen = Boolean(openSnapshots[s.id]);
          const filteredCoverage = s.districtCoverage?.filter((cov) =>
            districtFilter === 'all' ? true : cov.districtId === districtFilter
          );

          return (
            <article
              key={s.id}
              className="bg-white rounded-2xl border border-[#D8CFC2] p-5 sm:p-6 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E8F0F8] text-[#214A70]">
                    {lang === 'hi' ? 'जिला / क्षेत्र स्तरीय मिशन' : 'District / Area Development Mission'}
                  </span>
                  <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#18212D] mt-2">
                    {t(s.name, lang)}
                  </h2>
                </div>

                {/* Action buttons: Inline Official Data Toggle + External Portal */}
                <div className="flex flex-wrap items-center gap-2">
                  {s.officialDataSnapshot && (
                    <button
                      onClick={() => toggleSnapshot(s.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                        isOpen
                          ? 'bg-[#214A70] text-white border-[#214A70]'
                          : 'bg-[#E8F0F8] hover:bg-[#D8E7F5] text-[#214A70] border-[#C5D8EC]'
                      }`}
                    >
                      <Database className="w-3.5 h-3.5" />
                      <span>
                        {isOpen
                          ? lang === 'hi'
                            ? 'आधिकारिक आंकड़े छिपाएं'
                            : 'Hide Official Data'
                          : lang === 'hi'
                          ? 'आधिकारिक आंकड़े यहीं देखें'
                          : 'View Official Data Here'}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}

                  <a
                    href={s.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#F3EDE3] border border-[#D8CFC2] text-xs font-semibold text-[#18212D]"
                  >
                    <span>{lang === 'hi' ? 'आधिकारिक पोर्टल' : 'Official Portal'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <p className="text-sm text-[#3C4B57] mt-2.5 leading-relaxed">
                {t(s.plainExplanation, lang)}
              </p>

              {/* High-level District Summary Cards */}
              {filteredCoverage && filteredCoverage.length > 0 && (
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredCoverage.map((cov) => (
                    <div
                      key={cov.districtId}
                      className="rounded-xl bg-[#FAF7F2] border border-[#E2D9CC] p-4"
                    >
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#B54724]">
                        {t(cov.metricLabel, lang)}
                      </p>
                      <p className="font-editorial text-lg font-bold text-[#18212D] mt-1">
                        {t(cov.metricValue, lang)}
                      </p>
                      <p className="text-xs text-[#525E6B] mt-1.5 leading-relaxed">
                        {t(cov.statusSummary, lang)}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* EXPANDABLE INLINE OFFICIAL DATA SNAPSHOT */}
              {s.officialDataSnapshot && isOpen && (
                <div className="mt-4 rounded-xl border-2 border-[#214A70]/25 bg-[#F4F8FC] overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#214A70] text-white flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold inline-flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5" />
                      {t(s.officialDataSnapshot.portalName, lang)}
                    </span>
                    <span className="text-[#D7E5F2]">
                      {lang === 'hi' ? 'डेटा दिनांक:' : 'Snapshot as of'}{' '}
                      {formatDate(s.officialDataSnapshot.asOf, lang)}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-[#D7E5F2] bg-[#E8F0F8]/70 text-[#18212D]">
                          <th className="py-2.5 px-4 font-bold">
                            {lang === 'hi' ? 'आधिकारिक संकेतक' : 'Official Metric'}
                          </th>
                          {districtFilter !== 'jaipur' && (
                            <th className="py-2.5 px-4 font-bold">
                              {lang === 'hi' ? 'रेवाड़ी (हरियाणा)' : 'Rewari (Haryana)'}
                            </th>
                          )}
                          {districtFilter !== 'rewari' && (
                            <th className="py-2.5 px-4 font-bold">
                              {lang === 'hi' ? 'जयपुर (राजस्थान)' : 'Jaipur (Rajasthan)'}
                            </th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D7E5F2] bg-white">
                        {s.officialDataSnapshot.rows.map((row, idx) => (
                          <tr key={idx}>
                            <td className="py-2.5 px-4 font-semibold text-[#18212D]">
                              <div>{t(row.label, lang)}</div>
                              {row.progressPct !== undefined && (
                                <div className="mt-1.5 w-32 h-1.5 rounded-full bg-[#EFE9DF] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#1E6B52]"
                                    style={{ width: `${row.progressPct}%` }}
                                  />
                                </div>
                              )}
                            </td>
                            {districtFilter !== 'jaipur' && (
                              <td className="py-2.5 px-4 text-[#3C4B57]">
                                {row.rewariValue ? t(row.rewariValue, lang) : '—'}
                              </td>
                            )}
                            {districtFilter !== 'rewari' && (
                              <td className="py-2.5 px-4 text-[#3C4B57]">
                                {row.jaipurValue ? t(row.jaipurValue, lang) : '—'}
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="px-4 py-2.5 bg-[#F4F8FC] border-t border-[#D7E5F2] text-[11px] text-[#3C4B57]">
                    {t(s.officialDataSnapshot.footnote, lang)}
                  </div>
                </div>
              )}

              <SourceBadge sources={s.sources} lastVerified={s.lastVerified} lang={lang} />
            </article>
          );
        })}
      </div>
    </div>
  );
};
