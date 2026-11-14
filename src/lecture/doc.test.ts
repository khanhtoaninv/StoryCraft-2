// Nội dung kiểu blog của Icon Note (SPEC §3): đọc / ghi các khối.
import { describe, expect, it } from 'vitest';
import { linesToList, listToLines, parseDoc, serializeDoc, type DocBlock } from './doc';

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
