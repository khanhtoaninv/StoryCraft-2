// Mốc 10 đợt 3 (0.10.6): thẻ chia nhóm của mẫu, tìm mẫu.
import { describe, expect, it } from 'vitest';
import {
  contentText,
  distinctTags,
  hasTags,
  matchesQuery,
  parseFreeTags,
  tagKey,
} from './templateTags';
import type { TemplateTag } from './types';

const free = (value: string): TemplateTag => ({ group: 'free', value });

describe('thẻ của mẫu', () => {
  it('thẻ gõ trùng thẻ đã có (khác hoa thường, khoảng trắng) dùng lại cách viết cũ; bỏ rỗng, bỏ lặp', () => {
    const got = parseFreeTags(' unit   1 , ANIMALS,, Mới,mới', [free('Unit 1'), free('Animals')]);
    expect(got).toEqual([free('Unit 1'), free('Animals'), free('Mới')]);
  });

  it('thẻ khác nhau theo nhóm + chữ, xếp theo nhóm rồi chữ', () => {
    const tags = distinctTags([
      [free('b'), { group: 'skill', value: 'Đọc' }],
      [free('B'), free('a'), { group: 'form', value: 'Nối cặp' }],
      undefined,
    ]);
    expect(tags.map(tagKey)).toEqual(['skill:đọc', 'form:nối cặp', 'free:a', 'free:b']);
    expect(tags[3].value).toBe('b');
  });

  it('lọc: phải có đủ mọi thẻ đang chọn', () => {
    const t = [free('Unit 1'), { group: 'skill', value: 'Đọc' } as TemplateTag];
    expect(hasTags(t, ['free:unit 1', 'skill:đọc'])).toBe(true);
    expect(hasTags(t, ['free:unit 2'])).toBe(false);
    expect(hasTags(undefined, [])).toBe(true);
  });
});

describe('tìm mẫu', () => {
  it('khớp tên, thẻ, nội dung; không phân biệt hoa thường, dấu', () => {
    const item = { name: 'Nối cặp', tags: [free('Động vật')], text: 'Which one is a cat?' };
    expect(matchesQuery('noi cap', item)).toBe(true);
    expect(matchesQuery('dong vat', item)).toBe(true);
    expect(matchesQuery('CAT which', item)).toBe(true);
    expect(matchesQuery('dog', item)).toBe(false);
    expect(matchesQuery('   ', item)).toBe(true);
  });

  it('chữ nội dung bỏ HTML, id, tham chiếu tài nguyên, kiểu', () => {
    const t = contentText([
      {
        id: 'o1',
        type: 'text',
        text: '<p>Xin <b>chào</b></p>',
        img: { items: [{ src: 'asset:a1' }] },
        style: { fill: '#ffffff', label: 'không lấy' },
        card: { text: { title: 'Con mèo' } },
      },
    ]);
    expect(t).toBe('Xin chào Con mèo');
  });
});
