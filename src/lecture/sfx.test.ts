/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu thô của bản cũ không có kiểu */
import { describe, expect, it } from 'vitest';
import { migrateCourse } from '../core/migrate';
import { FORMAT_VERSION } from '../core/types';
import { feedbackSound, SFX, sfxList, sfxOf } from './sfx';

describe('thư viện âm phản hồi (đợt D–L 4)', () => {
  it('có hai nhóm, mỗi âm ngắn dưới 2 giây, id không trùng', () => {
    expect(sfxList('correct').length).toBeGreaterThanOrEqual(4);
    expect(sfxList('wrong').length).toBeGreaterThanOrEqual(3);
    expect(new Set(SFX.map((s) => s.id)).size).toBe(SFX.length);
    for (const s of SFX) expect(Math.max(...s.notes.map((n) => n.at + n.ms))).toBeLessThan(2000);
  });
  it('mặc định theo theme; theme thiếu hoặc sai nhóm thì dùng âm mặc định của app', () => {
    expect(feedbackSound({}, 'correct', { soundCorrect: 'tada' })).toBe('sfx:tada');
    expect(feedbackSound(undefined, 'wrong', { soundWrong: 'thud' })).toBe('sfx:thud');
    expect(feedbackSound({}, 'correct', {})).toBe('sfx:chime');
    expect(feedbackSound({}, 'wrong', { soundWrong: 'tada' })).toBe('sfx:buzz');
    expect(feedbackSound({}, 'correct', { soundCorrect: 'none' })).toBeNull();
  });
  it('quiz chỉnh riêng: âm có sẵn, tệp, tắt; dữ liệu cũ `sound: false` = tắt cả hai', () => {
    const t = { soundCorrect: 'chime', soundWrong: 'buzz' };
    expect(feedbackSound({ soundCorrect: 'sfx:fanfare' }, 'correct', t)).toBe('sfx:fanfare');
    expect(feedbackSound({ soundCorrect: 'sfx:khong-co' }, 'correct', t)).toBe('sfx:chime');
    expect(feedbackSound({ soundWrong: 'asset:a_1' }, 'wrong', t)).toBe('asset:a_1');
    expect(feedbackSound({ soundCorrect: 'off' }, 'correct', t)).toBeNull();
    expect(feedbackSound({ soundCorrect: 'off' }, 'wrong', t)).toBe('sfx:buzz');
    expect(feedbackSound({ sound: false }, 'correct', t)).toBeNull();
    expect(feedbackSound({ sound: false }, 'wrong', t)).toBeNull();
    expect(feedbackSound({ sound: false, soundCorrect: 'sfx:ding' }, 'correct', t)).toBe(
      'sfx:ding',
    );
    expect(sfxOf('ding')?.group).toBe('correct');
  });
});

describe('chuyển dữ liệu bản 5 → 6: âm phản hồi của Quiz Card', () => {
  const v5 = (feedback: Record<string, unknown>) => ({
    formatVersion: 5,
    scenes: [
      {
        slides: [
          {
            layers: [{ objects: [{ id: 'q', type: 'quizCard', quiz: { feedback } }] }],
            trash: [{ id: 't', type: 'quizCard', quiz: { feedback: { sound: false } } }],
          },
        ],
      },
    ],
    templates: [{ id: 'tp', objects: [{ id: 'x', quiz: { feedback: { sound: true } } }] }],
  });
  const fb = (c: any, where: 'layers' | 'trash' = 'layers') =>
    where === 'layers'
      ? c.scenes[0].slides[0].layers[0].objects[0].quiz.feedback
      : c.scenes[0].slides[0].trash[0].quiz.feedback;
  it('`sound: true` bỏ khóa (theo theme); `sound: false` thành tắt cả hai; không sửa dữ liệu đầu vào', () => {
    const on = v5({ mode: 'bar', sound: true, confetti: true });
    const out = migrateCourse(on) as any;
    expect(out.formatVersion).toBe(FORMAT_VERSION);
    expect(fb(out)).toEqual({ mode: 'bar', confetti: true });
    expect(fb(out, 'trash')).toEqual({ soundCorrect: 'off', soundWrong: 'off' });
    expect(out.templates[0].objects[0].quiz.feedback).toEqual({});
    expect(fb(on)).toEqual({ mode: 'bar', sound: true, confetti: true });
    expect(fb(migrateCourse(v5({ sound: false, mode: 'text' })))).toEqual({
      mode: 'text',
      soundCorrect: 'off',
      soundWrong: 'off',
    });
  });
});
