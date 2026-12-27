import React from 'react';
import { ArrowRight, Building2, Gift, Link2, MapPinned } from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { formatCrore } from '../i18n/formatters';
import { t } from '../i18n/translations';
import { CivicProject, CivicScheme } from '../types/civic';

interface RelatedLinksBarProps {
  projectIds?: string[];
  schemeIds?: string[];
}

export const RelatedLinksBar: React.FC<RelatedLinksBarProps> = ({ projectIds, schemeIds }) => {
  const { lang, activeStatePack, allSchemesForState, jumpToProject, jumpToScheme } = useCivic();

  const projects = activeStatePack?.projects ?? [];

  const linkedProjects = (projectIds ?? [])
    .map((id) => projects.find((p) => p.id === id))
    .filter(Boolean) as CivicProject[];

  const linkedSchemes = (schemeIds ?? [])
    .map((id) => allSchemesForState.find((s) => s.id === id))
    .filter(Boolean) as CivicScheme[];

  if (linkedProjects.length === 0 && linkedSchemes.length === 0) return null;

  return (
    <div className="mt-3.5 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] p-3">
      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#475569] mb-2">
        <Link2 className="w-3.5 h-3.5 text-[#1E40AF]" />
        <span>
          {lang === 'hi'
            ? 'इस मुद्दे से जुड़ी परियोजना या योजना सीधे खोलें:'
            : 'Directly connected Project or Scheme — click to open:'}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {linkedProjects.map((proj) => {
          const cost = formatCrore(proj.revisedCostCr ?? proj.sanctionedCostCr, lang);
          return (
            <button
              key={proj.id}
              onClick={() => jumpToProject(proj.id)}
              className="group inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#FDBA74] text-xs font-bold text-[#9A3412] transition-all cursor-pointer text-left"
            >
              <Building2 className="w-3.5 h-3.5 shrink-0 text-[#C2410C]" />
              <span>
                {lang === 'hi' ? 'प्रोजेक्ट:' : 'Project:'}{' '}
                {t(proj.name, lang).split('—')[0].split('(')[0].trim()} ({cost} ·{' '}
                {proj.progressPercent}%)
              </span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0 group-hover:translate-x-0.5 transition-transform" />
            </button>
          );
        })}

        {linkedSchemes.map((sch) => {
          const isArea = sch.kind === 'place';
          return (
            <button
              key={sch.id}
              onClick={() => jumpToScheme(sch.id, isArea)}
              className={`group inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer text-left ${
                isArea
                  ? 'bg-[#EFF6FF] hover:bg-[#DBEAFE] border-[#93C5FD] text-[#1E3A8A]'
                  : 'bg-[#ECFDF5] hover:bg-[#D1FAE5] border-[#6EE7B7] text-[#065F46]'
              }`}
            >
              {isArea ? (
                <MapPinned className="w-3.5 h-3.5 shrink-0 text-[#1D4ED8]" />
              ) : (
                <Gift className="w-3.5 h-3.5 shrink-0 text-[#047857]" />
              )}
              <span>
                {isArea
                  ? lang === 'hi'
                    ? 'जिला मिशन:'
                    : 'Area Mission:'
                  : lang === 'hi'
                  ? 'योजना:'
                  : 'Scheme:'}{' '}
                {t(sch.name, lang).split('(')[0].trim()}
              </span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0 group-hover:translate-x-0.5 transition-transform" />
            </button>
          );
        })}
      </div>
    </div>
  );
};
