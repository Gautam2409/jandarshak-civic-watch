import { Locality } from '../types/civic';

/**
 * Normalizes English, Hindi Devanagari, and common Hinglish spelling variations
 * so typing "revadi", "rewari", "रेवाड़ी", "jaypur", "dharuheda", "jhotwada" all match effortlessly.
 */
export function normalizeQuery(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ');
}

function phoneticFold(input: string): string {
  return input
    .toLowerCase()
    .replace(/ph/g, 'f')
    .replace(/bh/g, 'b')
    .replace(/dh/g, 'd')
    .replace(/th/g, 't')
    .replace(/kh/g, 'k')
    .replace(/gh/g, 'g')
    .replace(/sh/g, 's')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/aa/g, 'a')
    .replace(/v/g, 'w')
    .replace(/d/g, 'r') // handles revadi/rewari, dharuheda/dharuhera, jhotwada/jhotwara
    .replace(/y/g, 'i')
    .replace(/[^a-z0-9]/g, '');
}

export function searchLocalities(localities: Locality[], query: string): Locality[] {
  const norm = normalizeQuery(query);
  if (!norm) return localities;

  const foldedQuery = phoneticFold(norm);
  const tokens = norm.split(' ').filter(Boolean);

  const scored = localities
    .map((loc) => {
      const haystacks = [
        loc.name.en,
        loc.name.hi,
        loc.assemblyName.en,
        loc.assemblyName.hi,
        loc.lokSabhaName.en,
        loc.lokSabhaName.hi,
        loc.pinHint ?? '',
        ...loc.aliases,
      ];

      let score = 0;
      for (const h of haystacks) {
        const hNorm = normalizeQuery(h);
        if (!hNorm) continue;

        if (hNorm === norm) {
          score = Math.max(score, 100);
        } else if (hNorm.startsWith(norm)) {
          score = Math.max(score, 85);
        } else if (hNorm.includes(norm)) {
          score = Math.max(score, 70);
        } else if (tokens.every((tok) => hNorm.includes(tok))) {
          score = Math.max(score, 65);
        } else if (foldedQuery.length >= 3) {
          const hFolded = phoneticFold(hNorm);
          if (hFolded === foldedQuery) {
            score = Math.max(score, 80);
          } else if (hFolded.startsWith(foldedQuery)) {
            score = Math.max(score, 62);
          } else if (hFolded.includes(foldedQuery)) {
            score = Math.max(score, 50);
          }
        }
      }
      return { loc, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.loc.name.en.localeCompare(b.loc.name.en));

  return scored.map((s) => s.loc);
}
