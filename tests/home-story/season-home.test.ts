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
        vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
        document.body.innerHTML = `
            <div class="landscape" style="--winter:url('winter.webp');--spring:url('spring.webp')" data-season="summer"></div>
            <div class="season-home">
                <button data-pick="spring"></button><button data-pick="summer"></button><button data-pick="autumn"></button><button data-pick="winter"></button>
                <button data-view title="Show scenery only" data-back="Back to home"></button>
                <button data-motion title="Pause animations" data-play="Play animations"></button><button data-chime></button>
                <button data-collapse title="Collapse profile" data-expand="Expand profile"></button>
                <div id="profile-body"></div><span class="sr-only" data-scene-status data-error="加载失败，请重试" data-keys="← → 切换四季"></span>
            </div>`;
        load();
    });
    afterEach(() => {
        leave();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
        document.body.innerHTML = '';
    });
    it('steps through requested scenes in scenery mode and restores keyboard focus on Escape', async () => {
        const view = document.querySelector<HTMLButtonElement>('[data-view]')!;
        const key = (key: string) => document.dispatchEvent(new KeyboardEvent('keydown', { key }));
        key('ArrowRight');
        expect(pending).toHaveLength(0);
        view.click();
        key('ArrowRight');
        key('ArrowRight');
        expect(pending).toHaveLength(2);
        expect(select('winter').hasAttribute('aria-busy')).toBe(true);
        pending[1]();
        pending[0]();
        await Promise.resolve();
        expect(layer().dataset.season).toBe('winter');
        key('Escape');
        expect(document.activeElement).toBe(view);
        expect(document.querySelector('[data-viewing]')).toBeNull();
        key('ArrowLeft');
        expect(pending).toHaveLength(2);
    });
    it('retains the previous scene and exposes an error if a wallpaper cannot be decoded', async () => {
        vi.stubGlobal(
            'Image',
            class {
                decode() {
                    return Promise.reject(new Error('offline'));
                }
            }
        );
        select('winter').click();
        await Promise.resolve();
        expect(layer().dataset.season).toBe('summer');
        expect(document.querySelector('[data-scene-status]:not(.sr-only)')?.textContent).toBe('加载失败，请重试');
        expect(document.querySelector('[aria-busy]')).toBeNull();
        expect(localStorage.setItem).not.toHaveBeenCalled();
    });
    it('cancels an unfinished switch when the visitor returns to the visible scene', async () => {
        select('winter').click();
        select('summer').click();
        expect(select('winter').hasAttribute('aria-busy')).toBe(false);
        pending[0]();
        await Promise.resolve();
        expect(layer().dataset.season).toBe('summer');
        expect(localStorage.setItem).not.toHaveBeenCalled();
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
    it('uses the incoming page language for both states of the controls', () => {
        const motion = document.querySelector<HTMLButtonElement>('[data-motion]')!;
        const collapse = document.querySelector<HTMLButtonElement>('[data-collapse]')!;
        motion.click();
        expect(motion.getAttribute('aria-label')).toBe('Play animations');
        collapse.click();
        expect(collapse.title).toBe('Expand profile');
        collapse.click();
        expect(collapse.getAttribute('aria-label')).toBe('Collapse profile');

        leave();
        motion.title = '暂停动效';
        motion.dataset.play = '播放动效';
        load();
        expect(motion.getAttribute('aria-label')).toBe('播放动效');
        motion.click();
        expect(motion.title).toBe('暂停动效');
    });
});
