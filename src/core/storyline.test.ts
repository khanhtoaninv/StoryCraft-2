// Mốc 11 đợt 7: tìm tệp khởi chạy của bài Storyline (SPEC §16c), chuẩn hóa đường trong zip, kiểu tệp.
import { describe, expect, it } from 'vitest';
import { cleanPath, findEntry, htmlPaths, mimeOf } from './storyline';

describe('bài Storyline', () => {
  it('ưu tiên story.html, rồi index_lms.html, rồi index.html; nông nhất trước', () => {
    expect(findEntry(['bai/index.html', 'bai/index_lms.html', 'bai/story.html'])).toBe(
      'bai/story.html',
    );
    expect(findEntry(['index_lms.html', 'index.html'])).toBe('index_lms.html');
    expect(findEntry(['index.html', 'lib/story.html'])).toBe('index.html');
    expect(findEntry(['Bai/Story.HTML'])).toBe('Bai/Story.HTML');
  });
  it('index.htm là tên chuẩn thấp nhất; gói chỉ có một tệp HTML thì dùng tệp đó', () => {
    expect(findEntry(['index.htm', 'a.js'])).toBe('index.htm');
    expect(findEntry(['index.html', 'index.htm'])).toBe('index.html');
    expect(findEntry(['a/khac.html', 'b.js'])).toBe('a/khac.html');
    expect(htmlPaths(['x/a.HTML', 'b.htm', 'c.js', '__MACOSX/d.html'])).toEqual([
      'x/a.HTML',
      'b.htm',
    ]);
  });
  it('nhiều tệp HTML không có tên chuẩn thì null (người tải chọn); bỏ tệp rác của macOS', () => {
    expect(findEntry(['a/khac.html', 'a/nua.html', 'b.js'])).toBeNull();
    expect(findEntry(['__MACOSX/bai/story.html'])).toBeNull();
    expect(findEntry([])).toBeNull();
  });
  it('đường lạ (.., thư mục, rỗng) bị bỏ; dấu \\ đổi thành /', () => {
    expect(cleanPath('./a/b.js')).toBe('a/b.js');
    expect(cleanPath('/a/b.js')).toBe('a/b.js');
    expect(cleanPath('a\\b.js')).toBe('a/b.js');
    expect(cleanPath('a/../b.js')).toBeNull();
    expect(cleanPath('a/')).toBeNull();
    expect(cleanPath('a//b')).toBeNull();
    expect(cleanPath('x/.DS_Store')).toBeNull();
  });
  it('kiểu tệp theo đuôi', () => {
    expect(mimeOf('story.html')).toMatch(/^text\/html/);
    expect(mimeOf('a/b.JS')).toMatch(/javascript/);
    expect(mimeOf('x.mp4')).toBe('video/mp4');
    expect(mimeOf('khong-duoi')).toBe('application/octet-stream');
  });
});
