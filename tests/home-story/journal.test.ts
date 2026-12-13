import type { CollectionEntry } from 'astro:content';
import { describe, expect, it } from 'vitest';
import { getHomeJournal } from '../../src/utils/home-journal';
import { HOME_RECOMMENDATION_IDS } from '../../src/data/home-story';

function post(id: string, data: Partial<CollectionEntry<'blog'>['data']> = {}) {
    return {
        id,
        data: { title: id, publishDate: new Date('2026-03-01'), type: 'article', lang: 'zh-CN', draft: false, tags: ['面试'], ...data }
    } as CollectionEntry<'blog'>;
}

describe('homepage languages', () => {
    const [first, second, third] = HOME_RECOMMENDATION_IDS;
    const original = post(first, { translationKey: 'memory' });
    const translation = post('memory-en', { lang: 'en', publicSlug: 'memory', translationKey: 'memory', tags: ['Memory'] });
    const posts = [post(third), original, post(second), translation, post('new-post')];

    it('preserves the curated order and original tag routes without listing both editions', () => {
        const zh = getHomeJournal(posts, 'zh-CN');
        const en = getHomeJournal(posts, 'en');
        expect(zh.recommendations.map((entry) => entry.href)).toEqual(HOME_RECOMMENDATION_IDS.map((id) => `/blog/${id}/`));
        expect(en.recommendations.map((entry) => entry.href)).toEqual(['/en/blog/memory/', `/blog/${second}/`, `/blog/${third}/`]);
        expect(en.recommendations[0]).toMatchObject({ title: 'memory-en', lang: 'en', hreflang: 'en' });
        expect(en.recommendations[1]).toMatchObject({ lang: 'zh-CN', hreflang: 'zh-CN' });
        expect(en.latest).toEqual(zh.latest);
        expect(en.latest).toHaveLength(1);
        expect(en.tags).toEqual([{ id: '面试', name: '面试', count: 4 }]);
    });

    it('never links to a draft translation and marks untranslated text with its own language', () => {
        const draft = post('draft-en', { lang: 'en', draft: true, translationKey: 'memory' });
        const en = getHomeJournal([original, draft], 'en');
        expect(en.recommendations).toMatchObject([{ href: `/blog/${first}/`, lang: 'zh-CN', hreflang: 'zh-CN' }]);
    });

    it('labels an English preview with the actual destination language until a translation is published', () => {
        const source = post('tree-traversal-order', { translationKey: 'tree' });
        const preview = getHomeJournal([source], 'en').recommendations[0];
        expect(preview).toMatchObject({ lang: 'en', hreflang: 'zh-CN', href: '/blog/tree-traversal-order/' });
        const edition = post('tree-en', { translationKey: 'tree', lang: 'en' });
        expect(getHomeJournal([source, edition], 'en').recommendations[0]).toMatchObject({ title: 'tree-en', hreflang: 'en' });
    });

    it('includes English-only writing on the English homepage', () => {
        const entries = [post('english-only', { lang: 'en' })];
        expect(getHomeJournal(entries, 'zh-CN').recommendations).toEqual([]);
        expect(getHomeJournal(entries, 'en').recommendations).toMatchObject([{ href: '/en/blog/english-only/' }]);
    });
});
