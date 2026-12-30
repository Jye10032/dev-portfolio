import { websiteId } from '../src/data/umami-site';
import { getVisitorStats } from '../src/utils/umami';

export { BlogAnnotations } from './annotations';

type Env = {
    UMAMI_SHARE_ID?: string;
    ANNOTATIONS?: { getByName(name: string): { fetch(request: Request): Promise<Response> } };
    ANNOTATION_WRITES?: { limit(options: { key: string }): Promise<{ success: boolean }> };
};

export async function visitorResponse(shareId?: string) {
    if (!shareId) {
        return Response.json({ error: 'Visitor statistics are not configured' }, { status: 503 });
    }
    try {
        const stats = await getVisitorStats({ websiteId, shareId });
        return Response.json(stats, {
            headers: { 'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=600' }
        });
    } catch {
        return Response.json({ error: 'Visitor statistics are temporarily unavailable' }, { status: 502 });
    }
}

// Workers Static Assets serves matching files before the script runs.
export default {
    async fetch(request: Request, env: Env): Promise<Response> {
        const path = new URL(request.url).pathname;
        if (path === '/api/annotations/' || path === '/api/annotations') {
            try {
                if (request.method === 'POST') {
                    const result = await env.ANNOTATION_WRITES?.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'local' });
                    if (!result?.success) return Response.json({ error: 'limit' }, { status: result ? 429 : 503 });
                }
                if (env.ANNOTATIONS) return await env.ANNOTATIONS.getByName('blog').fetch(request);
            } catch {
                // Keep storage and binding details out of the public response.
            }
            return Response.json({ error: 'unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
        }
        if (path !== '/api/visitors/' && path !== '/api/visitors') {
            return new Response('<!doctype html><meta charset="utf-8"><title>404 · misaka</title><h1>404</h1><a href="/">返回首页</a> · <a href="/en/">Home</a>', {
                status: 404,
                headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' }
            });
        }
        if (request.method !== 'GET' && request.method !== 'HEAD') {
            return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
        }
        const response = await visitorResponse(env.UMAMI_SHARE_ID);
        return request.method === 'HEAD' ? new Response(null, response) : response;
    }
};
