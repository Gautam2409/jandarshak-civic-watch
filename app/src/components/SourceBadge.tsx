import React from 'react';
import { CalendarCheck2, ExternalLink } from 'lucide-react';
import { Lang, SourceRef } from '../types/civic';
import { formatDate } from '../i18n/formatters';
import { UI, t } from '../i18n/translations';

interface SourceBadgeProps {
  sources: SourceRef[];
  lastVerified: string;
  lang: Lang;
  compact?: boolean;
}

export const SourceBadge: React.FC<SourceBadgeProps> = ({
  sources,
  lastVerified,
  lang,
  compact = false,
}) => {
  return (
    <div
      className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#525E6B] ${
        compact ? 'pt-2' : 'pt-3 mt-3 border-t border-[#EAE2D6]'
      }`}
    >
      <span className="inline-flex items-center gap-1 font-medium text-[#1E6B52]">
        <CalendarCheck2 className="w-3.5 h-3.5 shrink-0" />
        <span>
          {t(UI.trust.verified, lang)}: {formatDate(lastVerified, lang)}
        </span>
      </span>
      <span className="text-[#C9BCAE]">•</span>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[#525E6B]">{t(UI.trust.source, lang)}:</span>
        {sources.map((src, idx) => (
          <a
            key={idx}
            href={src.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[#214A70] hover:text-[#B54724] underline decoration-[#C9BCAE] underline-offset-2 transition-colors"
          >
            <span>{src.publisher}</span>
            <ExternalLink className="w-3 h-3 shrink-0" />
          </a>
        ))}
      </div>
    </div>
  );
};
