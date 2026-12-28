// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import worker from '../worker';
import { getVisitorStats } from '../src/utils/umami';
import { websiteId } from '../src/data/umami-site';

vi.mock('../src/utils/umami', () => ({ getVisitorStats: vi.fn() }));
const get = (path: string, method = 'GET', env = { UMAMI_SHARE_ID: 'local-test' }) =>
    worker.fetch(new Request('https://misaka.design' + path, { method }), env);

describe('visitor API on Workers', () => {
    it('keeps the existing overview, cache policy and path without exposing the share', async () => {
        const result = { today: { visitors: 1 }, total: { pageviews: 25 }, updatedAt: 'example' };
        vi.mocked(getVisitorStats).mockResolvedValue(result as Awaited<ReturnType<typeof getVisitorStats>>);
        const res = await get('/api/visitors/?shareId=ignore');
        expect(getVisitorStats).toHaveBeenCalledWith({ websiteId, shareId: 'local-test' });
        expect(res.headers.get('cache-control')).toContain('s-maxage=300');
        expect(await res.json()).toEqual(result);
        expect(await (await get('/api/visitors', 'HEAD')).text()).toBe('');
    });

    it('rejects unknown paths and methods and handles missing configuration', async () => {
        expect((await get('/api/visitors/private')).status).toBe(404);
        expect((await get('/api/visitors/', 'POST')).status).toBe(405);
        expect((await get('/api/visitors/', 'GET', { UMAMI_SHARE_ID: '' })).status).toBe(503);
    });

    it('does not return upstream error details to the browser', async () => {
        vi.mocked(getVisitorStats).mockRejectedValueOnce(new Error('local-test'));
        const res = await get('/api/visitors/');
        expect(res.status).toBe(502);
        expect(await res.text()).not.toContain('local-test');
    });
});
