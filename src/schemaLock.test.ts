// Mốc 9 đợt 3 (DE-XUAT-KE-HOACH-MOC-9.md mục 2, 3): ổn định cấu trúc đối tượng. Schema course và
// FORMAT_VERSION bị khóa bằng docs/schema/khoa-schema.json; đổi cấu trúc mà chưa cập nhật khóa và
// chưa ghi nhật ký thì kiểm đỏ.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FORMAT_VERSION } from './core/types';

const root = process.cwd();
const read = (...p: string[]) => readFileSync(join(root, ...p), 'utf8');
const lock = JSON.parse(read('docs', 'schema', 'khoa-schema.json')) as {
  formatVersion: number;
  sha256: string;
};
const schemaText = read('docs', 'schema', 'course.schema.json');
// Băm bản JSON chuẩn hóa: không phụ thuộc khoảng trắng hay kiểu xuống dòng (CRLF trên Windows).
const hash = createHash('sha256')
  .update(JSON.stringify(JSON.parse(schemaText)))
  .digest('hex');

describe('khóa cấu trúc dữ liệu (mốc 9)', () => {
  it('course.schema.json không đổi so với khóa', () => {
    expect(
      hash,
      'schema đã đổi: tăng formatVersion, viết hàm chuyển, ghi LICH-SU.md rồi cập nhật docs/schema/khoa-schema.json',
    ).toBe(lock.sha256);
  });

  it('FORMAT_VERSION và schema khớp khóa', () => {
    expect(FORMAT_VERSION).toBe(lock.formatVersion);
    expect(
      (JSON.parse(schemaText) as { properties: { formatVersion: { const: number } } }).properties
        .formatVersion.const,
    ).toBe(lock.formatVersion);
  });

  it('nhật ký có ghi formatVersion đang khóa', () => {
    expect(read('docs', 'nhat-ky', 'LICH-SU.md')).toContain(
      `formatVersion\` ${lock.formatVersion}`,
    );
  });
});
