// Kiểm của đồng bộ 10 (17/11/2026): chuyển dữ liệu bản 6 → 7, bộ màu, luật màu nút Audio, link nhúng.
import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME, speakerColors } from '../lecture/theme';
import { embedHref } from '../lecture/LinkView';
import { linkKind, wikiApiUrl } from '../lecture/linkRead';
import { lookVars } from '../lecture/card/model';
import { ownStyle, resolveStyle } from '../lecture/style';
import { contrastOf } from './autoColor';
import { taskRootBox } from './courseOps';
import { imageFromV6, migrateCourse } from './migrate';
import { PALETTES, paletteTokens, seedFromPrimary } from './palette';
import type { Obj } from './types';

const FRAME = { ratio: '16:9' as const, w: 1920, h: 1080 };

describe('Hình bản 6 → 7', () => {
  it('bỏ kind / shape; màu đặc thành màu nền riêng của khối; ảnh mẫu thành khối màu nền', () => {
    const o = imageFromV6({
      id: 'a',
      type: 'image',
      img: {
        ratio: '1:1',
        items: [
          { kind: 'color', color: '#FF0000', shape: 'circle' },
          { kind: 'image', src: 'asset:x', crop: { x: 1, y: 2, zoom: 1 } },
          { kind: 'sample' },
          { kind: 'color', color: '#00FF00' },
        ],
      },
    }) as unknown as Obj;
    expect(o.img?.shape).toBe('circle');
    expect(o.style?.fill).toBe('#FF0000');
    expect(o.img?.items?.[1]).toEqual({ src: 'asset:x', crop: { x: 1, y: 2, zoom: 1 } });
    expect(o.img?.items?.[2]).toEqual({});
    expect(o.looks?.[3]).toEqual({ fill: '#00FF00' });
    for (const it of o.img?.items ?? []) {
      expect(it).not.toHaveProperty('kind');
      expect(it).not.toHaveProperty('shape');
    }
  });

  it('migrateCourse nâng lên bản 7 và dời Block gốc của Task vào trong lề 20', () => {
    const lessonBox = { x: 140, y: 30, w: 1640, h: 1020 };
    const data = {
      formatVersion: 6,
      frame: FRAME,
      scenes: [
        {
          id: 's',
          name: 's',
          slides: [
            {
              id: 'sl',
              layers: [
                { id: 'L', kind: 'lesson', box: lessonBox, objects: [] },
                {
                  id: 'T',
                  kind: 'task',
                  parent: 'L',
                  objects: [{ id: 'r', type: 'block', x: 140, y: 118, w: 1640, h: 932 }],
                },
              ],
            },
          ],
        },
      ],
    };
    const out = migrateCourse(data) as typeof data;
    expect(out.formatVersion).toBe(13);
    const root = out.scenes[0].slides[0].layers[1].objects[0];
    expect(root).toMatchObject(taskRootBox(lessonBox, FRAME));
    expect(root).toMatchObject({ x: 160, y: 50, w: 1600, h: 980 });
  });
});

describe('Kiểu riêng từng khối', () => {
  it('khối n = style chung đè bởi looks[n]', () => {
    const o = {
      id: 'i',
      type: 'image',
      name: 'h',
      x: 0,
      y: 0,
      w: 400,
      h: 300,
      style: { fill: '#112233', radius: 8 },
      looks: [null, { fill: '#445566' }],
      img: { items: [{}, {}] },
    } as Obj;
    expect(ownStyle(o, 0)?.fill).toBe('#112233');
    expect(ownStyle(o, 1)).toMatchObject({ fill: '#445566', radius: 8 });
    expect(resolveStyle(o, DEFAULT_THEME, FRAME, 1).fill).toBe('#445566');
  });
});

describe('Bộ màu chủ đạo', () => {
  const pairs: [string, string][] = [
    ['ink', 'paper'],
    ['ink', 'card'],
    ['muted', 'paper'],
    ['onPrimary', 'primary'],
    ['onSecondary', 'secondary'],
    ['onAccent', 'accent'],
    ['onReward', 'reward'],
    ['onSuccess', 'success'],
    ['onDanger', 'danger'],
  ];
  const seeds = [
    ...PALETTES.map((p) => p.seed),
    seedFromPrimary('#FFE600'),
    seedFromPrimary('#00FFAA'),
  ];
  it.each(seeds)('mọi cặp chữ / nền đạt 4,5 : 1 (%o)', (seed) => {
    const t = paletteTokens(seed);
    for (const [fg, bg] of pairs) expect(contrastOf(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
  });
});

describe('Màu nút Audio theo khối', () => {
  it('khối có màu nền: nền nút = màu khối, icon tương phản ≥ 4,5 : 1; đang phát thì đảo màu', () => {
    for (const fill of ['#FFFFFF', '#1E293B', '#FDE68A', '#2563EB', '#C73030']) {
      const sc = speakerColors(DEFAULT_THEME, fill, false);
      expect(sc.bg).toBe(fill);
      expect(contrastOf(sc.fg, sc.bg)).toBeGreaterThanOrEqual(4.5);
      const on = speakerColors(DEFAULT_THEME, fill, true);
      expect(on.bg).toBe(sc.fg);
      expect(on.fg).toBe(sc.bg);
    }
  });
  it('thanh hover: màu điều khiển tách khỏi nền thẻ ≥ 3 : 1', () => {
    for (const fill of [null, '#FFFFFF', '#FDE68A', '#1E293B']) {
      const sc = speakerColors(DEFAULT_THEME, fill, false);
      expect(contrastOf(sc.ctl, DEFAULT_THEME.tokens.color.card)).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('Link nhúng', () => {
  it('đổi YouTube / Google sang dạng nhúng, trang khác giữ nguyên', () => {
    expect(embedHref('https://www.youtube.com/watch?v=abc123')).toBe(
      'https://www.youtube.com/embed/abc123',
    );
    expect(embedHref('https://youtu.be/xyz')).toBe('https://www.youtube.com/embed/xyz');
    expect(embedHref('https://docs.google.com/document/d/ID1/edit?usp=sharing')).toBe(
      'https://docs.google.com/document/d/ID1/preview',
    );
    expect(embedHref('https://drive.google.com/file/d/F9/view')).toBe(
      'https://drive.google.com/file/d/F9/preview',
    );
    expect(embedHref('https://example.com/a')).toBe('https://example.com/a');
    // Ý kiến dùng thử 17/11/2026: thêm các dịch vụ có địa chỉ nhúng chính thức.
    expect(embedHref('https://vimeo.com/123456789')).toBe(
      'https://player.vimeo.com/video/123456789',
    );
    expect(embedHref('https://www.loom.com/share/abc123def')).toBe(
      'https://www.loom.com/embed/abc123def',
    );
    expect(embedHref('https://open.spotify.com/track/xyz')).toBe(
      'https://open.spotify.com/embed/track/xyz',
    );
    expect(embedHref('https://docs.google.com/forms/d/e/FORMID/viewform')).toBe(
      'https://docs.google.com/forms/d/e/FORMID/viewform?embedded=true',
    );
    expect(embedHref('https://www.google.com/maps?q=Hanoi')).toBe(
      'https://maps.google.com/maps?q=Hanoi&output=embed',
    );
  });
});

describe('Quiz Card “Không nền” (0.7.22, việc 14)', () => {
  it('có nền đáp án riêng: nút nghe và màu phụ theo nền đáp án; không có thì theo theme', () => {
    const own = lookVars(
      DEFAULT_THEME,
      FRAME,
      1.5,
      { noFill: true, optFill: '#1E293B' },
      'quiz',
    ).vars;
    expect(own['--lc-aud-bg']).toBe('#1E293B');
    expect(contrastOf(String(own['--lc-second']), '#1E293B')).toBeGreaterThanOrEqual(3);
    const plain = lookVars(DEFAULT_THEME, FRAME, 1.5, { noFill: true }, 'quiz').vars;
    expect(plain['--lc-aud-bg']).toBe(speakerColors(DEFAULT_THEME, null, false).bg);
    expect(plain['--lc-paper']).toBe(DEFAULT_THEME.tokens.color.paper);
    expect(own['--lc-aud-ctl']).toBeTruthy();
  });
});

describe('Liên kết bậc 1: xem nội dung lõi (ý kiến dùng thử 17/11/2026)', () => {
  it('tệp trực tiếp mở bằng thẻ tương ứng, không qua khung nhúng', () => {
    expect(linkKind('https://x.com/a/b.PNG?v=1')).toEqual({
      kind: 'image',
      src: 'https://x.com/a/b.PNG?v=1',
    });
    expect(linkKind('https://x.com/doc.pdf')).toMatchObject({ kind: 'pdf' });
    expect(linkKind('https://x.com/v.mp4')).toMatchObject({ kind: 'video' });
    expect(linkKind('https://x.com/s.mp3')).toMatchObject({ kind: 'audio' });
  });
  it('Wikipedia và dự án Wikimedia: lấy tên bài, bỏ bản di động', () => {
    expect(
      linkKind('https://vi.wikipedia.org/wiki/H%C3%A0_N%E1%BB%99i#L%E1%BB%8Bch_s%E1%BB%AD'),
    ).toEqual({
      kind: 'wiki',
      host: 'vi.wikipedia.org',
      title: 'Hà_Nội',
    });
    expect(linkKind('https://en.m.wikipedia.org/wiki/Cat')).toEqual({
      kind: 'wiki',
      host: 'en.wikipedia.org',
      title: 'Cat',
    });
    expect(linkKind('https://en.wikipedia.org/w/index.php?title=Dog&action=view')).toMatchObject({
      kind: 'wiki',
      title: 'Dog',
    });
    expect(wikiApiUrl('vi.wikipedia.org', 'Hà Nội')).toBe(
      'https://vi.wikipedia.org/api/rest_v1/page/html/H%C3%A0_N%E1%BB%99i',
    );
  });
  it('trang khác, địa chỉ lạ: khung nhúng như cũ', () => {
    expect(linkKind('https://example.com/a')).toEqual({
      kind: 'page',
      src: 'https://example.com/a',
    });
    expect(linkKind('mailto:a@b.c')).toMatchObject({ kind: 'page' });
    expect(linkKind('not a url')).toMatchObject({ kind: 'page' });
  });
});
