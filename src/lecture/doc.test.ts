// Nội dung kiểu blog của Icon Note (SPEC §3): đọc / ghi các khối.
import { describe, expect, it } from 'vitest';
import {
  insertAtCaret,
  linesToList,
  listToLines,
  mergeBack,
  parseDoc,
  serializeDoc,
  splitBlock,
  type DocBlock,
} from './doc';

describe('nội dung Note', () => {
  const blocks: DocBlock[] = [
    { t: 'h1', html: 'Warm-up' },
    { t: 'p', html: 'Ask: <i>What animals?</i>' },
    { t: 'ul', items: ['<b>cat</b>, dog', 'Use gestures'] },
    { t: 'ol', items: ['One', 'Two'] },
    { t: 'fig', kind: 'image', src: 'asset:a_1' },
    { t: 'fig', kind: 'video', src: 'https://www.youtube.com/watch?v=abc&t="1"' },
    { t: 'fig', kind: 'audio', src: 'asset:a_2' },
    { t: 'h3', html: 'Cuối' },
  ];

  it('ghi rồi đọc lại giống hệt', () => {
    const s = serializeDoc(blocks);
    expect(s).toContain('<ul><li><b>cat</b>, dog</li><li>Use gestures</li></ul>');
    expect(s).toContain('<figure data-kind="image" data-src="asset:a_1"></figure>');
    expect(parseDoc(s)).toEqual(blocks);
  });

  it('chữ thường (không có thẻ khối) thì mỗi dòng một đoạn; rỗng thì không có khối', () => {
    expect(parseDoc('Dòng 1\nDòng 2')).toEqual([
      { t: 'p', html: 'Dòng 1' },
      { t: 'p', html: 'Dòng 2' },
    ]);
    expect(parseDoc('')).toEqual([]);
    expect(parseDoc(undefined)).toEqual([]);
  });

  it('danh sách sửa thành các dòng, bỏ dòng trống', () => {
    expect(listToLines(['a', 'b'])).toBe('a\nb');
    expect(linesToList('a\n\n b \nc')).toEqual(['a', ' b ', 'c']);
  });
});

describe('soạn Note liền mạch (kiểm tay lần 4, F18)', () => {
  const fig: DocBlock = { t: 'fig', kind: 'image', src: 'asset:a_1' };
  const doc: DocBlock[] = [
    { t: 'h2', html: 'Ask students' },
    { t: 'ul', items: ['cat', 'dog'] },
  ];
  it('chèn media tại con trỏ: giữa khối thì ngắt làm hai, đầu khối thì chèn trước, cuối thì sau', () => {
    expect(insertAtCaret(doc, { i: 0, before: 'Ask', after: ' students' }, fig)).toEqual([
      { t: 'h2', html: 'Ask' },
      fig,
      { t: 'p', html: ' students' },
      doc[1],
    ]);
    expect(insertAtCaret(doc, { i: 0, before: '', after: 'Ask students' }, fig)[0]).toEqual(fig);
    expect(insertAtCaret(doc, { i: 0, before: 'Ask students', after: '' }, fig)[1]).toEqual(fig);
    // Danh sách, media, hoặc không biết vị trí trong khối: chèn sau khối.
    expect(insertAtCaret(doc, { i: 1, before: 'c', after: 'at' }, fig)[2]).toEqual(fig);
    expect(insertAtCaret(doc, { i: 0 }, fig)[1]).toEqual(fig);
    // Không có con trỏ: cuối trang.
    expect(insertAtCaret(doc, null, fig).at(-1)).toEqual(fig);
  });
  it('Enter ngắt khối chữ thành hai, phần sau là đoạn; danh sách / media không ngắt', () => {
    expect(splitBlock(doc, 0, 'Ask', ' students')).toEqual([
      { t: 'h2', html: 'Ask' },
      { t: 'p', html: ' students' },
      doc[1],
    ]);
    expect(splitBlock(doc, 1, 'c', 'at')).toBe(doc);
  });
  it('Backspace ở đầu khối gộp với khối trên; khối trên là media thì không gộp', () => {
    const d: DocBlock[] = [
      { t: 'p', html: 'Ask' },
      { t: 'p', html: ' students' },
      fig,
      { t: 'p', html: 'x' },
    ];
    expect(mergeBack(d, 1, ' students')).toEqual([{ t: 'p', html: 'Ask students' }, fig, d[3]]);
    expect(mergeBack(d, 3, 'x')).toBeNull();
    const l: DocBlock[] = [
      { t: 'ul', items: ['cat', 'dog'] },
      { t: 'p', html: 's' },
    ];
    expect(mergeBack(l, 1, 's')).toEqual([{ t: 'ul', items: ['cat', 'dogs'] }]);
  });
});
