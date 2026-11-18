// Nội dung kiểu blog của Icon Note (SPEC §3): đọc / ghi các khối.
import { describe, expect, it } from 'vitest';
import {
  insertAtCaret,
  isAtom,
  linesToList,
  listToLines,
  mergeBack,
  mergeForward,
  newTable,
  parseDoc,
  replaceAcross,
  resizeTable,
  serializeDoc,
  splitAcross,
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

describe('khối mới của trình soạn dùng chung (SPEC §6.12 bản 1.9)', () => {
  const blocks: DocBlock[] = [
    { t: 'h2', html: 'Việc' },
    { t: 'todo', html: 'In <b>phiếu</b>', on: true },
    { t: 'todo', html: 'Mượn loa', on: false },
    { t: 'hr' },
    {
      t: 'table',
      rows: [
        ['Bước', 'Phút'],
        ['Warm-up', '<i>3</i>'],
      ],
    },
    { t: 'fig', kind: 'image', src: 'asset:a_1', w: 60 },
    { t: 'p', html: 'Hết' },
  ];

  it('ghi rồi đọc lại giống hệt', () => {
    const s = serializeDoc(blocks);
    expect(s).toContain('<p data-todo="1">In <b>phiếu</b></p><p data-todo="0">Mượn loa</p><hr>');
    expect(s).toContain('<table><tr><td>Bước</td><td>Phút</td></tr>');
    expect(s).toContain('<figure data-kind="image" data-src="asset:a_1" data-w="60"></figure>');
    expect(parseDoc(s)).toEqual(blocks);
  });

  it('độ rộng ảnh: 100 hoặc sai thì bỏ, nhỏ quá thì về 20; video / audio không có độ rộng', () => {
    const s = serializeDoc([
      { t: 'fig', kind: 'image', src: 'a', w: 100 },
      { t: 'fig', kind: 'image', src: 'b', w: 5 },
      { t: 'fig', kind: 'video', src: 'c', w: 50 },
    ]);
    expect(parseDoc(s)).toEqual([
      { t: 'fig', kind: 'image', src: 'a' },
      { t: 'fig', kind: 'image', src: 'b', w: 20 },
      { t: 'fig', kind: 'video', src: 'c' },
    ]);
  });

  it('thẻ lạ được bỏ qua, các khối khác vẫn đọc đúng', () => {
    const s = '<p>a</p><blockquote>lạ</blockquote><video src="x"></video><p>b</p><hr>';
    expect(parseDoc(s)).toEqual([{ t: 'p', html: 'a' }, { t: 'p', html: 'b' }, { t: 'hr' }]);
  });

  it('bảng: hàng thiếu ô được thêm ô trống; bảng không có ô thì bỏ', () => {
    expect(parseDoc('<table><tr><td>a</td><td>b</td></tr><tr><td>c</td></tr></table>')).toEqual([
      {
        t: 'table',
        rows: [
          ['a', 'b'],
          ['c', ''],
        ],
      },
    ]);
    expect(parseDoc('<p>x</p><table></table>')).toEqual([{ t: 'p', html: 'x' }]);
  });

  it('thêm / bớt hàng và cột cuối của bảng; không bớt dưới 1 × 1', () => {
    let t = newTable();
    expect(t.rows).toEqual([
      ['', ''],
      ['', ''],
    ]);
    t = resizeTable(t, 'row', 1);
    t = resizeTable(t, 'col', 1);
    expect(t.rows.length).toBe(3);
    expect(t.rows.every((r) => r.length === 3)).toBe(true);
    t = resizeTable(resizeTable(resizeTable(t, 'row', -1), 'row', -1), 'row', -1);
    t = resizeTable(resizeTable(resizeTable(t, 'col', -1), 'col', -1), 'col', -1);
    expect(t.rows).toEqual([['']]);
  });

  it('Enter ở mục checklist: mục mới chưa đánh dấu; gộp ngược giữ ô đánh dấu của mục trên', () => {
    const out = splitBlock([{ t: 'todo', html: 'ab', on: true }], 0, 'a', 'b');
    expect(out).toEqual([
      { t: 'todo', html: 'a', on: true },
      { t: 'todo', html: 'b', on: false },
    ]);
    expect(mergeBack(out, 1, 'b')).toEqual([{ t: 'todo', html: 'ab', on: true }]);
  });

  it('không gộp ngược vào đường kẻ / bảng; chèn khối sau đường kẻ', () => {
    const b: DocBlock[] = [{ t: 'hr' }, { t: 'p', html: 'x' }];
    expect(mergeBack(b, 1, 'x')).toBeNull();
    expect(insertAtCaret(b, { i: 0 }, newTable(1, 1))).toEqual([
      { t: 'hr' },
      { t: 'table', rows: [['']] },
      { t: 'p', html: 'x' },
    ]);
  });
});

describe('đợt D–L 3: ảnh theo chiều cao, vùng căn, khối gập, chip ngày', () => {
  it('ảnh có chiều cao và vùng căn: ghi rồi đọc lại giống hệt; có `h` thì bỏ `w`', () => {
    const blocks: DocBlock[] = [
      { t: 'fig', kind: 'image', src: 'asset:a_1', h: 45, crop: { zoom: 2, cx: 30, cy: 60 } },
    ];
    const s = serializeDoc(blocks);
    expect(s).toBe(
      '<figure data-kind="image" data-src="asset:a_1" data-h="45" data-crop="2,30,60"></figure>',
    );
    expect(parseDoc(s)).toEqual(blocks);
    expect(serializeDoc([{ t: 'fig', kind: 'image', src: 'asset:a_1', w: 50, h: 45 }])).toBe(
      '<figure data-kind="image" data-src="asset:a_1" data-h="45"></figure>',
    );
  });
  it('chiều cao ngoài khoảng được đưa về 10–200; vùng căn mặc định thì không lưu', () => {
    const s = serializeDoc([
      { t: 'fig', kind: 'image', src: 'asset:a', h: 500, crop: { zoom: 1, cx: 50, cy: 50 } },
      { t: 'fig', kind: 'image', src: 'asset:b', h: 3 },
    ]);
    expect(s).toContain('data-src="asset:a" data-h="200"></figure>');
    expect(s).toContain('data-src="asset:b" data-h="10"></figure>');
  });
  it('ảnh kiểu cũ chỉ có độ rộng vẫn đọc như trước', () => {
    expect(
      parseDoc('<figure data-kind="image" data-src="asset:a_1" data-w="60"></figure>'),
    ).toEqual([{ t: 'fig', kind: 'image', src: 'asset:a_1', w: 60 }]);
  });
  it('khối gập: ghi rồi đọc lại giống hệt, là khối không gõ thẳng', () => {
    const blocks: DocBlock[] = [
      { t: 'p', html: 'Trước' },
      { t: 'fold', title: 'Đáp án', body: 'dog<b>!</b>' },
    ];
    const s = serializeDoc(blocks);
    expect(s).toBe('<p>Trước</p><details><summary>Đáp án</summary>dog<b>!</b></details>');
    expect(parseDoc(s)).toEqual(blocks);
    expect(isAtom(blocks[1])).toBe(true);
  });
  it('thẻ lạ cạnh khối mới không làm hỏng khối khác', () => {
    expect(parseDoc('<p>A</p><blink>x</blink><details><summary>T</summary>B</details>')).toEqual([
      { t: 'p', html: 'A' },
      { t: 'fold', title: 'T', body: 'B' },
    ]);
  });
});

describe('vùng soạn liền mạch: sửa xuyên khối (ý kiến dùng thử 17/11/2026)', () => {
  const doc = [
    { t: 'h1', html: 'Tiêu đề' },
    { t: 'p', html: 'Đoạn một' },
    { t: 'hr' },
    { t: 'p', html: 'Đoạn hai' },
    { t: 'p', html: 'Đoạn ba' },
  ] as const;

  it('xóa vùng bôi từ giữa khối 1 tới giữa khối 3: gộp thành một khối loại của khối đầu', () => {
    const out = replaceAcross([...doc], 0, 3, 'Tiêu', '', ' hai');
    expect(out).toEqual([
      { t: 'h1', html: 'Tiêu hai' },
      { t: 'p', html: 'Đoạn ba' },
    ]);
  });

  it('gõ đè: chữ mới nằm giữa phần trước và phần sau (chữ thường lưu nguyên, như dữ liệu cũ)', () => {
    const out = replaceAcross([...doc], 1, 4, 'Đoạn ', 'a<b', 'ba');
    expect(out[1]).toEqual({ t: 'p', html: 'Đoạn a<bba' });
    expect(out).toHaveLength(2);
  });

  it('khối đầu là danh sách: kết quả vẫn là danh sách, tách theo dòng', () => {
    const out = replaceAcross(
      [
        { t: 'ul', items: ['a', 'b'] },
        { t: 'p', html: 'c' },
      ],
      0,
      1,
      'a\nb',
      '',
      '!',
    );
    expect(out).toEqual([{ t: 'ul', items: ['a', 'b!'] }]);
  });

  it('khối đầu là media: không đổi', () => {
    const blocks = [...doc];
    expect(replaceAcross(blocks, 2, 3, '', '', '')).toBe(blocks);
  });

  it('Enter trên vùng bôi xuyên khối: khối đầu giữ phần trước, phần sau thành đoạn mới', () => {
    const out = splitAcross([...doc], 1, 4, 'Đoạn ', 'ba');
    expect(out).toEqual([
      { t: 'h1', html: 'Tiêu đề' },
      { t: 'p', html: 'Đoạn ' },
      { t: 'p', html: 'ba' },
    ]);
  });

  it('Delete ở cuối khối: gộp khối chữ sau vào; khối sau là media thì không gộp', () => {
    expect(mergeForward([...doc], 3)).toEqual([
      { t: 'h1', html: 'Tiêu đề' },
      { t: 'p', html: 'Đoạn một' },
      { t: 'hr' },
      { t: 'p', html: 'Đoạn haiĐoạn ba' },
    ]);
    expect(mergeForward([...doc], 1)).toBeNull();
    expect(mergeForward([...doc], 4)).toBeNull();
  });
});
