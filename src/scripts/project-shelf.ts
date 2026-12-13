/** Only the chosen project requests a live site. Keep its iframe when collapsed. */
class ProjectShelf extends HTMLElement {
    private active?: { button: HTMLButtonElement; stage: HTMLElement };

    connectedCallback() {
        this.addEventListener('click', this.handleClick);
        this.addEventListener('keydown', this.handleKey);
    }

    disconnectedCallback() {
        this.removeEventListener('click', this.handleClick);
        this.removeEventListener('keydown', this.handleKey);
    }

    private close(restoreFocus: boolean) {
        if (!this.active) return;
        const { button, stage } = this.active;
        stage.hidden = true;
        button.setAttribute('aria-expanded', 'false');
        this.active = undefined;
        if (restoreFocus) button.focus();
    }

    private handleKey = (event: KeyboardEvent) => {
        if (event.key === 'Escape') this.close(true);
    };

    private handleClick = (event: MouseEvent) => {
        const button = event.target instanceof Element ? event.target.closest('button') : null;
        if (!button) return;
        if (button.hasAttribute('data-close') || button === this.active?.button) {
            this.close(true);
            return;
        }
        if (!button.hasAttribute('data-open')) return;
        const stage = document.getElementById(button.getAttribute('aria-controls')!);
        if (!stage) return;
        this.close(false);
        stage.hidden = false;
        const template = stage.querySelector<HTMLTemplateElement>('template[data-preview]');
        if (template) template.replaceWith(template.content.cloneNode(true));
        this.active = { button, stage };
        button.setAttribute('aria-expanded', 'true');
        stage.scrollIntoView({ block: 'start' });
    };
}

if (!customElements.get('project-shelf')) customElements.define('project-shelf', ProjectShelf);
