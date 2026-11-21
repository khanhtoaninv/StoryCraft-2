// Mốc 10 đợt 9–10: Task chung khi dạy (kế hoạch mục 4.1, 4.3): mở một chạm, 3 chế độ, giữ khi đổi Task (ghim),
// giữ âm của Task chung đang ghim, A− / A+, Xem bằng chứng / Hiện đáp án tô đúng chỗ, câu Ghép tô đoạn đích.
import { describe, expect, it } from 'vitest';
import { newCourse, newLesson, newTask } from '../core/courseOps';
import { withEvidence, withRole, type SharedMode } from '../core/sharedTask';
import type { Course, Layer, Obj } from '../core/types';
import { validateCourse } from '../core/validate';
import { DEFAULT_THEME } from '../lecture/theme';
import { Runtime, type Host } from './runtime';

const obj = (id: string, type: Obj['type'], extra: Partial<Obj> = {}): Obj => ({
  id,
  type,
  name: id,
  x: 0,
  y: 0,
  w: 100,
  h: 100,
  ...extra,
});

function setup(opt: { mode?: SharedMode; ratio?: '16:9' | '9:16' } = {}) {
  const course: Course = newCourse('Kiểm', opt.ratio ?? '16:9', DEFAULT_THEME);
  const slide = course.scenes[0].slides[0];
  slide.id = 's1';
  const les = { ...newLesson(course.frame), id: 'les' };
  const task = (id: string, objs: Obj[] = []): Layer => {
    const t = { ...newTask(les, course.frame, id), id };
    const root = t.objects[0];
    t.objects.push(...objs.map((o, i) => ({ ...o, parent: root.id, order: i + 1 })));
    return t;
  };
  const sh = task('sh', [
    obj('txt', 'text', { text: 'Pandas live in China. They eat bamboo.\nB Pandas sleep a lot.' }),
    obj('aud', 'audio', { config: { src: 'asset:a1' } }),
  ]);
  sh.task = { ...sh.task, shared: { mode: opt.mode ?? 'pin', role: 'reading' } };
  const quiz = obj('qz', 'quizCard', {
    quiz: {
      form: 'match',
      preset: 'match-pairs',
      mode: 'practice',
      questions: [
        {
          id: 'q1',
          kind: 'dnd-pairs',
          prompt: 'Match',
          highlightTarget: 'auto',
          pairs: [
            { item: 'A', target: 'Where pandas live' },
            { item: 'B', target: 'Sleep' },
          ],
        },
      ],
      feedback: { mode: 'bar', sound: false, confetti: false },
    },
  } as Partial<Obj>);
  const tk1 = task('tk1', [quiz]);
  tk1.task = {
    ...tk1.task,
    showAnswer: true,
    links: withEvidence(withRole(undefined, 'reading'), 'qz:q1', ['txt#1', 'txt']),
  };
  const tk2 = task('tk2');
  slide.layers.push(les, sh, tk1, tk2);
  course.library.a1 = { name: 'a.mp3', type: 'audio', src: 'data:audio/mp3;base64,' };
  const v = validateCourse(course);
  if (!v.ok) throw new Error(v.errors.join('; '));
  const log: string[] = [];
  const host: Host = {
    playAudio: (ref, src) => log.push(`play:${String(ref)}:${src}`),
    stopAudio: () => log.push('stop'),
    stopAudioUnless: (keep) => log.push(keep('aud') ? 'keep' : 'stop'),
    openLink: () => undefined,
    emphasize: () => undefined,
    emit: () => undefined,
  };
  const rt = new Runtime(course, 's1', host);
  rt.start();
  rt.showLayer('les');
  return { rt, log };
}

describe('Task chung khi dạy (đợt 9)', () => {
  it('mở bài học: vào Task thường đầu tiên, không vào Task chung; Alt ↑ / ↓ bỏ qua Task chung', () => {
    const { rt } = setup();
    expect(rt.curTask()?.id).toBe('tk1');
    rt.stepTask(-1);
    expect(rt.curTask()?.id).toBe('tk1');
    rt.stepTask(1);
    expect(rt.curTask()?.id).toBe('tk2');
  });

  it('một chạm mở / đóng; Task đang hiện vẫn là Task hiện hành', () => {
    const { rt } = setup();
    rt.showLayer('sh');
    expect(rt.sharedOpen('les')?.id).toBe('sh');
    expect(rt.curTask()?.id).toBe('tk1');
    rt.openShared('sh');
    expect(rt.sharedOpen('les')).toBeNull();
  });

  it('Ghim cạnh giữ khi đổi Task và giữ âm của Task chung; Khung nổi / Thay khung đóng khi đổi Task', () => {
    const pin = setup({ mode: 'pin' });
    pin.rt.openShared('sh');
    pin.rt.showLayer('tk2');
    expect(pin.rt.sharedOpen('les')?.id).toBe('sh');
    expect(pin.log.at(-1)).toBe('keep');
    for (const mode of ['float', 'replace'] as const) {
      const s = setup({ mode });
      s.rt.openShared('sh');
      s.rt.showLayer('tk2');
      expect(s.rt.sharedOpen('les')).toBeNull();
    }
  });

  it('giáo viên đổi nhanh chế độ khi dạy; khung dọc: Ghim cạnh thành Khung nổi', () => {
    const { rt } = setup({ mode: 'pin' });
    rt.openShared('sh');
    rt.setSharedMode('sh', 'replace');
    expect(rt.sharedModeOf('sh')).toBe('replace');
    expect(setup({ mode: 'pin', ratio: '9:16' }).rt.sharedModeOf('sh')).toBe('float');
  });

  it('A− / A+ trong 0,7–2 lần, giữ khi đổi Task', () => {
    const { rt } = setup();
    rt.openShared('sh');
    rt.zoomShared('sh', 1);
    rt.zoomShared('sh', 1);
    expect(rt.sharedZoom('sh')).toBe(1.2);
    rt.showLayer('tk2');
    expect(rt.sharedZoom('sh')).toBe(1.2);
    for (let i = 0; i < 20; i++) rt.zoomShared('sh', -1);
    expect(rt.sharedZoom('sh')).toBe(0.7);
  });

  it('đóng bài học thì Task chung đóng theo', () => {
    const { rt } = setup();
    rt.openShared('sh');
    rt.closeLayer('les');
    expect(rt.sharedOpen('les')).toBeNull();
  });
});

describe('liên kết Task ↔ Task chung (đợt 10)', () => {
  it('Xem bằng chứng: mở Task chung và tô đúng các đích; tắt thì bỏ tô', () => {
    const { rt } = setup();
    expect(rt.taskCommands().map((c) => c.id)).toContain('evidence');
    rt.runTaskCommand('evidence');
    expect(rt.sharedOpen('les')?.id).toBe('sh');
    expect(rt.marksOf('sh')).toEqual(['txt#1', 'txt']);
    rt.runTaskCommand('evidence');
    expect(rt.marksOf('sh')).toEqual([]);
  });

  it('Hiện đáp án cũng tô bằng chứng; đổi Task thì bỏ tô', () => {
    const { rt } = setup();
    rt.runTaskCommand('showAnswer');
    expect(rt.marksOf('sh')).toEqual(['txt#1', 'txt']);
    rt.showLayer('tk2');
    expect(rt.marksOf('sh')).toEqual([]);
  });

  it('Task không có bằng chứng thì không có lệnh Xem bằng chứng', () => {
    const { rt } = setup();
    rt.showLayer('tk2');
    expect(rt.taskCommands().map((c) => c.id)).not.toContain('evidence');
  });

  it('câu Ghép bật "Tô đoạn đích": đặt thẻ vào đoạn B thì tô đoạn B trong Task chung', () => {
    const { rt } = setup();
    rt.quizAct('qz', { t: 'set', q: 'q1', resp: ['', '1'] });
    expect(rt.sharedOpen('les')?.id).toBe('sh');
    expect(rt.marksOf('sh')).toEqual(['txt@B']);
  });

  it('Tô từ khóa bật / tắt theo Task chung', () => {
    const { rt } = setup();
    rt.setKeywords('sh', true);
    expect(rt.keywordsOn('sh')).toBe(true);
    rt.setKeywords('sh', false);
    expect(rt.keywordsOn('sh')).toBe(false);
  });
});
