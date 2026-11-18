// Kiểm quy trình làm việc: tệp trạng thái đủ ngắn, khớp phiên bản với package.json,
// và có sinceRev để bước mở phiên so rev của doc đợt dùng thử.
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const statusPath = join(root, 'docs', 'TRANG-THAI.md');
const status = readFileSync(statusPath, 'utf8');
const pkgVersion = (
  JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { version: string }
).version;

describe('tệp trạng thái mở phiên', () => {
  it('giữ dưới 6 KB để mở phiên không tốn nhiều token', () => {
    expect(statSync(statusPath).size).toBeLessThan(6144);
  });

  it('phiên bản ghi trong tệp khớp package.json', () => {
    const m = status.match(/\*\*Phiên bản app:\*\*\s*`([^`]+)`/);
    expect(m, 'thiếu dòng "Phiên bản app"').not.toBeNull();
    expect(m![1]).toBe(pkgVersion);
  });

  it('có sinceRev là số nguyên', () => {
    const m = status.match(/sinceRev:\s*(\d+)/);
    expect(m, 'thiếu sinceRev').not.toBeNull();
  });

  it('nhật ký chi tiết đã chuyển sang kho lưu trữ, mục lục không chứa lịch sử', () => {
    const index = readFileSync(join(root, 'docs', 'NHAT-KY.md'), 'utf8');
    expect(index.length).toBeLessThan(4096);
    expect(statSync(join(root, 'docs', 'nhat-ky', 'LICH-SU.md')).size).toBeGreaterThan(0);
  });
});
