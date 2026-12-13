import type { CollectionEntry } from 'astro:content';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getFeaturedProjects, sortProjectsByOrder } from '../src/utils/data-utils';
import { miniDemos } from '../src/data/portfolio';
import { searchEntries } from '../src/utils/site-search';
import '../src/scripts/project-shelf';

function project(id: string, date: string, order?: number, isFeatured = false, draft = false) {
    return {
        id,
        data: { title: id, publishDate: new Date(date), order, isFeatured, draft }
    } as CollectionEntry<'projects'>;
}

describe('portfolio', () => {
    it('keeps featured work in the three overview slots while preserving the independent archive order', () => {
        const projects = [
            project('older', '2025-01-01'),
            project('pinned-2', '2025-02-01', 2, true),
            project('newest', '2026-02-01'),
            project('draft', '2026-03-01', 1, true, true),
            project('pinned-1', '2025-01-01', 1, true),
            project('ordered', '2026-03-01', 1)
        ];
        expect(getFeaturedProjects(projects).map((p) => p.id)).toEqual(['pinned-1', 'pinned-2', 'ordered']);
        expect(projects[0].id).toBe('older');
        expect(
            projects
                .filter((p) => !p.data.draft)
                .sort(sortProjectsByOrder)
                .map((p) => p.id)
        ).toEqual(['ordered', 'pinned-1', 'pinned-2', 'newest', 'older']);
        expect(getFeaturedProjects(projects.slice(0, 4)).map((p) => p.id)).toEqual(['pinned-2', 'newest', 'older']);
    });

    it('finds a demo by either title and points straight to the same destination', () => {
        const entries = miniDemos.map((demo) => ({ kind: 'Demo' as const, href: demo.href, title: demo.title, enTitle: demo.en.title }));
        for (const entry of entries) {
            expect(searchEntries(entries, entry.title)[0]).toEqual(entry);
            expect(searchEntries(entries, entry.enTitle)[0]).toEqual(entry);
        }
    });
});

describe('live project previews', () => {
    afterEach(() => {
        document.body.replaceChildren();
    });

    it('waits for a click, keeps just one preview visible, and reuses existing contents on return', () => {
        document.body.innerHTML = `<project-shelf>${['a', 'b']
            .map(
                (id) => `
            <button data-open aria-expanded="false" aria-controls="${id}">Try</button>
            <div id="${id}" hidden>
                <template data-preview><button data-close>Close</button><input /><template><i></i></template></template>
            </div>`
            )
            .join('')}</project-shelf>`;
        const [a, b] = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-open]'));
        const first = document.getElementById('a')!;
        const second = document.getElementById('b')!;
        first.scrollIntoView = second.scrollIntoView = vi.fn();
        expect(document.querySelector('input')).toBeNull();
        a.click();
        const input = first.querySelector('input')!;
        expect(a.getAttribute('aria-expanded')).toBe('true');
        expect(first.hidden).toBe(false);
        b.click();
        expect(first.hidden).toBe(true);
        expect(second.hidden).toBe(false);
        a.click();
        expect(second.hidden).toBe(true);
        expect(first.querySelector('input')).toBe(input);
        expect(first.querySelector('i')).toBeNull();
        first.querySelector('button')!.click();
        expect(first.hidden).toBe(true);
        expect(document.activeElement).toBe(a);
        b.click();
        b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(second.hidden).toBe(true);
        expect(document.activeElement).toBe(b);
    });
});
