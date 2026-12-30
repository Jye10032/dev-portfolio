import { mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getPostHref } from '../src/utils/data-utils';
import { annotationStore } from './annotations';

export const prerender = false;
mkdirSync('.wrangler', { recursive: true });
const db = new DatabaseSync('.wrangler/astro-annotations.sqlite');
const handle = annotationStore((query, ...args) => db.prepare(query).all(...args), {
    adminToken: process.env.ANNOTATION_ADMIN_TOKEN,
    async isPublished(_, path) {
        const posts = await getCollection('blog', ({ data }) => !data.draft);
        return posts.some((post) => getPostHref(post) === path);
    }
});

export const ALL: APIRoute = ({ request }) => handle(request);
