import type { Language } from '../types';

export type SearchEntry = {
    lang?: Language;
    title: string;
    href: string;
    kind: '项目' | '长文' | '札记' | '专辑' | '页面';
    summary?: string;
    tags?: string[];
};

function normalize(text: string) {
    return text.normalize('NFKC').toLowerCase().trim();
}

/** Require every term. Ties keep the index order (projects first, then newest articles). */
export function searchEntries(index: SearchEntry[], query: string): SearchEntry[] {
    const terms = normalize(query)
        .split(/\s+/)
        .map((word) => word.replace(/^#/, ''))
        .filter(Boolean);
    if (!terms.length) return index.slice(0, 6);

    const matches: { entry: SearchEntry; score: number }[] = [];
    for (const entry of index) {
        const title = normalize(entry.title);
        const metadata = normalize([entry.kind, ...(entry.tags ?? [])].join(' '));
        const summary = normalize(entry.summary ?? '');
        let score = 0;
        for (const term of terms) {
            if (title === term) score += 10;
            else if (title.startsWith(term)) score += 6;
            else if (title.includes(term)) score += 4;
            else if (metadata.includes(term)) score += 2;
            else if (summary.includes(term)) score++;
            else {
                score = 0;
                break;
            }
        }
        if (score) matches.push({ entry, score });
    }
    return matches.sort((a, b) => b.score - a.score).map(({ entry }) => entry);
}
