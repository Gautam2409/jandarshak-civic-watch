import { IndiaSearchEntry, Locality } from '../types/civic';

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
    .replace(/bengaluru/g, 'bangalore')
    .replace(/gurugram/g, 'gurgaon')
    .replace(/prayagraj/g, 'allahabad')
    .replace(/belagavi/g, 'belgaum')
    .replace(/mysuru/g, 'mysore')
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
    .replace(/d/g, 'r')
    .replace(/y/g, 'i')
    .replace(/[^a-z0-9]/g, '');
}

export function searchIndiaEntries(
  entries: IndiaSearchEntry[],
  query: string,
  stateFilter?: string
): IndiaSearchEntry[] {
  const pool = stateFilter ? entries.filter((e) => e.stateId === stateFilter) : entries;
  const norm = normalizeQuery(query);
  if (!norm) {
    // When empty, show featured localities + Lok Sabha constituencies first
    return [...pool].sort((a, b) => {
      const rank = (k: IndiaSearchEntry['kind']) => (k === 'locality' ? 0 : k === 'pc' ? 1 : 2);
      return rank(a.kind) - rank(b.kind) || a.name.en.localeCompare(b.name.en);
    });
  }

  const foldedQuery = phoneticFold(norm);
  const tokens = norm.split(' ').filter(Boolean);

  const scored = pool
    .map((entry) => {
      const haystacks = [
        entry.name.en,
        entry.name.hi,
        entry.subtitle.en,
        entry.subtitle.hi,
        entry.stateName.en,
        entry.stateName.hi,
        ...entry.aliases,
      ];

      let score = 0;
      for (const h of haystacks) {
        const hNorm = normalizeQuery(h);
        if (!hNorm) continue;

        if (hNorm === norm) {
          score = Math.max(score, 100);
        } else if (hNorm.startsWith(norm)) {
          score = Math.max(score, 88);
        } else if (hNorm.split(' ').some((w) => w === norm)) {
          score = Math.max(score, 82);
        } else if (hNorm.includes(norm)) {
          score = Math.max(score, 72);
        } else if (tokens.length > 1 && tokens.every((tok) => hNorm.includes(tok))) {
          score = Math.max(score, 68);
        } else if (foldedQuery.length >= 3) {
          const hFolded = phoneticFold(hNorm);
          if (hFolded === foldedQuery) {
            score = Math.max(score, 84);
          } else if (hFolded.startsWith(foldedQuery)) {
            score = Math.max(score, 64);
          } else if (hFolded.includes(foldedQuery)) {
            score = Math.max(score, 52);
          }
        }
      }

      // Slight tie-breaker boost for exact PC or featured locality over generic subtitle hit
      if (score > 0 && entry.kind !== 'district' && normalizeQuery(entry.name.en).startsWith(norm)) {
        score += 4;
      }
      return { entry, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.name.en.localeCompare(b.entry.name.en));

  return scored.map((s) => s.entry);
}

export function searchLocalities(localities: Locality[], query: string): Locality[] {
  const norm = normalizeQuery(query);
  if (!norm) return localities;
  return localities.filter((l) =>
    [l.name.en, l.name.hi, ...l.aliases].some((h) => normalizeQuery(h).includes(norm))
  );
}
