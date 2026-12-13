import type { CollectionEntry } from 'astro:content';
import { englishPostPreviews, HOME_RECOMMENDATION_IDS } from '../data/home-story';
import type { Language } from '../types';
import { findPostTranslation, getAllTags, getHomepageRecommendations, getLatestPosts, getPostHref, getPostsByLanguage } from './data-utils';

export function getHomeJournal(posts: CollectionEntry<'blog'>[], lang: Language) {
    const published = posts.filter(({ data }) => !data.draft);
    const originals = getPostsByLanguage(published, 'zh-CN');
    const english = getPostsByLanguage(published, 'en');

    // Keep curated IDs and tag routes tied to the originals. A translation
    // replaces its source only after selection, so a post can't appear twice.
    const candidates = lang === 'en' ? [...originals, ...english.filter((post) => !findPostTranslation(post, originals))] : originals;
    const picks = getHomepageRecommendations(candidates, 3, HOME_RECOMMENDATION_IDS);
    const latest = getLatestPosts(
        candidates.filter((post) => !picks.includes(post)),
        4
    );

    function preview(original: CollectionEntry<'blog'>) {
        const post = original.data.lang === lang ? original : (findPostTranslation(original, english) ?? original);
        const translated = post.data.lang !== lang ? englishPostPreviews[post.id] : undefined;
        const { title, excerpt } = translated ?? post.data;
        return {
            title,
            excerpt,
            date: post.data.publishDate.toISOString(),
            href: getPostHref(post),
            lang: translated ? lang : post.data.lang,
            hreflang: post.data.lang
        };
    }

    return {
        latest: latest.map(preview),
        recommendations: picks.map(preview),
        tags: getAllTags(originals).slice(0, 6)
    };
}
