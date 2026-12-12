function trackProject(root: HTMLElement) {
    const panels = Array.from(root.querySelectorAll<HTMLElement>('.project-index__item'));
    const directory = root.querySelector<HTMLElement>('.index-bar')!;
    const links = Array.from(directory.querySelectorAll<HTMLAnchorElement>('a'));
    let frame = 0;
    let current = '';

    // The last project can be shorter than the viewport. Reaching the end
    // should still activate its link even when its heading cannot reach the bar.
    const update = () => {
        frame = 0;
        const line = directory.offsetHeight + Math.min(160, window.innerHeight * 0.2);
        const atBottom = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
        const active = atBottom ? panels.at(-1) : (panels.findLast((panel) => panel.getBoundingClientRect().top <= line) ?? panels[0]);
        if (!active || active.id === current) return;
        current = active.id;
        for (const link of links) {
            if (link.hash !== `#${current}`) {
                link.removeAttribute('aria-current');
                continue;
            }
            link.setAttribute('aria-current', 'location');
            const list = link.closest('ol')!;
            const bounds = list.getBoundingClientRect();
            const item = link.getBoundingClientRect();
            if (item.left < bounds.left) list.scrollLeft += item.left - bounds.left;
            else if (item.right > bounds.right) list.scrollLeft += item.right - bounds.right;
        }
    };

    const scheduleUpdate = () => {
        if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(root);
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    update();

    return () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        window.removeEventListener('scroll', scheduleUpdate);
        window.removeEventListener('resize', scheduleUpdate);
    };
}

class ProjectIndex extends HTMLElement {
    private cleanup?: () => void;
    connectedCallback() {
        this.cleanup?.();
        this.cleanup = trackProject(this);
    }
    disconnectedCallback() {
        this.cleanup?.();
    }
}

if (!customElements.get('project-index')) customElements.define('project-index', ProjectIndex);
