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

// Keep the previous image above the decoded scene during the dissolve.
// Weather and the theme veil stay on their own layers throughout.
function fadePrevious(layer: HTMLElement) {
    layer.querySelector('.landscape__previous')?.remove();
    if (!layer.animate || layer.hasAttribute('data-still') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const previous = document.createElement('div');
    const style = getComputedStyle(layer);
    previous.className = 'landscape__previous';
    previous.style.backgroundImage = style.backgroundImage;
    previous.style.backgroundPosition = style.backgroundPosition;
    layer.prepend(previous);
    const fade = previous.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out', fill: 'forwards' });
    fade.onfinish = fade.oncancel = () => previous.remove();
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
    const picks = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-pick]'));
    const motion = root.querySelector<HTMLButtonElement>('[data-motion]')!;
    const view = root.querySelector<HTMLButtonElement>('[data-view]')!;
    const collapse = root.querySelector<HTMLButtonElement>('[data-collapse]')!;
    const bell = root.querySelector<HTMLButtonElement>('[data-chime]')!;
    const status = root.querySelector<HTMLElement>('[data-scene-status]')!;
    const pauseLabel = motion.title;
    const collapseLabel = collapse.title;
    const viewLabel = view.title;
    const save = (key: string, value: string) => {
        try {
            localStorage.setItem(key, value);
        } catch {
            /* Private browsing can block storage. */
        }
    };
    const sync = () => {
        for (const pick of picks) pick.setAttribute('aria-pressed', String(pick.dataset.pick === layer.dataset.season));
        label(motion, layer.hasAttribute('data-still') ? motion.dataset.play! : pauseLabel);
    };
    sync();
    let request = 0;
    let pending: HTMLButtonElement | undefined;
    let noticeTimer: number | undefined;
    const viewing = () => root.hasAttribute('data-viewing');
    const notice = (text: string, show = viewing()) => {
        clearTimeout(noticeTimer);
        status.textContent = text;
        status.classList.toggle('sr-only', !show);
        if (show) noticeTimer = window.setTimeout(() => status.classList.add('sr-only'), 2200);
    };
    const choose = async (pick: HTMLButtonElement) => {
        if (pending === pick) return;
        const id = ++request;
        pending?.removeAttribute('aria-busy');
        pending = undefined;
        const season = pick.dataset.pick!;
        if (season === layer.dataset.season) {
            notice(pick.title);
            return;
        }
        pending = pick;
        pick.setAttribute('aria-busy', 'true');
        const photo = new Image();
        // CSS selects the URL for this viewport, including portrait artwork.
        const wallpaper = getComputedStyle(layer)
            .getPropertyValue('--' + season)
            .trim();
        photo.src = wallpaper.replace(/^url\(["']?|["']?\)$/g, '');
        try {
            await photo.decode();
        } catch {
            if (id === request && !signal.aborted) notice(status.dataset.error!, true);
            return;
        } finally {
            if (id === request) {
                pick.removeAttribute('aria-busy');
                pending = undefined;
            }
        }
        if (id !== request || signal.aborted) return;
        fadePrevious(layer);
        layer.dataset.season = season;
        save('misaka-season', season);
        notice(pick.title);
        sync();
    };
    for (const pick of picks) pick.addEventListener('click', () => choose(pick), { signal });
    const step = (delta: number) => {
        // Count from the last requested season, even when it is still decoding.
        const start = pending?.dataset.pick ?? layer.dataset.season;
        const index = picks.findIndex((pick) => pick.dataset.pick === start);
        void choose(picks[(index + delta + picks.length) % picks.length]);
    };
    signal.addEventListener('abort', () => {
        clearTimeout(noticeTimer);
        pending?.removeAttribute('aria-busy');
        layer.querySelector('.landscape__previous')?.remove();
    });
    motion.addEventListener(
        'click',
        () => {
            const stopped = layer.toggleAttribute('data-still');
            if (stopped) {
                layer.querySelector('.landscape__previous')?.remove();
                bell.getAnimations?.().forEach((animation) => animation.cancel());
            }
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
            label(collapse, hidden ? collapse.dataset.expand! : collapseLabel);
            collapse.setAttribute('aria-expanded', String(!hidden));
        },
        { signal }
    );
    const showView = (active: boolean) => {
        if (active) window.scrollTo({ top: 0, behavior: 'instant' });
        root.toggleAttribute('data-viewing', active);
        label(view, active ? view.dataset.back! : viewLabel);
        if (active) {
            const touch = window.matchMedia?.('(pointer: coarse)').matches;
            notice((touch ? status.dataset.swipe : status.dataset.keys) ?? '');
        } else notice('', false);
    };
    view.addEventListener('click', () => showView(!viewing()), { signal });
    document.addEventListener(
        'keydown',
        (event) => {
            if (!viewing() || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return;
            if (event.key === 'Escape') {
                showView(false);
                view.focus();
            } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();
                if (!event.repeat) step(event.key === 'ArrowRight' ? 1 : -1);
            }
        },
        { signal }
    );
    let start: Touch | undefined;
    document.addEventListener(
        'touchstart',
        (event) => {
            start = undefined;
            if (!viewing() || event.touches.length !== 1 || (event.target as Element).closest('button')) return;
            const touch = event.touches[0];
            if (touch.clientX > 24 && touch.clientX < window.innerWidth - 24) start = touch;
        },
        { passive: true, signal }
    );
    document.addEventListener(
        'touchcancel',
        () => {
            start = undefined;
        },
        { passive: true, signal }
    );
    document.addEventListener(
        'touchend',
        (event) => {
            const from = start;
            start = undefined;
            if (!from || !viewing()) return;
            const end = event.changedTouches[0];
            const dx = end.clientX - from.clientX;
            const dy = end.clientY - from.clientY;
            if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.6)) step(dx < 0 ? 1 : -1);
        },
        { passive: true, signal }
    );
});
