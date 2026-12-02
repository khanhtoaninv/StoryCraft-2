import { describe, expect, it } from 'vitest';
import {
  checkDraftData,
  filesOf,
  isWebKind,
  isWebUrl,
  KEEP_FILE_MS,
  livePrev,
  nextPrev,
  usesDraft,
} from './draftKit';

const h = (c: string) => c.repeat(64);
const f = (c: string) => ({ hash: h(c), mime: 'audio/mpeg' });

describe('bản đang sửa', () => {
  it('nhận câu chưa đủ, giữ câu chưa chọn đáp án đúng là chưa chọn', () => {
    const quiz = [
      { id: 'q1', q: '', options: ['a', '', '', ''], answer: -1 },
      { id: 'q2', q: 'Hai?', options: ['a', 'b'], answer: [] },
    ];
    const r = checkDraftData('audio', { v: 1, qtype: 'one', quiz });
    expect(r.ok && r.value.quiz?.map((q) => q.answer)).toEqual([-1, []]);
  });
  it('vẫn từ chối dữ liệu sai dạng và loại chưa chuyển', () => {
    expect(checkDraftData('audio', { v: 2 }).ok).toBe(false);
    expect(checkDraftData('audio', { v: 1, quiz: [{ id: 'sai id' }] }).ok).toBe(false);
    expect(checkDraftData('reading', { v: 1 }).ok).toBe(false);
  });
  it('Video: nhận câu chưa đủ; ảnh bìa của bản đang sửa vẫn được tính là tệp đang dùng', () => {
    const cover = { hash: h('c'), name: 'bia.png', mime: 'image/png', size: 1 };
    const data = {
      v: 1,
      cover,
      cues: [{ id: 'c1', t: 2 }],
      quiz: [{ id: 'q1', q: '', options: ['a', ''], answer: [], cue: 'c1' }],
    };
    const r = checkDraftData('video', data);
    expect(r.ok && r.value).toMatchObject({ quiz: [{ cue: 'c1', answer: [] }] });
    const list = filesOf('video', JSON.stringify(f('a')), JSON.stringify(data));
    expect(list.map((x) => x.hash)).toEqual([h('a'), h('c')]);
  });
  it('tệp của một bản: tệp chính và ảnh', () => {
    const image = { hash: h('b'), name: 'a.png', mime: 'image/png', size: 1 };
    const list = filesOf('audio', JSON.stringify(f('a')), JSON.stringify({ v: 1, image }));
    expect(list.map((x) => x.hash)).toEqual([h('a'), h('b')]);
    expect(filesOf('link', null, null)).toEqual([]);
  });
  it('Link, HTML chuyển sang bản đang sửa; tệp của gói HTML được tính', () => {
    expect(usesDraft('link') && usesDraft('storyline')).toBe(true);
    expect(isWebKind('link') && isWebKind('storyline') && !isWebKind('audio')).toBe(true);
    // Phần tương tác của hai loại này không đi qua `checkDraftData` (chỉ có tên, địa chỉ, gói).
    expect(checkDraftData('link', { v: 1 }).ok).toBe(false);
    const pack = {
      'index.html': { hash: h('a'), mime: 'text/html', size: 1 },
      'css/a.css': { hash: h('b'), mime: 'text/css', size: 1 },
      'copy.html': { hash: h('a'), mime: 'text/html', size: 1 },
    };
    expect(filesOf('storyline', JSON.stringify(pack), null).map((x) => x.hash)).toEqual([
      h('a'),
      h('b'),
    ]);
    // HTML nguồn link không có tệp.
    expect(filesOf('storyline', null, null)).toEqual([]);
  });
  it('địa chỉ trang web hợp lệ', () => {
    expect(isWebUrl('https://example.com/a?b=1')).toBe(true);
    expect(isWebUrl(' http://x.vn ')).toBe(true);
    for (const bad of ['', 'example.com', 'ftp://x.vn', 'https://a b', 'javascript:alert(1)'])
      expect(isWebUrl(bad)).toBe(false);
  });
});

describe('tệp cũ giữ 24 giờ', () => {
  it('tệp bị thay còn đọc được tới hạn', () => {
    const raw = nextPrev(null, [f('a')], [f('b')], 1000);
    expect(livePrev(raw, 1000 + KEEP_FILE_MS - 1).map((x) => x.hash)).toEqual([h('a')]);
    expect(livePrev(raw, 1000 + KEEP_FILE_MS)).toEqual([]);
  });
  it('dùng lại tệp cũ thì rời danh sách; không đổi tệp thì giữ hạn cũ', () => {
    const raw = nextPrev(null, [f('a')], [f('b')], 1000);
    const back = nextPrev(raw, [f('b')], [f('a')], 2000);
    expect(back).toContain(h('b'));
    expect(back).not.toContain(h('a'));
    expect(livePrev(nextPrev(raw, [f('b')], [f('b')], 2000), 2000)[0].until).toBe(
      1000 + KEEP_FILE_MS,
    );
    expect(nextPrev(raw, [f('b')], [f('b')], 1000 + KEEP_FILE_MS)).toBeNull();
  });
});
