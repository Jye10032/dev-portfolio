import { maxMessage, maxName, maxQuote } from '../src/utils/annotations';

type Sql = (query: string, ...args: (string | number)[]) => Record<string, unknown>[];
type StoreOptions = {
    adminToken?: string;
    isPublished(url: URL, post: string): Promise<boolean>;
};

const pageSize = 30;
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });

export function annotationStore(sql: Sql, options: StoreOptions) {
    sql(`CREATE TABLE IF NOT EXISTS annotations (
        id INTEGER PRIMARY KEY AUTOINCREMENT, post TEXT NOT NULL, name TEXT NOT NULL, message TEXT NOT NULL,
        quote TEXT NOT NULL, start INTEGER NOT NULL, created INTEGER NOT NULL
    )`);
    sql('CREATE INDEX IF NOT EXISTS by_post ON annotations(post, id)');
    return async (request: Request) => {
        const url = new URL(request.url);
        const post = url.searchParams.get('post') ?? '';
        if (!/^\/(?:en\/)?blog\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(post) || post.length > 256) return json({ error: 'post' }, 400);

        if (request.method === 'GET') {
            const before = Number(url.searchParams.get('before') ?? Number.MAX_SAFE_INTEGER);
            if (!Number.isSafeInteger(before) || before <= 0) return json({ error: 'cursor' }, 400);
            const notes = sql(
                'SELECT id, name, message, quote, start, created FROM annotations WHERE post = ? AND id < ? ORDER BY id DESC LIMIT ?',
                post,
                before,
                pageSize + 1
            );
            const [{ count }] = sql('SELECT COUNT(*) AS count FROM annotations WHERE post = ?', post);
            return json({ notes: notes.slice(0, pageSize), count, hasMore: notes.length > pageSize });
        }

        if (request.headers.get('Origin') !== url.origin) return json({ error: 'origin' }, 403);
        if (request.method === 'DELETE') {
            if (!options.adminToken) return json({ error: 'unconfigured' }, 503);
            if (request.headers.get('Authorization') !== `Bearer ${options.adminToken}`) return json({ error: 'unauthorized' }, 403);
            const id = Number(url.searchParams.get('id'));
            if (!Number.isSafeInteger(id) || id < 1) return json({ error: 'id' }, 400);
            const deleted = sql('DELETE FROM annotations WHERE post = ? AND id = ? RETURNING id', post, id);
            return deleted.length ? json({ id }) : json({ error: 'missing' }, 404);
        }

        if (request.method !== 'POST') return json({ error: 'method' }, 405);
        if (request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') return json({ error: 'type' }, 415);
        if (Number(request.headers.get('Content-Length') ?? Infinity) > 8192) return json({ error: 'size' }, 413);
        const data = await request.json().catch(() => null);
        const { name = '', message, quote = '', start = 0 } = data ?? {};
        if (
            typeof name !== 'string' ||
            name.length > maxName ||
            /[\r\n]/.test(name) ||
            typeof message !== 'string' ||
            !message.trim() ||
            message.length > maxMessage ||
            typeof quote !== 'string' ||
            quote.length > maxQuote ||
            !Number.isSafeInteger(start) ||
            start < 0
        )
            return json({ error: 'invalid' }, 400);

        // Only accept writes to published posts, including their separate language editions.
        if (!(await options.isPublished(url, post))) return json({ error: 'missing' }, 404);

        const [note] = sql(
            'INSERT INTO annotations (post, name, message, quote, start, created) VALUES (?, ?, ?, ?, ?, ?) RETURNING id, name, message, quote, start, created',
            post,
            name.trim(),
            message.trim(),
            quote,
            start,
            Date.now()
        );
        return json(note, 201);
    };
}

type Storage = { sql: { exec: (...args: Parameters<Sql>) => { toArray(): ReturnType<Sql> } } };
type Bindings = { ANNOTATION_ADMIN_TOKEN?: string; ASSETS: { fetch(url: string): Promise<Response> } };

// One SQLite-backed Durable Object handles the blog. Each query is scoped to
// the canonical post URL. The Astro dev route uses the same SQL on local SQLite.
export class BlogAnnotations {
    private handle;
    constructor(ctx: { storage: Storage }, env: Bindings) {
        this.handle = annotationStore((...args) => ctx.storage.sql.exec(...args).toArray(), {
            adminToken: env.ANNOTATION_ADMIN_TOKEN,
            async isPublished(url, post) {
                const index = await env.ASSETS.fetch(new URL('/search.json', url).href);
                if (!index.ok) throw new Error('Post index unavailable');
                const entries: { href: string; lang?: string }[] = await index.json();
                return entries.some((entry) => entry.lang && entry.href === post);
            }
        });
    }
    fetch(request: Request) {
        return this.handle(request);
    }
}
