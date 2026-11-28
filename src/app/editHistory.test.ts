import { describe, expect, it } from 'vitest';
import { MERGE_MS, rebase, record, redo, startHistory, undo, type History } from './editHistory';

interface D {
  title: string;
  lines: { html: string; cc?: number[] }[];
  cues: { id: string; t: number }[];
}
const first: D = {
  title: 'a',
  lines: [{ html: 'một hai' }],
  cues: [
    { id: 'c1', t: 1 },
    { id: 'c2', t: 3 },
  ],
};
const run = (steps: [number, (d: D) => D][]) =>
  steps.reduce<History<D>>((h, [at, f]) => record(h, f(h.present), at), startHistory(first));
const title = (t: string) => (d: D) => ({ ...d, title: t });

describe('Hoàn tác ở màn sửa', () => {
  it('gõ liên tục một chỗ là một bước, ngừng lâu thì thành bước mới', () => {
    const h = run([
      [0, title('ab')],
      [100, title('abc')],
      [100 + MERGE_MS, title('abcd')],
    ]);
    expect(h.past.map((d) => d.title)).toEqual(['a', 'abc']);
    expect(undo(undo(h)).present).toEqual(first);
  });

  it('thêm, xóa luôn là bước riêng; nội dung không đổi thì không tạo bước', () => {
    const h = run([
      [0, (d) => ({ ...d, cues: d.cues.slice(1) })],
      [10, (d) => ({ ...d, cues: [] })],
      [20, (d) => ({ ...d })],
    ]);
    expect(h.past).toHaveLength(2);
    expect(undo(h).present.cues).toEqual([{ id: 'c2', t: 3 }]);
  });

  it('kéo một mốc qua mốc khác vẫn là một bước', () => {
    const move = (t: number) => (d: D) => ({
      ...d,
      cues: d.cues.map((c) => (c.id === 'c1' ? { ...c, t } : c)).sort((a, b) => a.t - b.t),
    });
    expect(
      run([
        [0, move(2)],
        [50, move(4)],
        [90, move(5)],
      ]).past,
    ).toHaveLength(1);
  });

  it('chữ phụ đề gộp một bước, chỉ đổi chỗ ngắt thì tách bước', () => {
    const line = (html: string, cc: number[]) => (d: D) => ({ ...d, lines: [{ html, cc }] });
    const h = run([
      [0, line('một haii', [])],
      [50, line('một haii b', [1])],
      [90, line('một haii b', [2])],
      [95, line('một haii b', [1])],
    ]);
    expect(h.past).toHaveLength(3);
  });

  it('làm lại; đổi mới thì bỏ đường làm lại; đọc lại bản lưu giữ hoặc bỏ các bước', () => {
    const h = run([[0, title('b')]]);
    expect(redo(undo(h)).present.title).toBe('b');
    expect(record(undo(h), title('c')(first), 9).future).toEqual([]);
    expect(rebase(h, { ...first }, true).past).toHaveLength(1);
    expect(rebase(h, { ...first }, false).past).toHaveLength(0);
  });
});
