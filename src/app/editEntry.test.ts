import { describe, expect, it } from 'vitest';
import { editHash, leftEditing } from './editEntry';

describe('rời nơi sửa', () => {
  it('rời màn sửa hoặc trình soạn thì trả mã mục', () => {
    expect(leftEditing(editHash('li_1'), '#/kho/cua-toi')).toBe('li_1');
    expect(leftEditing('#/c/c_1', '#/kho')).toBe('c_1');
    expect(leftEditing('#/play/c_1', '#/kho')).toBe('c_1');
  });
  it('chuyển giữa soạn và dạy cùng bài, hoặc không ở nơi sửa thì không', () => {
    expect(leftEditing('#/c/c_1', '#/play/c_1')).toBeNull();
    expect(leftEditing('#/thu-vien/li_1', '#/kho')).toBeNull();
    expect(leftEditing('#/kho', '#/c/c_1')).toBeNull();
  });
});
