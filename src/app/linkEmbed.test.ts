import { describe, expect, it } from 'vitest';
import { youtubeEmbed } from './linkEmbed';

const E = 'https://www.youtube-nocookie.com/embed/';

describe('youtubeEmbed', () => {
  it('đổi đường xem thường, rút gọn, shorts, embed', () => {
    expect(youtubeEmbed('https://www.youtube.com/watch?v=abcDEF12345')).toBe(
      `${E}abcDEF12345?rel=0`,
    );
    expect(youtubeEmbed('https://youtu.be/abcDEF12345')).toBe(`${E}abcDEF12345?rel=0`);
    expect(youtubeEmbed('https://m.youtube.com/shorts/abcDEF12345')).toBe(`${E}abcDEF12345?rel=0`);
    expect(youtubeEmbed('https://www.youtube.com/embed/abcDEF12345')).toBe(`${E}abcDEF12345?rel=0`);
  });

  it('giữ thời điểm bắt đầu', () => {
    expect(youtubeEmbed('https://youtu.be/abcDEF12345?t=90')).toContain('start=90');
    expect(youtubeEmbed('https://www.youtube.com/watch?v=abcDEF12345&t=1m30s')).toContain(
      'start=90',
    );
  });

  it('không phải YouTube thì trả null', () => {
    expect(youtubeEmbed('https://example.com/watch?v=abcDEF12345')).toBeNull();
    expect(youtubeEmbed('https://www.youtube.com/watch')).toBeNull();
    expect(youtubeEmbed('https://evil.com/?u=https://youtu.be/abcDEF12345')).toBeNull();
    expect(youtubeEmbed('javascript:alert(1)')).toBeNull();
    expect(youtubeEmbed(null)).toBeNull();
    expect(youtubeEmbed('không phải đường dẫn')).toBeNull();
  });
});
