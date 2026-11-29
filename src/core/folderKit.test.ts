import { describe, expect, it } from 'vitest';
import {
  FOLDER_MAX_COUNT,
  checkPlace,
  childFolders,
  cleanFolderName,
  folderDepth,
  folderHeight,
  folderPath,
  folderTree,
  pathLabel,
  placeTargets,
  type FolderNode,
} from './folderKit';

const f = (id: string, parent: string | null, name = id, pos = 0): FolderNode => ({
  id,
  parent,
  name,
  pos,
});
const tree = [
  f('a', null, 'Unit 3'),
  f('b', 'a', 'Reading'),
  f('c', 'b', 'Bài 1'),
  f('z', null, 'Khác'),
];
const code = (r: ReturnType<typeof checkPlace>) => (r.ok ? 'ok' : r.code);

describe('folderKit', () => {
  it('tên sạch', () => {
    expect(cleanFolderName('  Unit   3 ')).toBe('Unit 3');
    expect(cleanFolderName('')).toBeNull();
    expect(cleanFolderName('a/b')).toBeNull();
    expect(cleanFolderName('x'.repeat(61))).toBeNull();
    expect(cleanFolderName('x'.repeat(60))).toHaveLength(60);
    expect(cleanFolderName(5)).toBeNull();
  });

  it('đường, độ sâu, chiều cao, cây con', () => {
    expect(folderPath(tree, 'c').map((x) => x.id)).toEqual(['a', 'b', 'c']);
    expect(folderPath(tree, null)).toEqual([]);
    expect(folderDepth(tree, 'c')).toBe(3);
    expect(folderHeight(tree, 'a')).toBe(3);
    expect(folderHeight(tree, 'z')).toBe(1);
    expect(folderTree(tree, 'a').sort()).toEqual(['a', 'b', 'c']);
    expect(pathLabel(tree, 'b')).toBe('Unit 3 › Reading');
    expect(pathLabel(tree, null)).toBe('');
  });

  it('thoát khi dữ liệu có vòng', () => {
    const loop = [f('x', 'y'), f('y', 'x')];
    expect(folderPath(loop, 'x').length).toBeLessThanOrEqual(2);
    expect(folderHeight(loop, 'x')).toBeLessThanOrEqual(3);
    expect(folderTree(loop, 'x').length).toBeLessThanOrEqual(2);
  });

  it('sắp thư mục con theo pos rồi tên', () => {
    const l = [f('1', null, 'B', 1), f('2', null, 'A', 1), f('3', null, 'Z', 0)];
    expect(childFolders(l, null).map((x) => x.id)).toEqual(['3', '2', '1']);
  });

  it('tạo: tối đa 3 cấp, không trùng tên cùng cấp (không phân biệt hoa thường)', () => {
    expect(code(checkPlace(tree, 'c', 'D'))).toBe('depth');
    expect(code(checkPlace(tree, 'b', 'Bài 2'))).toBe('ok');
    expect(code(checkPlace(tree, null, 'unit 3'))).toBe('name');
    expect(code(checkPlace(tree, 'nope', 'x'))).toBe('parent');
  });

  it('tạo: tối đa số thư mục', () => {
    const many = Array.from({ length: FOLDER_MAX_COUNT }, (_, i) => f(`f${i}`, null, `T${i}`));
    expect(code(checkPlace(many, null, 'Mới'))).toBe('count');
  });

  it('dời: không vòng, cây con vẫn trong 3 cấp, tên không trùng', () => {
    expect(code(checkPlace(tree, 'c', 'Unit 3', 'a'))).toBe('cycle');
    expect(code(checkPlace(tree, 'a', 'Unit 3', 'a'))).toBe('cycle');
    // dời "Unit 3" (cao 3) vào "Khác" (sâu 1) thành 4 cấp
    expect(code(checkPlace(tree, 'z', 'Unit 3', 'a'))).toBe('depth');
    // dời "Bài 1" lên gốc
    expect(code(checkPlace(tree, null, 'Bài 1', 'c'))).toBe('ok');
    // dời "Reading" (cao 2) vào "Khác": 1 + 2 = 3
    expect(code(checkPlace(tree, 'z', 'Reading', 'b'))).toBe('ok');
    // đổi tên thành tên anh em
    const sib = [...tree, f('s', 'a', 'Reading2')];
    expect(code(checkPlace(sib, 'a', 'reading2', 'b'))).toBe('name');
  });

  it('đích hợp lệ khi dời', () => {
    expect(placeTargets(tree, 'c')).toEqual([null, 'a', 'z']);
    expect(placeTargets(tree, 'a')).toEqual([]);
    expect(placeTargets(tree, 'nope')).toEqual([]);
  });
});
