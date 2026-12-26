import { Lang } from '../types/civic';

/**
 * Formats crore values cleanly in Indian system with plain language for both EN and HI.
 */
export function formatCrore(amountCr: number, lang: Lang): string {
  if (amountCr >= 1000) {
    const formatted = amountCr.toLocaleString('en-IN', { maximumFractionDigits: 1 });
    return lang === 'hi' ? `₹${formatted} करोड़` : `₹${formatted} Cr`;
  }
  const formatted = amountCr.toLocaleString('en-IN', { maximumFractionDigits: 1 });
  return lang === 'hi' ? `₹${formatted} करोड़` : `₹${formatted} Cr`;
}

export function formatDate(isoDate: string, lang: Lang): string {
  const date = new Date(isoDate + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function computeCostOverrunPct(sanctioned: number, revised?: number): number | null {
  if (!revised || revised <= sanctioned) return null;
  return Math.round(((revised - sanctioned) / sanctioned) * 100);
}
