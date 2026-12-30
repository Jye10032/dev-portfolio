import { locatePassage, selectedPassage, type Annotation, type Passage } from '../utils/annotations';

class PostAnnotations extends HTMLElement {
    private controls?: AbortController;

    connectedCallback() {
        this.controls?.abort();
        this.controls = new AbortController();
        const { signal } = this.controls;
        const en = this.matches(':lang(en)');
        const endpoint = '/api/annotations/?post=' + encodeURIComponent(this.dataset.post!);
        const root = this.closest('[data-blog-reading]')!;
        const content = root.querySelector<HTMLElement>('.post-content')!;
        const panel = this.querySelector<HTMLElement>('.annotations-panel')!;
        const dialog = this.querySelector('dialog')!;
        const launch = root.querySelector<HTMLButtonElement>('.annotations-launch')!;
        launch.hidden = false;
        const annotate = this.querySelector<HTMLButtonElement>('.annotate-selection')!;
        const admin = panel.querySelector<HTMLElement>('#note-admin')!;
        const manage = panel.querySelector<HTMLButtonElement>('.manage')!;
        const token = admin.querySelector('input')!;
        const form = panel.querySelector('form')!;
        const message = form.querySelector('textarea')!;
        const name = form.querySelector('input')!;
        const actions = form.querySelector<HTMLElement>('.note-actions')!;
        const submit = form.querySelector<HTMLButtonElement>('[type=submit]')!;
        const draft = form.querySelector<HTMLElement>('.draft-quote')!;
        const status = panel.querySelector<HTMLElement>('.note-status')!;
        const list = panel.querySelector('ol')!;
        const template = panel.querySelector('template')!;
        const more = panel.querySelector<HTMLButtonElement>('.load-notes')!;
        const compact = window.matchMedia('(max-width: 63.999rem)');
        const ranges = new Map<HTMLElement, Range>();
        let passage: Passage | undefined;
        let count = 0;
        let saving = false;
        let loading = false;

        function layout() {
            if (dialog.open) dialog.close();
            if (compact.matches) dialog.append(panel);
            else dialog.after(panel);
        }
        function openPanel() {
            if (compact.matches && !dialog.open) dialog.showModal();
        }
        layout();
        compact.addEventListener('change', layout, { signal });
        launch.addEventListener('click', openPanel, { signal });
        panel.querySelector('.close-notes')!.addEventListener('click', () => dialog.close(), { signal });
        dialog.addEventListener(
            'close',
            () => {
                token.value = '';
                admin.hidden = true;
                manage.setAttribute('aria-expanded', 'false');
            },
            { signal }
        );
        dialog.addEventListener(
            'click',
            (event) => {
                const { top, left, right } = dialog.getBoundingClientRect();
                if (event.target === dialog && (event.clientY < top || event.clientX < left || event.clientX > right)) dialog.close();
            },
            { signal }
        );

        function highlight(range?: Range) {
            if (!CSS.highlights) return;
            if (range) CSS.highlights.set('current-note', new Highlight(range));
            else CSS.highlights.delete('current-note');
        }
        function setPassage(next?: Passage) {
            passage = next;
            draft.hidden = !next;
            draft.querySelector('blockquote')!.textContent = next?.quote ?? '';
            highlight(next && locatePassage(content, next));
        }
        function showSelection() {
            const selection = window.getSelection();
            const selected = selectedPassage(content, selection);
            annotate.hidden = !selected;
            if (!selected) return;
            const rect = selection!.getRangeAt(0).getBoundingClientRect();
            annotate.style.left = Math.max(8, Math.min(rect.right - 36, window.innerWidth - annotate.offsetWidth - 10)) + 'px';
            annotate.style.top =
                (rect.top > (compact.matches ? 112 : 64) ? rect.top - annotate.offsetHeight - 8 : Math.min(rect.bottom + 8, window.innerHeight - 56)) + 'px';
        }
        document.addEventListener('selectionchange', showSelection, { signal });
        window.addEventListener(
            'scroll',
            () => {
                annotate.hidden = true;
            },
            { signal, passive: true }
        );
        annotate.addEventListener('pointerdown', (event) => event.preventDefault(), { signal });
        annotate.addEventListener(
            'click',
            () => {
                const selected = selectedPassage(content, window.getSelection());
                if (!selected || saving) return;
                setPassage(selected);
                window.getSelection()?.removeAllRanges();
                openPanel();
                message.focus();
            },
            { signal }
        );
        draft.querySelector('button')!.addEventListener(
            'click',
            () => {
                setPassage();
                message.focus();
            },
            { signal }
        );

        // Highlight API ranges leave the Markdown, links and code examples intact.
        content.addEventListener(
            'click',
            (event) => {
                if (!window.getSelection()?.isCollapsed || (event.target as Element).closest('a, button')) return;
                for (const [item, range] of ranges) {
                    const hit = [...range.getClientRects()].some(
                        ({ left, right, top, bottom }) => event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom
                    );
                    if (hit) {
                        openPanel();
                        highlight(range);
                        item.querySelector('button')!.focus({ preventScroll: true });
                        item.scrollIntoView({ block: 'nearest' });
                        return;
                    }
                }
                if (!passage) highlight();
            },
            { signal }
        );

        manage.addEventListener(
            'click',
            () => {
                admin.hidden = !admin.hidden;
                manage.setAttribute('aria-expanded', String(!admin.hidden));
                if (admin.hidden) token.value = '';
                else token.focus();
            },
            { signal }
        );

        function updateList() {
            for (const label of root.querySelectorAll('[data-count]')) label.textContent = String(count);
            if (CSS.highlights) CSS.highlights.set('post-notes', new Highlight(...ranges.values()));
        }
        async function remove(item: HTMLElement, id: number) {
            if (!token.value.trim()) {
                token.focus();
                status.textContent = en ? 'Enter the admin token first.' : '请先输入站主管理密钥。';
                return;
            }
            if (!window.confirm(en ? 'Delete this public note?' : '确认删除这条公开批注？')) return;
            try {
                const response = await fetch(endpoint + '&id=' + id, {
                    method: 'DELETE',
                    headers: { Authorization: 'Bearer ' + token.value.trim() },
                    signal
                });
                if (response.status === 403) {
                    status.textContent = en ? 'Invalid admin token.' : '管理密钥不正确。';
                    token.focus();
                    return;
                }
                if (response.status === 503) {
                    status.textContent = en ? 'Administration is unavailable.' : '暂时无法管理，请检查服务和密钥配置。';
                    return;
                }
                if (!response.ok && response.status !== 404) throw new Error();
                if (!item.isConnected) return;
                ranges.delete(item);
                item.remove();
                count--;
                highlight();
                updateList();
                status.textContent = en ? 'Note deleted.' : '批注已删除。';
            } catch {
                status.textContent = en ? 'Could not delete. Try again.' : '删除失败，请重试。';
            }
        }

        function renderNote(note: Annotation) {
            const item = template.content.firstElementChild!.cloneNode(true) as HTMLElement;
            item.dataset.id = String(note.id);
            item.querySelector('bdi')!.textContent = note.name || (en ? 'Anonymous' : '匿名读者');
            item.querySelector('p')!.textContent = note.message;
            const date = new Date(note.created);
            const time = item.querySelector('time')!;
            time.dateTime = date.toISOString();
            time.textContent = date.toLocaleDateString(en ? 'en' : 'zh-CN', { month: 'short', day: 'numeric', year: 'numeric' });
            if (note.quote) {
                const link = item.querySelector<HTMLButtonElement>('.quote-link')!;
                const range = locatePassage(content, note);
                link.hidden = false;
                const unavailable = en ? 'Passage not found · ' : '未找到原文 · ';
                link.textContent = (range ? '' : unavailable) + '“' + note.quote + '”';
                link.disabled = !range;
                if (range) {
                    ranges.set(item, range);
                    link.title = en ? 'Go to passage' : '回到原文';
                    link.addEventListener('click', () => {
                        dialog.close();
                        highlight(range);
                        window.scrollBy({ top: range.getBoundingClientRect().top - window.innerHeight / 3 });
                    });
                }
            }
            item.querySelector('.delete-note')!.addEventListener('click', () => remove(item, note.id));
            return item;
        }

        function updateForm() {
            actions.hidden = false;
            submit.disabled = !message.value.trim() || saving || loading;
            actions.querySelector('[data-length]')!.textContent = message.value.length + ' / ' + message.maxLength;
        }
        async function load() {
            loading = more.disabled = true;
            submit.disabled = true;
            status.textContent = en ? 'Loading…' : '正在加载…';
            const last = list.lastElementChild as HTMLElement | null;
            try {
                const response = await fetch(endpoint + (last ? '&before=' + last.dataset.id : ''), { signal });
                if (!response.ok) throw new Error();
                const data: { notes: Annotation[]; count: number; hasMore: boolean } = await response.json();
                if (signal.aborted) return;
                count = data.count;
                list.append(...data.notes.map(renderNote));
                more.hidden = !data.hasMore;
                more.textContent = en ? 'Load more' : '加载更多';
                updateList();
                status.textContent = '';
            } catch {
                status.textContent = en ? 'Could not load notes.' : '批注加载失败。';
                more.hidden = false;
                more.textContent = en ? 'Retry' : '重新加载';
            } finally {
                loading = more.disabled = false;
                if (!actions.hidden) updateForm();
            }
        }
        more.addEventListener('click', load, { signal });
        message.addEventListener('focus', updateForm, { signal });
        message.addEventListener('input', updateForm, { signal });
        form.addEventListener(
            'submit',
            async (event) => {
                event.preventDefault();
                if (saving || loading || !message.value.trim()) return;
                saving = message.readOnly = name.readOnly = submit.disabled = more.disabled = true;
                status.textContent = en ? 'Posting…' : '正在发布…';
                try {
                    const response = await fetch(endpoint, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ message: message.value, name: name.value, ...passage }),
                        signal
                    });
                    if (response.status === 429) {
                        status.textContent = en ? 'Too many notes. Try again in a minute.' : '发布过于频繁，请稍等一分钟再试。';
                        return;
                    }
                    if (!response.ok) throw new Error();
                    const note: Annotation = await response.json();
                    if (signal.aborted) return;
                    list.prepend(renderNote(note));
                    count++;
                    updateList();
                    message.value = '';
                    setPassage();
                    actions.hidden = true;
                    status.textContent = en ? 'Note published.' : '批注已公开。';
                } catch {
                    status.textContent = en ? 'Could not post. Try again.' : '发布失败，内容已保留，请重试。';
                } finally {
                    saving = message.readOnly = name.readOnly = more.disabled = false;
                    if (!actions.hidden) updateForm();
                }
            },
            { signal }
        );
        void load();
    }

    disconnectedCallback() {
        this.controls?.abort();
        CSS.highlights?.delete('post-notes');
        CSS.highlights?.delete('current-note');
    }
}

if (!customElements.get('post-annotations')) customElements.define('post-annotations', PostAnnotations);
