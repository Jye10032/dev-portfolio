import type { CollectionEntry } from 'astro:content';
import { findPostTranslation, getPostHref, getPostSlug } from '../utils/data-utils';

// Use public slugs so renaming a source file doesn't change the reading list.
export const blogSelection = [
    {
        id: 'interviews',
        title: '面试与 AI',
        slugs: [
            'frontend-interview-follow-ups',
            'fementor-1-dynamic-follow-up',
            'fementor-2-context-and-memory',
            'fementor-3-retrieval-and-knowledge-graph',
            'fementor-4-knowledge-structure-governance'
        ]
    },
    {
        id: 'engineering',
        title: '工程复盘',
        slugs: [
            'lianjia-crawler-performance-experiment-review',
            'videogaga-1-unified-workflow-state',
            'videogaga-2-cross-page-state-and-cache',
            'videogaga-3-theme-hydration-consistency'
        ]
    },
    {
        id: 'practice',
        title: '编程练习',
        slugs: ['javascript-callbacks-and-this', 'problem-solving-3-promise-concurrency', 'tree-traversal-order', 'problem-solving-6-lru-lfu']
    },
    { id: 'reading', title: '阅读随笔', slugs: ['deep-thinking-reading-notes'] }
];

export const selectionCount = blogSelection.reduce((count, section) => count + section.slugs.length, 0);

export function getBlogSelection(posts: CollectionEntry<'blog'>[]) {
    const published = posts.filter(({ data }) => !data.draft);
    const originals = new Map(published.filter(({ data }) => data.lang === 'zh-CN').map((post) => [getPostSlug(post), post]));
    return blogSelection.map(({ id, title, slugs }) => ({
        id,
        title,
        entries: slugs.map((slug) => {
            const post = originals.get(slug);
            if (!post) throw new Error(`Missing or repeated blog selection: ${slug}`);
            originals.delete(slug);
            const translation = findPostTranslation(post, published);
            return {
                href: getPostHref(post),
                title: post.data.title,
                excerpt: post.data.excerpt,
                translation: translation && { href: getPostHref(translation), title: translation.data.title }
            };
        })
    }));
}
