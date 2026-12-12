let chime: AudioContext | undefined;

function ring(button: HTMLElement) {
    if (!document.querySelector('.landscape[data-still]') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        button.getAnimations().forEach((animation) => animation.cancel());
        button.animate(
            [0, 13, -10, 6, -3, 0].map((angle) => ({ transform: `rotate(${angle}deg)`, easing: 'ease-in-out' })),
            1650
        );
    }
    if (!window.AudioContext) return;
    // The short strike and inharmonic overtones of a glass bell, only on request.
    chime ??= new AudioContext();
    if (chime.state === 'suspended') void chime.resume();
    const start = chime.currentTime;
    for (const [frequency, amplitude, decay] of [
        [1320, 0.085, 2.6],
        [1324, 0.043, 1.65],
        [2830, 0.028, 1.1],
        [3940, 0.014, 0.65]
    ]) {
        const tone = chime.createOscillator();
        const gain = chime.createGain();
        tone.frequency.value = frequency;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(amplitude, start + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.00001, start + decay);
        tone.connect(gain).connect(chime.destination);
        tone.start(start);
        tone.stop(start + decay);
    }
}

function label(button: HTMLButtonElement, value: string) {
    button.title = value;
    button.setAttribute('aria-label', value);
}

let controls: AbortController | undefined;

// Astro reattaches the persistent landscape after swapping the incoming markup.
document.addEventListener('astro:before-swap', () => controls?.abort());
document.addEventListener('astro:page-load', () => {
    const root = document.querySelector<HTMLElement>('.season-home');
    const layer = document.querySelector<HTMLElement>('.landscape');
    if (!root || !layer) return;
    controls?.abort();
    controls = new AbortController();
    const { signal } = controls;
    root.dataset.ready = '';
    const picks = root.querySelectorAll<HTMLButtonElement>('[data-pick]');
    const motion = root.querySelector<HTMLButtonElement>('[data-motion]')!;
    const view = root.querySelector<HTMLButtonElement>('[data-view]')!;
    const collapse = root.querySelector<HTMLButtonElement>('[data-collapse]')!;
    const bell = root.querySelector<HTMLButtonElement>('[data-chime]')!;
    const status = root.querySelector<HTMLElement>('[data-scene-status]')!;
    const save = (key: string, value: string) => {
        try {
            localStorage.setItem(key, value);
        } catch {
            /* Private browsing can block storage. */
        }
    };
    const sync = () => {
        for (const pick of picks) pick.setAttribute('aria-pressed', String(pick.dataset.pick === layer.dataset.season));
        label(motion, layer.hasAttribute('data-still') ? '播放动效' : '暂停动效');
    };
    sync();
    let request = 0;
    for (const pick of picks) {
        pick.addEventListener(
            'click',
            async () => {
                const id = ++request;
                const season = pick.dataset.pick!;
                if (season === layer.dataset.season) return;
                const photo = new Image();
                const wallpaper = getComputedStyle(layer)
                    .getPropertyValue('--' + season)
                    .trim();
                // CSS selects the URL for this viewport, including portrait artwork.
                photo.src = wallpaper.replace(/^url\(["']?|["']?\)$/g, '');
                pick.setAttribute('aria-busy', 'true');
                try {
                    await photo.decode();
                } catch {
                    if (id === request && !signal.aborted) status.textContent = '加载失败，请重试';
                    return;
                } finally {
                    pick.removeAttribute('aria-busy');
                }
                if (id !== request || signal.aborted) return;
                layer.dataset.season = season;
                save('misaka-season', season);
                status.textContent = pick.title;
                sync();
            },
            { signal }
        );
    }
    motion.addEventListener(
        'click',
        () => {
            const stopped = layer.toggleAttribute('data-still');
            save('misaka-still', stopped ? '1' : '0');
            sync();
        },
        { signal }
    );
    bell.addEventListener('click', () => ring(bell), { signal });
    collapse.addEventListener(
        'click',
        () => {
            const hidden = root.querySelector('#profile-body')!.toggleAttribute('hidden');
            label(collapse, hidden ? '展开名片' : '收起名片');
            collapse.setAttribute('aria-expanded', String(!hidden));
        },
        { signal }
    );
    const showView = (active: boolean) => {
        if (active) window.scrollTo({ top: 0, behavior: 'instant' });
        root.toggleAttribute('data-viewing', active);
        label(view, active ? '返回首页' : '只看风景');
    };
    view.addEventListener('click', () => showView(!root.hasAttribute('data-viewing')), { signal });
    document.addEventListener(
        'keydown',
        (event) => {
            if (event.key === 'Escape' && root.hasAttribute('data-viewing')) {
                showView(false);
                view.focus();
            }
        },
        { signal }
    );
});
