// Lọc HTML của ô Nội dung: chỉ giữ thẻ cho phép và liên kết an toàn.
import { describe, expect, it } from 'vitest';
import { cleanHtml, htmlEmpty, htmlText, textToHtml } from './richHtml';

describe('richHtml', () => {
  it('giữ đậm, nghiêng, gạch chân, gạch đầu dòng; strong, em đổi về b, i', () => {
    expect(cleanHtml('<p><strong>a</strong> <em>b</em> <u>c</u></p><ul><li>d</li></ul>')).toBe(
      '<p><b>a</b> <i>b</i> <u>c</u></p><ul><li>d</li></ul>',
    );
  });

  it('bỏ script, thuộc tính, thẻ lạ nhưng giữ chữ', () => {
    expect(
      cleanHtml('<p onclick="x()" style="a:b">hi<script>alert(1)</script><img src=x>!</p>'),
    ).toBe('<p>hi!</p>');
    expect(cleanHtml('<span>chữ</span>')).toBe('chữ');
  });

  it('liên kết chỉ nhận http, https, mailto; thêm rel an toàn', () => {
    expect(cleanHtml('<a href="https://a.vn/x?y=1&z=2">l</a>')).toBe(
      '<a href="https://a.vn/x?y=1&amp;z=2" target="_blank" rel="noopener noreferrer">l</a>',
    );
    expect(cleanHtml('<a href="javascript:alert(1)">l</a>')).toBe('l');
  });

  it('đóng thẻ còn mở, mã hóa dấu < lạc, chữ thuần', () => {
    expect(cleanHtml('<b>a')).toBe('<b>a</b>');
    expect(cleanHtml('1 < 2 & 3')).toBe('1 &lt; 2 &amp; 3');
    expect(htmlText('<p>a</p><ul><li>b</li></ul>')).toBe('a\nb');
  });

  it('trống và đổi chữ thường sang đoạn', () => {
    expect(htmlEmpty('<p></p><br>')).toBe(true);
    expect(htmlEmpty(undefined)).toBe(true);
    expect(htmlEmpty('<p>a</p>')).toBe(false);
    expect(textToHtml('a\n\nb <c>')).toBe('<p>a</p><p>b &lt;c&gt;</p>');
  });
});
