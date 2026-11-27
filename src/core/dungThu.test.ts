// Kiểm đơn vị cho đợt dùng thử theo đối tượng (bản 0.7.13): dữ liệu bản 5, mặc định khi tạo, kiểu mặc định.
import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME } from '../lecture/theme';
import { resolveStyle, themeDefaults } from '../lecture/style';
import { objAudio } from '../lecture/audio';
import { quizDataOf } from '../lecture/card/quiz';
import { lookVars } from '../lecture/card/model';
import { makeObject } from './courseOps';
import { audiosFromV4, migrateCourse } from './migrate';
import { FORMAT_VERSION, type Obj } from './types';

const frame = { ratio: '16:9' as const, w: 1920, h: 1080 };

describe('bản dữ liệu 5 (đợt dùng thử)', () => {
  it('FORMAT_VERSION = 8 (đồng bộ 10: bản 6 → 7 đã có bước chuyển tiếp)', () => {
    expect(FORMAT_VERSION).toBe(12);
  });
  it('bản 4 → 5: âm dùng chung của đối tượng nhiều nội dung được điền vào từng nội dung', () => {
    const text = { id: 't', type: 'text', text: ['a', 'b', 'c'], audios: ['asset:x'] };
    expect(audiosFromV4(text).audios).toEqual(['asset:x', 'asset:x', 'asset:x']);
    const img = {
      id: 'i',
      type: 'image',
      img: { items: [{ kind: 'color' }, { kind: 'color' }, { kind: 'color' }] },
      audios: ['asset:a', null, 'asset:c'],
    };
    expect(audiosFromV4(img).audios).toEqual(['asset:a', 'asset:a', 'asset:c']);
    // Một nội dung, hoặc chưa có âm: giữ nguyên.
    const one = { id: 'o', type: 'text', text: 'a', audios: ['asset:x'] };
    expect(audiosFromV4(one)).toBe(one);
    const none = { id: 'n', type: 'text', text: ['a', 'b'] };
    expect(audiosFromV4(none)).toBe(none);
  });
  it('migrateCourse nâng course bản 4 lên bản 5 và giữ âm của từng nội dung', () => {
    const v4 = {
      formatVersion: 4,
      scenes: [
        {
          slides: [
            {
              layers: [
                { objects: [{ id: 't', type: 'text', text: ['a', 'b'], audios: ['asset:x'] }] },
              ],
            },
          ],
        },
      ],
    };
    const out = migrateCourse(v4) as typeof v4 & { formatVersion: number };
    expect(out.formatVersion).toBe(FORMAT_VERSION);
    expect(out.scenes[0].slides[0].layers[0].objects[0].audios).toEqual(['asset:x', 'asset:x']);
    expect(v4.formatVersion).toBe(4);
  });
  it('sau khi chuyển, âm của nội dung n vẫn phát như bài cũ', () => {
    const o = audiosFromV4({
      id: 't',
      type: 'text',
      text: ['a', 'b'],
      audios: ['asset:x'],
    }) as unknown as Obj;
    expect(objAudio(o, 1)).toBe('asset:x');
  });
});

describe('mặc định khi tạo (0-04, A2-02, A3-01)', () => {
  it('Audio, Icon, Icon Note cỡ S = 64; Video 114 × 64', () => {
    for (const k of ['audio', 'icon', 'note'] as const) {
      const o = makeObject(k, frame);
      expect([o.w, o.h]).toEqual([64, 64]);
    }
    const v = makeObject('video', frame);
    expect([v.w, v.h]).toEqual([114, 64]);
  });
  it('Hình mới tỉ lệ 4:3; Hình Tròn giữ 1:1', () => {
    expect(makeObject('image', frame).img?.ratio).toBe('4:3');
    expect(makeObject('photo', frame).img?.ratio).toBe('4:3');
    expect(makeObject('circle', frame).img?.ratio).toBe('1:1');
    const o = makeObject('image', frame);
    expect(o.w / o.h).toBeCloseTo(4 / 3);
  });
  it('Line mới dày 1', () => {
    const o = makeObject('line', frame);
    expect(o.style?.strokeW).toBe(1);
    expect(resolveStyle(o, DEFAULT_THEME, frame).strokeW).toBe(1);
  });
});

describe('kiểu mặc định theo theme (A6-01, A7-01, 0-05)', () => {
  it('Video: nền trắng (card), viền đen (ink) mảnh, bóng nhẹ, dấu Play đỏ', () => {
    const d = themeDefaults(makeObject('video', frame), DEFAULT_THEME, frame);
    expect(d.fill).toBe('token:color.card');
    expect(d.borderColor).toBe('token:color.ink');
    expect(d.borderW).toBeGreaterThan(0);
    expect(d.shadow).toBe('soft');
    expect(d.color).toBe('token:color.danger');
    const r = resolveStyle(makeObject('video', frame), DEFAULT_THEME, frame);
    expect(r.color.toLowerCase()).toBe(DEFAULT_THEME.tokens.color.danger.toLowerCase());
  });
  it('Icon tròn và Icon Note: thông số như nút Audio', () => {
    const a = themeDefaults(makeObject('audio', frame), DEFAULT_THEME, frame);
    for (const k of ['icon', 'note'] as const) {
      const d = themeDefaults(makeObject(k, frame), DEFAULT_THEME, frame);
      expect(d).toMatchObject({
        fill: a.fill,
        borderW: a.borderW,
        borderColor: a.borderColor,
        shadow: a.shadow,
        radius: a.radius,
      });
    }
  });
  it('màu bóng: có `shadowColor` thì bóng đổi sang màu đó; không có thì theo theme', () => {
    const o = makeObject('audio', frame);
    expect(o.style?.shadowColor).toBe('auto'); // 0.10.32: khối mới mặc định Auto
    const base = resolveStyle({ ...o, style: {} }, DEFAULT_THEME, frame).shadow;
    expect(base).toContain('rgba(24,24,27,0.10)'); // bóng theo theme (độ lớn co theo cỡ đối tượng)
    const tinted = resolveStyle(
      { ...o, style: { shadowColor: '#FF0000' } },
      DEFAULT_THEME,
      frame,
    ).shadow;
    expect(tinted).toContain('#FF0000');
    expect(tinted).not.toBe(base);
  });
  it('Block: ảnh nền lấy từ `style.fillImage`', () => {
    const block = {
      id: 'b',
      type: 'block',
      name: 'B',
      x: 0,
      y: 0,
      w: 100,
      h: 100,
      layout: { mode: 'flex' },
      style: { fillImage: 'asset:bg' },
    } as Obj;
    expect(resolveStyle(block, DEFAULT_THEME, frame).fillImage).toBe('asset:bg');
    expect(resolveStyle({ ...block, style: {} }, DEFAULT_THEME, frame).fillImage).toBeNull();
  });
});

describe('Quiz Card: kiểu ô đáp án tách khỏi khung card (C2-02)', () => {
  it('bỏ nền card (noFill) không làm mất nền, viền của ô đáp án', () => {
    const base = lookVars(DEFAULT_THEME, frame, 1.5, undefined, 'quiz').vars;
    const bare = lookVars(DEFAULT_THEME, frame, 1.5, { noFill: true, border: 0 }, 'quiz').vars;
    expect(bare['--lc-fill']).toBe('transparent');
    expect(bare['--lc-border']).toBe('0px');
    expect(bare['--lq-fill']).toBe(base['--lq-fill']);
    expect(bare['--lq-border']).toBe(base['--lq-border']);
    expect(bare['--lq-radius']).toBe(base['--lq-radius']);
    expect(bare['--lq-fill']).not.toBe('transparent');
  });
  it('chỉnh riêng ô đáp án: optFill, optBorder, optRadius', () => {
    const v = lookVars(
      DEFAULT_THEME,
      frame,
      1.5,
      { optFill: 'none', optBorder: 0, optRadius: 0 },
      'quiz',
    ).vars;
    expect(v['--lq-fill']).toBe('transparent');
    expect(v['--lq-border']).toBe('0px');
    expect(v['--lq-radius']).toBe('0px');
  });
});

describe('Quiz đối tượng: nội dung câu hỏi / đáp án (C3-02)', () => {
  const pick = (config: Record<string, unknown>) =>
    ({ id: 'q', type: 'pickOne', name: 'Q', x: 0, y: 0, w: 100, h: 100, config }) as Obj;
  it('đọc qContent, optContent, optStyle và media của từng đáp án', () => {
    const q = quizDataOf(
      pick({
        options: ['a', 'b'],
        answer: [0],
        promptAudio: 'asset:p',
        qContent: { text: true, audio: true },
        optContent: { media: 'video', text: false },
        optStyle: { fill: '#FFFFFF', border: false },
        optPics: { 0: { video: 'asset:v' }, 1: { audio: 'asset:a', img: 'asset:i' } },
      }),
    )!;
    expect(q.qContent).toEqual({ text: true, audio: true });
    expect(q.optContent).toEqual({ media: 'video', text: false });
    expect(q.optStyle).toEqual({ fill: '#FFFFFF', border: false });
    expect(q.questions[0].media?.audio).toBe('asset:p');
    expect(q.questions[0].options?.[0].video).toBe('asset:v');
    expect(q.questions[0].options?.[1]).toMatchObject({ audio: 'asset:a', img: 'asset:i' });
  });
  it('None thì luôn có Text; dữ liệu cũ không có optContent thì giữ cách vẽ cũ', () => {
    expect(
      quizDataOf(pick({ options: ['a'], optContent: { media: 'none', text: false } }))!.optContent,
    ).toEqual({ media: 'none', text: true });
    expect(quizDataOf(pick({ options: ['a'] }))!.optContent).toBeUndefined();
  });
});
