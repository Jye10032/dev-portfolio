import { getCollection } from 'astro:content';
import { getPostHref, sortItemsByDateDesc, sortProjectsByOrder } from '../utils/data-utils';
import { getAlbumHref } from '../utils/album-utils';
import { miniDemos } from '../data/portfolio';
import type { SearchEntry } from '../utils/site-search';

export async function GET() {
    const [projects, posts, albums, pages] = await Promise.all([
        getCollection('projects', ({ data }) => !data.draft),
        getCollection('blog', ({ data }) => !data.draft),
        getCollection('albums', ({ data }) => !data.draft),
        getCollection('pages', ({ data }) => !data.draft)
    ]);

    const entries: SearchEntry[] = [
        ...projects.sort(sortProjectsByOrder).map(
            ({ data, id }): SearchEntry => ({
                kind: '项目',
                href: `/projects/${id}/`,
                title: data.title,
                enTitle: data.en?.title,
                tags: ['Projects'],
                summary: [data.description, data.en?.description].filter(Boolean).join(' ')
            })
        ),
        ...posts.sort(sortItemsByDateDesc).map(
            (post): SearchEntry => ({
                kind: post.data.type === 'article' ? '长文' : '札记',
                href: getPostHref(post),
                lang: post.data.lang,
                title: post.data.title,
                tags: post.data.tags,
                summary: post.data.excerpt
            })
        ),
        ...miniDemos.map(
            (demo): SearchEntry => ({
                kind: 'Demo',
                href: demo.href,
                title: demo.title,
                enTitle: demo.en.title,
                summary: [demo.description, demo.en.description].join(' '),
                tags: ['小 Demo', 'Demos']
            })
        ),
        ...albums.map(
            (album): SearchEntry => ({
                kind: '专辑',
                href: getAlbumHref(album),
                title: album.data.title,
                tags: album.data.tags,
                summary: album.data.excerpt ?? album.data.question
            })
        ),
        ...pages.map(
            ({ data, id }): SearchEntry => ({
                kind: '页面',
                href: `/${id}/`,
                title: data.title,
                summary: data.seo?.description
            })
        )
    ];
    return Response.json(entries);
}
