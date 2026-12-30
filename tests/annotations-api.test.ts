// @vitest-environment node
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker, { BlogAnnotations } from '../worker';

const origin = 'https://misaka.design';
const path = '/blog/example/';
const translation = '/en/blog/example/';
const secret = 'test-token';
let db: DatabaseSync;

function setup(adminToken?: string) {
    const sql = {
        exec(query: string, ...args: (string | number)[]) {
            return { toArray: () => db.prepare(query).all(...args) };
        }
    };
    const object = new BlogAnnotations(
        { storage: { sql } },
        {
            ANNOTATION_ADMIN_TOKEN: adminToken,
            ASSETS: {
                fetch: async () =>
                    Response.json([
                        { href: path, lang: 'zh-CN' },
                        { href: translation, lang: 'en' }
                    ])
            }
        }
    );
    const limit = vi.fn(async (_: { key: string }) => ({ success: true }));
    const env = { ANNOTATIONS: { getByName: () => object }, ANNOTATION_WRITES: { limit } };
    const request = (post: string, options: RequestInit = {}, query = '') =>
        worker.fetch(new Request(origin + '/api/annotations/?post=' + encodeURIComponent(post) + query, options), env);
    const publish = (data: unknown, post = path, headers: Record<string, string> = {}) => {
        const body = JSON.stringify(data);
        return request(post, {
            method: 'POST',
            headers: {
                'CF-Connecting-IP': '192.0.2.1',
                Origin: origin,
                'Content-Type': 'application/json',
                'Content-Length': String(Buffer.byteLength(body)),
                ...headers
            },
            body
        });
    };
    const remove = (id: number, token = secret, post = path) =>
        request(
            post,
            {
                method: 'DELETE',
                headers: { Origin: origin, Authorization: 'Bearer ' + token }
            },
            '&id=' + id
        );
    return { request, publish, remove, limit };
}

describe('public blog annotations', () => {
    beforeEach(() => {
        db = new DatabaseSync(':memory:');
    });
    afterEach(() => db.close());

    it('immediately shares plain text and its anchor, scoped to the public URL, after a storage restart', async () => {
        const { publish } = setup();
        const data = { name: '小林', message: '<b>hello</b>', start: 16, quote: '一段话' };
        const created = await publish({ ...data, name: ' 小林 ', id: 42, created: -1 });
        expect(created.status).toBe(201);
        const note = await created.json();
        expect(note).toEqual({ ...data, id: 1, created: expect.any(Number) });
        const { request } = setup();
        const response = await request(path);
        expect(response.headers.get('cache-control')).toBe('no-store');
        expect(await response.json()).toEqual({ count: 1, notes: [note], hasMore: false });
        expect(await (await request(translation)).json()).toMatchObject({ count: 0, notes: [] });
    });

    it('paginates newest first without duplicates while other readers post', async () => {
        const { request, publish } = setup();
        for (let i = 1; i <= 31; i++) await publish({ message: String(i) });
        const page = await (await request(path)).json();
        expect(page.hasMore).toBe(true);
        expect(page.notes[0]).toMatchObject({ name: '', message: '31', quote: '' });
        await publish({ message: 'newer' });
        const older = await request(path, {}, '&before=' + page.notes.at(-1).id);
        expect(await older.json()).toMatchObject({ count: 32, hasMore: false, notes: [{ message: '1' }] });
    });

    it('requires the configured secret and correct article to delete', async () => {
        const { publish, remove, request } = setup(secret);
        const { id } = await (await publish({ message: '留言' })).json();
        expect((await setup().remove(id)).status).toBe(503);
        expect((await remove(id, 'incorrect')).status).toBe(403);
        expect((await remove(id, secret, translation)).status).toBe(404);
        expect(await (await request(path)).text()).not.toContain(secret);
        expect((await remove(id)).status).toBe(200);
        expect(await (await request(path)).json()).toMatchObject({ count: 0 });
    });

    it('rejects invalid, unpublished, oversized and cross-origin submissions before storage', async () => {
        const { request, publish } = setup();
        for (const data of [
            null,
            {},
            { message: '   ' },
            { message: 'x'.repeat(501) },
            { message: 'x', name: ['a'] },
            { message: 'x', start: -2 },
            { message: 'x', quote: 'x'.repeat(241) }
        ]) {
            expect((await publish(data)).status).toBe(400);
        }
        const valid = { message: 'hi' };
        expect((await publish(valid, '/blog/draft/')).status).toBe(404);
        expect((await publish(valid, '/projects/demo/')).status).toBe(400);
        expect((await publish(valid, path, { Origin: 'https://elsewhere.example' })).status).toBe(403);
        expect((await publish(valid, path, { 'Content-Type': 'text/plain' })).status).toBe(415);
        expect((await publish(valid, path, { 'Content-Length': '10000' })).status).toBe(413);
        expect(await (await request(path)).json()).toMatchObject({ count: 0 });
    });

    it('limits writes at the Worker boundary and fails closed when storage is unavailable', async () => {
        const { limit, publish, request } = setup();
        limit.mockResolvedValueOnce({ success: false });
        expect((await publish({ message: 'hi' })).status).toBe(429);
        expect(limit).toHaveBeenCalledWith({ key: '192.0.2.1' });
        expect(await (await request(path)).json()).toMatchObject({ count: 0 });
        expect((await worker.fetch(new Request(origin + '/api/annotations/'), {})).status).toBe(503);
    });
});
