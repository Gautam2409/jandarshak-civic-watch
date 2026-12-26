import React from 'react';
import { ExternalLink } from 'lucide-react';
import { Lang, SourceRef } from '../types/civic';

interface SourceBadgeProps {
  sources: SourceRef[];
  lastVerified: string;
  lang: Lang;
  compact?: boolean;
}

export const SourceBadge: React.FC<SourceBadgeProps> = ({
  sources,
  lang,
  compact = false,
}) => {
  return (
    <div
      className={`flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-[#475569] ${
        compact ? 'pt-2' : 'pt-3 mt-3 border-t border-[#E2E8F0]'
      }`}
    >
      <span className="font-semibold text-[#64748B]">
        {lang === 'hi' ? 'आधिकारिक पोर्टल:' : 'Official portal:'}
      </span>
      {sources.map((src, idx) => (
        <a
          key={idx}
          href={src.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-[#1E40AF] hover:text-[#C2410C] underline decoration-[#CBD5E1] underline-offset-2 transition-colors"
        >
          <span>{src.publisher}</span>
          <ExternalLink className="w-3 h-3 shrink-0" />
        </a>
      ))}
    </div>
  );
};
