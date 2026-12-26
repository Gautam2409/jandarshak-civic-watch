import React, { useMemo } from 'react';
import { ExternalLink, PhoneCall, ShieldAlert } from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { GRIEVANCE_CHANNELS } from '../data/grievances';
import { t } from '../i18n/translations';

export const GrievanceRouter: React.FC = () => {
  const { lang, selectedLocality, districtFilter } = useCivic();

  const activeState = selectedLocality
    ? selectedLocality.stateId
    : districtFilter === 'rewari'
    ? 'haryana'
    : districtFilter === 'jaipur'
    ? 'rajasthan'
    : null;

  const channels = useMemo(() => {
    return GRIEVANCE_CHANNELS.filter((ch) => {
      if (!activeState) return true;
      return ch.scope === activeState || ch.scope === 'central';
    });
  }, [activeState]);

  return (
    <section className="rounded-2xl bg-white border border-[#DCE3EC] shadow-xs p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
            <ShieldAlert className="w-4 h-4" />
            <span>
              {lang === 'hi'
                ? 'आधिकारिक सरकारी शिकायत व हेल्पलाइन पोर्टल'
                : 'Official Government Grievance & Helpline Router'}
            </span>
          </div>
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#0F172A] mt-1">
            {lang === 'hi'
              ? 'सड़क, पानी, बिजली या योजना अटकी है? सीधे सही सरकारी पोर्टल पर शिकायत करें'
              : 'Road, water, power, or scheme issue? File directly on the official portal'}
          </h2>
          <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
            {lang === 'hi'
              ? 'हम कोई निजी शिकायत बॉक्स नहीं रखते — ये लिंक सीधे मुख्यमंत्री हेल्पलाइन व सरकारी ट्रैकिंग सिस्टम पर खुलते हैं।'
              : 'No middleman forms — every button below opens the statutory government portal with official ticket tracking.'}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {channels.map((ch) => {
          const scopeBadge =
            ch.scope === 'haryana'
              ? { label: lang === 'hi' ? 'हरियाणा सरकार' : 'Haryana Govt', cls: 'bg-[#EFF6FF] text-[#1E40AF]' }
              : ch.scope === 'rajasthan'
              ? { label: lang === 'hi' ? 'राजस्थान सरकार' : 'Rajasthan Govt', cls: 'bg-[#FFF7ED] text-[#C2410C]' }
              : { label: lang === 'hi' ? 'केंद्र / राष्ट्रीय' : 'Central / National', cls: 'bg-[#ECFDF5] text-[#047857]' };

          return (
            <div
              key={ch.id}
              className="rounded-xl bg-[#F8FAFC] border border-[#DCE3EC] p-4 flex flex-col justify-between hover:border-[#94A3B8] transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${scopeBadge.cls}`}>
                    {scopeBadge.label}
                  </span>
                  {ch.helplineNumber && (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0F172A] bg-white px-2 py-0.5 rounded-md border border-[#CBD5E1]">
                      <PhoneCall className="w-3 h-3 text-[#047857]" />
                      {ch.helplineNumber}
                    </span>
                  )}
                </div>

                <h3 className="text-sm font-bold text-[#0F172A] leading-snug">
                  {t(ch.portalName, lang)}
                </h3>
                <p className="text-xs font-semibold text-[#C2410C] mt-1 leading-snug">
                  {t(ch.issueType, lang)}
                </p>
                <p className="text-xs text-[#475569] mt-2 leading-relaxed">
                  {t(ch.howItWorks, lang)}
                </p>
              </div>

              <a
                href={ch.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3.5 inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-bold transition-colors"
              >
                <span>{lang === 'hi' ? 'आधिकारिक पोर्टल खोलें' : 'Open Official Portal'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          );
        })}
      </div>
    </section>
  );
};
