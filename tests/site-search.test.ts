import { describe, expect, it } from 'vitest';
import { searchEntries, type SearchEntry } from '../src/utils/site-search';

const items: SearchEntry[] = [
    { title: '文章', href: '/blog/first/', kind: '长文', summary: 'FEMentor 的长期记忆' },
    { title: '上下文压缩', href: '/blog/context/', kind: '长文', tags: ['FEMentor', '记忆'] },
    { title: 'FEMentor', href: '/projects/fementor/', kind: '项目', summary: '面试练习' },
    { title: '追问', href: '/blog/more/', kind: '札记', tags: ['FEMentor'] }
];
describe('site search', () => {
    it('prioritises a matching title over tags and summaries without reordering the original index', () => {
        expect(searchEntries(items, 'ＦＥｍｅｎｔｏｒ')).toEqual([items[2], items[1], items[3], items[0]]);
        expect(items[0].title).toBe('文章');
    });
    it('combines terms across tags, titles and summaries', () => {
        expect(searchEntries(items, ' #FEMentor  压缩 ')).toEqual([items[1]]);
        expect(searchEntries(items, '面试 项目')).toEqual([items[2]]);
        expect(searchEntries(items, 'FEMentor 算法')).toEqual([]);
    });
    it('limits suggestions, not actual results', () => {
        const many = [...items, ...items];
        expect(searchEntries(many, '  ')).toHaveLength(6);
        expect(searchEntries(many, 'fementor')).toHaveLength(8);
    });
});
