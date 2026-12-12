import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../../src/scripts/season-home';

const layer = () => document.querySelector<HTMLElement>('.landscape')!;
const select = (season: string) => document.querySelector<HTMLButtonElement>(`[data-pick="${season}"]`)!;
const load = () => document.dispatchEvent(new Event('astro:page-load'));
const leave = () => document.dispatchEvent(new Event('astro:before-swap'));

describe('seasonal homepage', () => {
    let pending: (() => void)[];
    beforeEach(() => {
        pending = [];
        vi.stubGlobal(
            'Image',
            class {
                decode() {
                    return new Promise<void>((resolve) => pending.push(resolve));
                }
            }
        );
        vi.stubGlobal('localStorage', { setItem: vi.fn() });
        document.body.innerHTML = `
            <div class="landscape" style="--winter:url('winter.webp');--spring:url('spring.webp')" data-season="summer"></div>
            <div class="season-home">
                <button data-pick="summer"></button><button data-pick="spring"></button><button data-pick="winter"></button>
                <button data-view></button><button data-motion></button><button data-chime></button>
                <button data-collapse></button><div id="profile-body"></div><span data-scene-status></span>
            </div>`;
        load();
    });
    afterEach(() => {
        leave();
        vi.unstubAllGlobals();
        document.body.innerHTML = '';
    });
    it('keeps the last selection if an earlier image finishes decoding late', async () => {
        select('spring').click();
        select('winter').click();
        pending[1]();
        pending[0]();
        await Promise.resolve();
        expect(layer().dataset.season).toBe('winter');
        expect(select('winter').getAttribute('aria-pressed')).toBe('true');
        expect(localStorage.setItem).toHaveBeenCalledExactlyOnceWith('misaka-season', 'winter');
    });
    it('ignores pending work across navigation and reads the persisted scene on return', async () => {
        select('spring').click();
        leave();
        layer().dataset.season = 'winter';
        load();
        pending[0]();
        await Promise.resolve();
        expect(select('winter').getAttribute('aria-pressed')).toBe('true');
        expect(layer().dataset.season).toBe('winter');
    });
    it('pauses the scene and collapses the profile even if storage is unavailable', () => {
        vi.mocked(localStorage.setItem).mockImplementation(() => {
            throw new Error('storage unavailable');
        });
        load();
        document.querySelector<HTMLButtonElement>('[data-motion]')!.click();
        expect(layer().hasAttribute('data-still')).toBe(true);
        document.querySelector<HTMLButtonElement>('[data-collapse]')!.click();
        expect(document.getElementById('profile-body')?.hidden).toBe(true);
    });
});
