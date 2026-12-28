// Read-only deployment smoke test. No browser analytics scripts are executed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const canonical = 'https://misaka.design';
const origin = process.argv[2] || canonical;
const remote = origin.startsWith('https://');
assert.ok(origin === canonical || /^https:\/\/misaka-blog\.[a-z\d-]+\.workers\.dev$/.test(origin) ||
    /^http:\/\/127\.0\.0\.1:\d+$/.test(origin));

const text = file => readFile(file, 'utf8');
const locs = xml => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]).sort();
async function get(path, status = 200) {
    const res = await fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
    assert.equal(res.status, status, path + ' status ' + res.status);
    if (remote) assert.ok(res.headers.has('cf-ray'), path);
    return res;
}

const urls = locs(await text('dist/sitemap-0.xml'));
assert.ok(urls.length > 0);
assert.deepEqual(locs(await (await get('/sitemap-0.xml')).text()), urls);
const tracker = (await text('dist/index.html')).match(/data-website-id="[^"]+"/)[0];
const queue = [...urls];
const assets = new Set(['/sitemap-index.xml', '/theme-toggle.js', '/favicon.svg']);
const tracked = [];
async function checkPages() {
    while (queue.length) {
        const url = queue.shift();
        const { origin: host, pathname } = new URL(url);
        assert.equal(host, canonical);
        const res = await get(pathname);
        assert.equal((res.headers.get('x-robots-tag') || '').includes('noindex'), remote && origin !== canonical, pathname);
        const html = await res.text();
        assert.ok(html.includes('rel="canonical" href="' + url + '"'), pathname);
        if (pathname !== '/christmas/') {
            assert.ok(html.includes(tracker) && html.includes('data-domains="misaka.design"'), pathname);
            tracked.push(pathname);
        }
        for (const m of html.matchAll(/(?:src|href)="(\/_astro\/[^"]+)"/g)) assets.add(m[1]);
    }
}
await Promise.all(Array.from({ length: 6 }, checkPages));
const staticPaths = [...assets];
for (let i = 0; i < staticPaths.length; i += 6) {
    await Promise.all(staticPaths.slice(i,i+6).map(async path => {
        const res = await get(path);
        assert.ok((await res.arrayBuffer()).byteLength, path);
    }));
}
const compare = data => data.map(x => JSON.stringify(x)).sort();
const entries = xml => [...xml.matchAll(/<item>(.*?)<\/item>/gs)].map(m=>m[1]).sort();
assert.deepEqual(entries(await (await get('/rss.xml')).text()), entries(await text('dist/rss.xml')));
assert.deepEqual(compare(await (await get('/search.json')).json()), compare(JSON.parse(await text('dist/search.json'))));
const stats = await (await get('/api/visitors/')).json();
for (const field of ['today','total']) {
    for (const key of ['pageviews','visitors','visits']) assert.ok(Number.isSafeInteger(stats[field][key]));
}
await get('/missing-page-for-deploy-check/',404);
console.log(JSON.stringify({ origin, pages: urls.length, trackers: tracked.length, staticFiles: assets.size,
    rss: true, search: true, updatedAt: stats.updatedAt,
    total: { visitors: stats.total.visitors, pageviews: stats.total.pageviews, visits: stats.total.visits },
    today: { visitors: stats.today.visitors, pageviews: stats.today.pageviews } }));
