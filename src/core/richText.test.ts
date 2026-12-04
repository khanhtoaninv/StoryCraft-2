// Lọc HTML của Lesson Plan.
import { describe, expect, it } from 'vitest';
import { cleanHtml, isEmptyRich, plainText, safeUrl, textToHtml } from './richText';

describe('lọc Lesson Plan', () => {
  it('giữ định dạng cho phép, bỏ thẻ và thuộc tính lạ', () => {
    expect(cleanHtml('<h3 onclick="x()">Mở đầu</h3><p style="a"><b>Đậm</b> <u>gạch</u></p>')).toBe(
      '<h3>Mở đầu</h3><p><b>Đậm</b> <u>gạch</u></p>',
    );
    expect(cleanHtml('<ul><li><mark>một</mark></ul>')).toBe('<ul><li><mark>một</mark></li></ul>');
  });
  it('bỏ mã chạy được và link nguy hiểm', () => {
    expect(cleanHtml('a<script>alert(1)</script>b')).toBe('ab');
    expect(cleanHtml('<a href="javascript:alert(1)">x</a>')).toBe('<a>x</a>');
    expect(cleanHtml('<a href="&#106;avascript:alert(1)">x</a>')).toBe('<a>x</a>');
    expect(cleanHtml('<img src=x onerror=alert(1)>')).toBe('');
    expect(cleanHtml('<img src="data:image/png;base64,AA">')).toBe('');
    expect(cleanHtml('<<img src="https://a.vn/1.png" onerror="x">')).toBe(
      '&lt;<span class="pimg" data-frame="1" data-h="280" data-z="100" data-x="50" data-y="50" style="--h:280px;--s:1;--x:50%;--y:50%" contenteditable="false"><img src="https://a.vn/1.png" alt=""></span>',
    );
    expect(safeUrl('/api/v1/../x')).toBeNull();
    expect(safeUrl('//evil.example')).toBeNull();
  });
  it('giữ ảnh, audio, video, thẻ nhắc tên', () => {
    expect(cleanHtml('<audio src="/api/v1/schools/s/classes/c/files/f/raw"></audio>')).toBe(
      '<audio src="/api/v1/schools/s/classes/c/files/f/raw" controls preload="metadata"></audio>',
    );
    expect(cleanHtml('<span class="x" data-student="st_1">@An</span>')).toBe(
      '<span class="mention" data-student="st_1" contenteditable="false">@An</span>',
    );
  });
  it('ảnh vào khung: ảnh lẻ lấy khung mặc định, khung giữ số đã kiểm, khung rỗng bị bỏ', () => {
    const frame =
      '<span data-frame="1" data-h="9999" data-z="250" data-x="-5" data-y="abc" style="x:y"><img src="https://a.vn/1.png"></span>';
    expect(cleanHtml(frame)).toBe(
      '<span class="pimg" data-frame="1" data-h="900" data-z="250" data-x="0" data-y="50" style="--h:900px;--s:2.5;--x:0%;--y:50%" contenteditable="false"><img src="https://a.vn/1.png" alt=""></span>',
    );
    expect(cleanHtml('<p>a</p><span data-frame="1"></span>')).toBe('<p>a</p>');
  });
  it('giữ thẻ giáo viên và thẻ ngày, bỏ ngày sai', () => {
    expect(cleanHtml('<span data-teacher="gv_1">Cô Lan</span>')).toBe(
      '<span class="mention mention--t" data-teacher="gv_1" contenteditable="false">Cô Lan</span>',
    );
    expect(cleanHtml('<span data-date="2026-12-04">04/12/2026</span>')).toBe(
      '<span class="mention mention--d" data-date="2026-12-04" contenteditable="false">04/12/2026</span>',
    );
    expect(cleanHtml('<span data-date="2026-13-40">x</span>')).toBe('<span>x</span>');
  });
  it('giữ tiêu đề H1–H3, gạch chân và chữ màu của ô Nội dung buổi học', () => {
    const html =
      '<h1>A</h1><h2>B</h2><h3>C</h3><p><u>d</u><span data-c="2" style="x:y">e</span><span data-c="9">f</span></p>';
    expect(cleanHtml(html)).toBe(
      '<h1>A</h1><h2>B</h2><h3>C</h3><p><u>d</u><span data-c="2">e</span><span>f</span></p>',
    );
  });
  it('đổi chữ thường và đọc chữ', () => {
    expect(textToHtml('In <phiếu>\n10 tờ')).toBe('<p>In &lt;phiếu&gt;<br>10 tờ</p>');
    expect(plainText('<p>Một</p><ul><li>Hai</li></ul>')).toBe('Một\nHai');
    expect(isEmptyRich('<p><br></p>')).toBe(true);
    expect(isEmptyRich('<img src="https://a.vn/1.png" alt="">')).toBe(false);
  });
});
