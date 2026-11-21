// Mốc 10 đợt 12 (SPEC §8.9): ô lệnh nhanh Ctrl K tìm lệnh, nơi, mẫu; bỏ dấu, xếp theo nhóm rồi điểm.
import { describe, expect, it } from 'vitest';
import { rankItems, scoreItem, type CmdItem } from './cmdkLogic';

const it_ = (group: CmdItem['group'], label: string, hint?: string): CmdItem => ({
  id: `${group}:${label}`,
  group,
  label,
  hint,
  run: () => {},
});

describe('ô lệnh nhanh Ctrl K', () => {
  it('không phân biệt hoa thường, dấu; mọi từ phải khớp', () => {
    expect(scoreItem({ label: 'Chèn Hình' }, 'chen hinh')).toBeGreaterThan(0);
    expect(scoreItem({ label: 'Thêm Task' }, 'task them')).toBeGreaterThan(0);
    expect(scoreItem({ label: 'Thêm Task' }, 'slide')).toBe(0);
    expect(scoreItem({ label: 'Elephants', hint: 'Task' }, 'task')).toBeGreaterThan(0);
  });
  it('xếp theo nhóm Lệnh, Nơi, Mẫu; trong nhóm khớp đầu nhãn đứng trước', () => {
    const items = [
      it_('Mẫu', 'Reading'),
      it_('Nơi', 'Bài đọc', 'Task'),
      it_('Lệnh', 'Mở bài đọc'),
      it_('Lệnh', 'Đọc lướt'),
    ];
    expect(rankItems(items, 'doc').map((x) => x.label)).toEqual([
      'Đọc lướt',
      'Mở bài đọc',
      'Bài đọc',
    ]);
    expect(rankItems(items, '').map((x) => x.group)).toEqual(['Lệnh', 'Lệnh', 'Nơi', 'Mẫu']);
  });
  it('mỗi nhóm tối đa perGroup mục', () => {
    const many = Array.from({ length: 20 }, (_, i) => it_('Nơi', `Slide ${i + 1}`));
    expect(rankItems(many, 'slide', 8)).toHaveLength(8);
  });
});
