export const maxQuote = 240;
export const maxName = 32;
export const maxMessage = 500;

export type Passage = { quote: string; start: number };
export type Annotation = Passage & { id: number; name: string; message: string; created: number };

// Range.toString() and textContent use the same UTF-16 offsets, including
// text split across emphasis, links and syntax-highlighting spans.
export function selectedPassage(content: HTMLElement, selection: Selection | null): Passage | undefined {
    if (!selection || selection.isCollapsed || selection.rangeCount !== 1) return;
    const range = selection.getRangeAt(0);
    if (!content.contains(range.commonAncestorContainer)) return;
    const raw = range.toString();
    const quote = raw
        .trim()
        .slice(0, maxQuote)
        .replace(/[\uD800-\uDBFF]$/, '')
        .trimEnd();
    if (!quote) return;
    const prefix = document.createRange();
    prefix.selectNodeContents(content);
    prefix.setEnd(range.startContainer, range.startOffset);
    return { quote, start: prefix.toString().length + raw.length - raw.trimStart().length };
}

export function locatePassage(content: HTMLElement, { quote, start }: Passage): Range | undefined {
    if (!quote) return;
    const text = content.textContent ?? '';
    if (!text.startsWith(quote, start)) {
        // After an edit only reattach a quote when there is a unique match.
        start = text.indexOf(quote);
        if (start < 0 || text.indexOf(quote, start + 1) >= 0) return;
    }

    const range = document.createRange();
    const nodes = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
    let offset = 0;
    for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
        const next = offset + (node.textContent?.length ?? 0);
        if (offset <= start && start < next) range.setStart(node, start - offset);
        if (next >= start + quote.length) {
            range.setEnd(node, start + quote.length - offset);
            return range;
        }
        offset = next;
    }
}
