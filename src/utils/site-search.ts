import type { Language } from '../types';
import { portfolioLabels } from '../data/portfolio';

export type SearchEntry = {
    lang?: Language;
    title: string;
    enTitle?: string;
    href: string;
    kind: '项目' | 'Demo' | '长文' | '札记' | '专辑' | '页面';
    summary?: string;
    tags?: string[];
};

const portfolioKinds: SearchEntry['kind'][] = ['项目', 'Demo'];
const kindLabels = {
    项目: portfolioLabels.projects,
    Demo: portfolioLabels.demos,
    长文: 'Post',
    札记: 'Note',
    专辑: 'Album',
    页面: 'Page'
};

export function searchKindLabel(kind: SearchEntry['kind'], lang: Language) {
    return lang === 'en' || portfolioKinds.includes(kind) ? kindLabels[kind] : kind;
}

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

    // A category by itself opens its collection. “Lab” should not match “labels”.
    if (terms.length === 1) {
        const category = portfolioKinds.find((kind) => normalize(kindLabels[kind]) === terms[0]);
        if (category) return index.filter((entry) => entry.kind === category);
    }

    const matches: { entry: SearchEntry; score: number }[] = [];
    for (const entry of index) {
        const titles = [entry.title, entry.enTitle].filter((text): text is string => Boolean(text)).map(normalize);
        const metadata = normalize([entry.kind, searchKindLabel(entry.kind, 'zh-CN'), ...(entry.tags ?? [])].join(' '));
        const summary = normalize(entry.summary ?? '');
        let score = 0;
        for (const term of terms) {
            if (titles.includes(term)) score += 10;
            else if (titles.some((title) => title.startsWith(term))) score += 6;
            else if (titles.some((title) => title.includes(term))) score += 4;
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
