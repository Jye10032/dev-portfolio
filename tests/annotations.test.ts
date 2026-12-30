import { describe, expect, it } from 'vitest';
import { locatePassage, maxQuote, selectedPassage } from '../src/utils/annotations';

function article() {
    document.body.innerHTML = '<main><p>开头 <em>同一段话</em></p><p>然后 <b>同一段</b>话 🐱</p></main><aside>其他内容</aside>';
    const content = document.querySelector('main')!;
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    return { content, selection };
}

describe('annotation passages', () => {
    it('keeps the exact occurrence even across nested inline elements', () => {
        const { content, selection } = article();
        const target = content.lastChild!;
        selection.setBaseAndExtent(target.firstChild!, 2, target.lastChild!, 2);
        const passage = selectedPassage(content, selection)!;
        expect(passage).toEqual({ quote: '同一段话', start: 10 });
        const range = locatePassage(content, passage)!;
        expect(range.toString()).toBe(passage.quote);
        expect(target.contains(range.startContainer)).toBe(true);
    });

    it('recovers a unique quotation after edits, leaving changed or ambiguous text unattached', () => {
        const { content } = article();
        expect(locatePassage(content, { quote: '开头 同一段', start: 20 })?.toString()).toBe('开头 同一段');
        expect(locatePassage(content, { quote: '同一段话', start: 0 })).toBeUndefined();
        expect(locatePassage(content, { quote: '已删除', start: 0 })).toBeUndefined();
        expect(locatePassage(content, { quote: '', start: 0 })).toBeUndefined();
    });

    it('ignores empty and off-article selections and never cuts an emoji in half', () => {
        const { content, selection } = article();
        expect(selectedPassage(content, selection)).toBeUndefined();
        selection.setBaseAndExtent(content, 0, document.body, 2);
        expect(selectedPassage(content, selection)).toBeUndefined();
        content.textContent = 'a'.repeat(maxQuote - 1) + '🐱';
        selection.selectAllChildren(content);
        expect(selectedPassage(content, selection)?.quote).toBe('a'.repeat(maxQuote - 1));
    });
});
