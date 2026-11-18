// Mốc 8 đợt 2 (0.8.2): player phát sự kiện học tập. Thước đo #1, #2, #5, #7
// (DE-XUAT-KE-HOACH-MOC-8 mục 5; docs/SU-KIEN-HOC-TAP.md).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { newCourse, newLayer, newLesson, newTask } from '../core/courseOps';
import { checkEvent, MemoryEventSink, SessionLog, type LearnEvent } from '../core/events';
import type { Course, Layer, Obj, Slide, Trigger } from '../core/types';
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
let n = 0;
const trig = (t: Omit<Trigger, 'id'>): Trigger => ({ id: `t${++n}`, conds: [], ...t });

/** Dựng course một slide (+ slide 2), chạy với nhật ký buổi và đồng hồ giả. */
function setup(build: (slide: Slide, course: Course) => void, startCourse?: Course) {
  let course = startCourse;
  if (!course) {
    course = newCourse('Kiểm', '16:9', DEFAULT_THEME);
    const slide = course.scenes[0].slides[0];
    slide.id = 's1';
    build(slide, course);
    const v = validateCourse(course);
    if (!v.ok) throw new Error(v.errors.join('; '));
  }
  const clock = { t: 1000 };
  const sink = new MemoryEventSink();
  const log = new SessionLog(
    {
      actor: 'local',
      role: 'teacher',
      school: null,
      class: null,
      session: 'ses_t',
      course: course.id,
      rev: 1,
    },
    sink,
    () => clock.t,
  );
  log.open('local');
  const host: Host = {
    playAudio: () => undefined,
    stopAudio: () => undefined,
    openLink: () => undefined,
    emphasize: () => undefined,
    emit: () => undefined,
    log,
  };
  const rt = new Runtime(course, null, host);
  rt.rand = () => 0.5;
  rt.start();
  const tick = (ms: number) => (clock.t += ms);
  /** Sự kiện của quiz `id` (bỏ session / slide / task). */
  const of = (id: string) => sink.events.filter((e) => e.obj === id);
  return { rt, log, sink, tick, of, course };
}
const brief = (e: LearnEvent) =>
  [e.verb, e.q, e.attempt, e.result?.ok ?? null, e.ms].map((v) => v ?? '-').join(' ');
const allValid = (evs: LearnEvent[]) => {
  for (const e of evs) expect(checkEvent(e), `${e.verb} ${JSON.stringify(e)}`).toBeNull();
};

const quizCard = (id: string, qs = 1): Obj =>
  obj(id, 'quizCard', {
    quiz: {
      form: 'choice',
      preset: 'choice-abcd',
      exam: false,
      questions: Array.from({ length: qs }, (_, i) => ({
        id: `q${i + 1}`,
        kind: 'one',
        prompt: 'Cat?',
        options: [
          { id: 'a', text: 'cat' },
          { id: 'b', text: 'dog' },
        ],
        answer: ['a'],
        points: 2,
      })),
      tries: 3,
      shuffle: false,
      feedback: { mode: 'bar', sound: false, confetti: false },
    },
  } as Partial<Obj>);
const fq = (id: string, q: Record<string, unknown>) =>
  obj(id, 'freequiz', {
    config: { submit: 'question', questions: [{ id: 'q1', tries: 3, ...q }] },
  });

describe('#1–#2 tám loại tương tác phát đúng sự kiện', () => {
  it('Quiz Card (nhiều câu): answer / submit theo câu; ms câu sau tính từ lúc bấm Tiếp; làm lại tăng attempt', () => {
    const { rt, tick, of, sink } = setup((s) => s.layers[0].objects.push(quizCard('qc', 2)));
    tick(2000);
    rt.quizAct('qc', { t: 'set', q: 'q1', resp: ['b'] });
    rt.quizAct('qc', { t: 'submit', q: 'q1' });
    tick(500);
    rt.quizAct('qc', { t: 'go', at: 1 });
    tick(1500);
    rt.quizAct('qc', { t: 'set', q: 'q2', resp: ['a'] });
    rt.quizAct('qc', { t: 'submit', q: 'q2' });
    rt.quizAct('qc', { t: 'reset' });
    tick(700);
    rt.quizAct('qc', { t: 'set', q: 'q1', resp: ['a'] });
    rt.quizAct('qc', { t: 'submit', q: 'q1' });
    expect(of('qc').map(brief)).toEqual([
      'answer q1 1 - -',
      'submit q1 1 false 2000',
      'answer q2 1 - -',
      'submit q2 1 true 1500',
      'retry - - - -',
      'answer q1 2 - -',
      'submit q1 2 true 700',
    ]);
    expect(of('qc')[3].result).toEqual({ ok: true, score: 2, max: 2, resp: ['a'] });
    expect(of('qc')[4].x).toEqual({ scope: 'question' });
    allValid(sink.events);
  });

  it('Quiz đối tượng (Chọn một): đáp án là chỉ số; sai rồi đúng, attempt giữ nguyên trong một lần thử', () => {
    const { rt, tick, of } = setup((s) =>
      s.layers[0].objects.push(
        obj('po', 'pickOne', { config: { options: ['x', 'y'], answer: [1], tries: 2 } }),
      ),
    );
    tick(300);
    rt.quizAct('po', { t: 'set', q: 'q', resp: ['0'] });
    rt.quizAct('po', { t: 'submit', q: 'q' });
    tick(200);
    rt.quizAct('po', { t: 'set', q: 'q', resp: ['1'] });
    rt.quizAct('po', { t: 'submit', q: 'q' });
    expect(of('po').map(brief)).toEqual([
      'answer q 1 - -',
      'submit q 1 false 300',
      'answer q 1 - -',
      'submit q 1 true 500',
    ]);
    expect(of('po')[3].result?.resp).toEqual(['1']);
  });

  it('FreeQuiz Chọn một: bấm đối tượng là answer, Nộp là submit', () => {
    const { rt, tick, of } = setup((s) =>
      s.layers[0].objects.push(
        obj('a', 'text'),
        obj('b', 'text'),
        fq('fd', { kind: 'pickOne', options: [{ obj: 'a' }, { obj: 'b' }], correct: [1] }),
      ),
    );
    tick(400);
    rt.interact('click', 'b');
    rt.quizAct('fd', { t: 'submit', q: 'q1' });
    expect(of('fd').map(brief)).toEqual(['answer q1 1 - -', 'submit q1 1 true 400']);
    expect(of('fd')[1].result?.resp).toEqual(['b']);
  });

  it('FreeQuiz Chọn nhiều: mỗi lần đổi lựa chọn một answer', () => {
    const { rt, of } = setup((s) =>
      s.layers[0].objects.push(
        obj('a', 'text'),
        obj('b', 'text'),
        obj('c', 'text'),
        fq('fd', {
          kind: 'pickMany',
          options: [{ obj: 'a' }, { obj: 'b' }, { obj: 'c' }],
          correct: [0, 2],
        }),
      ),
    );
    rt.interact('click', 'a');
    rt.interact('click', 'b');
    rt.interact('click', 'c');
    rt.interact('click', 'b');
    rt.quizAct('fd', { t: 'submit', q: 'q1' });
    expect(of('fd').map((e) => `${e.verb} ${JSON.stringify(e.result?.resp)}`)).toEqual([
      'answer ["a"]',
      'answer ["a","b"]',
      'answer ["a","b","c"]',
      'answer ["a","c"]',
      'submit ["a","c"]',
    ]);
    expect(of('fd')[4].result?.ok).toBe(true);
  });

  it('FreeQuiz Thứ tự: câu trả lời theo thứ tự bấm; làm lại một câu tăng attempt của câu đó', () => {
    const { rt, of } = setup((s) =>
      s.layers[0].objects.push(
        obj('a', 'text'),
        obj('b', 'text'),
        fq('fd', { kind: 'order', items: [{ obj: 'a' }, { obj: 'b' }] }),
      ),
    );
    rt.interact('click', 'b');
    rt.interact('click', 'a');
    rt.quizAct('fd', { t: 'submit', q: 'q1' });
    rt.quizAct('fd', { t: 'reset', q: 'q1' });
    rt.interact('click', 'a');
    rt.interact('click', 'b');
    rt.quizAct('fd', { t: 'submit', q: 'q1' });
    expect(of('fd').map(brief)).toEqual([
      'answer q1 1 - -',
      'answer q1 1 - -',
      'submit q1 1 false 0',
      'retry q1 2 - -',
      'answer q1 2 - -',
      'answer q1 2 - -',
      'submit q1 2 true 0',
    ]);
    expect(of('fd')[2].result?.resp).toEqual(['b', 'a']);
  });

  it('FreeQuiz Nối: câu trả lời là các cặp [id trái, id phải]', () => {
    const { rt, of } = setup((s) =>
      s.layers[0].objects.push(
        obj('l1', 'text'),
        obj('l2', 'text'),
        obj('r1', 'text'),
        obj('r2', 'text'),
        fq('fd', {
          kind: 'match',
          pairs: [
            { left: { obj: 'l1' }, right: { obj: 'r1' } },
            { left: { obj: 'l2' }, right: { obj: 'r2' } },
          ],
        }),
      ),
    );
    for (const id of ['l1', 'r1', 'l2', 'r2']) rt.interact('click', id);
    rt.quizAct('fd', { t: 'submit', q: 'q1' });
    const sub = of('fd').filter((e) => e.verb === 'submit');
    expect(sub).toHaveLength(1);
    expect(sub[0].result).toMatchObject({
      ok: true,
      resp: [
        ['l1', 'r1'],
        ['l2', 'r2'],
      ],
    });
    expect(
      of('fd')
        .filter((e) => e.verb === 'answer')
        .at(-1)?.result?.resp,
    ).toEqual([
      ['l1', 'r1'],
      ['l2', 'r2'],
    ]);
  });

  it('Quiz vùng bấm: bấm một vùng phát answer rồi submit', () => {
    const { rt, tick, of } = setup((s) =>
      s.layers[0].objects.push(
        obj('h1', 'hotspot', { config: { shape: 'rect' } }),
        obj('h2', 'hotspot', { config: { shape: 'rect' } }),
        obj('hq', 'hotspotQuiz', {
          config: { zones: ['h1', 'h2'], correct: ['h2'], tries: 2, points: 1, prompt: 'Bấm' },
        }),
      ),
    );
    tick(900);
    rt.interact('click', 'h1');
    tick(100);
    rt.interact('click', 'h2');
    expect(of('hq').map(brief)).toEqual([
      'answer q 1 - -',
      'submit q 1 false 900',
      'answer q 1 - -',
      'submit q 1 true 1000',
    ]);
    expect(of('hq')[3].result?.resp).toEqual(['h2']);
  });

  it('Task: task.open / task.close có ms; Hiện đáp án phát reveal; Làm lại phát retry và tăng attempt', () => {
    const { rt, tick, sink } = setup((s, c) => {
      const les = { ...newLesson(c.frame), id: 'les' };
      const task = (id: string, objs: Obj[] = []): Layer => {
        const t = { ...newTask(les, c.frame, id), id };
        const root = t.objects[0];
        t.objects.push(...objs.map((o, i) => ({ ...o, parent: root.id, order: i + 1 })));
        return t;
      };
      const tk1 = task('tk1', [quizCard('qz')]);
      tk1.task = { ...tk1.task, showAnswer: true };
      s.layers.push(les, tk1, task('tk2'));
      s.layers[0].objects.push(obj('start', 'button'));
      s.triggers.push(
        trig({ event: 'click', source: 'start', action: 'showLayer', target: 'les' }),
      );
    });
    tick(100);
    rt.interact('click', 'start');
    tick(1000);
    rt.quizAct('qz', { t: 'set', q: 'q1', resp: ['b'] });
    rt.quizAct('qz', { t: 'submit', q: 'q1' });
    rt.runTaskCommand('showAnswer');
    rt.runTaskCommand('retry');
    tick(300);
    rt.quizAct('qz', { t: 'set', q: 'q1', resp: ['a'] });
    rt.quizAct('qz', { t: 'submit', q: 'q1' });
    tick(200);
    rt.showLayer('tk2');
    const seen = sink.events
      .slice(2)
      .map(
        (e) =>
          `${e.verb} ${e.layer ?? ''} ${e.attempt ?? ''} ${e.ms ?? ''} ${JSON.stringify(e.x ?? '')}`,
      );
    expect(seen).toEqual([
      'task.open tk1   ""',
      'answer tk1 1  ""',
      'submit tk1 1 1000 ""',
      'reveal tk1   {"on":true}',
      'retry tk1   {"scope":"task"}',
      'answer tk1 2  ""',
      'submit tk1 2 300 ""',
      'task.close tk1  1500 ""',
      'task.open tk2   ""',
    ]);
    allValid(sink.events);
  });
});

describe('slide, buổi, media', () => {
  it('chuyển slide: task đóng, slide.leave có ms, slide.enter có from; đóng buổi rời slide rồi session.end', async () => {
    const { rt, tick, log, sink } = setup((_s, c) => {
      const s2 = {
        ...c.scenes[0].slides[0],
        id: 's2',
        layers: [newLayer(true, 'b2')],
        triggers: [],
      };
      c.scenes[0].slides.push(s2);
    });
    tick(5000);
    rt.goSlide('next');
    tick(2000);
    await log.close('user');
    expect(sink.events.map((e) => `${e.verb} ${e.slide ?? ''} ${e.ms ?? ''}`)).toEqual([
      'session.start  ',
      'slide.enter s1 ',
      'slide.leave s1 5000',
      'slide.enter s2 ',
      'slide.leave s2 2000',
      'session.end  ',
    ]);
    expect(sink.events[3].x).toEqual({ from: 's1' });
    allValid(sink.events);
  });

  it('vào lại slide kiểu Đặt lại: quiz đã làm sang lần thử mới', () => {
    const { rt, of } = setup((s, c) => {
      s.settings = { onRevisit: 'reset' };
      s.layers[0].objects.push(quizCard('qz'));
      c.scenes[0].slides.push({ ...s, id: 's2', layers: [newLayer(true, 'b2')], triggers: [] });
    });
    rt.quizAct('qz', { t: 'set', q: 'q1', resp: ['b'] });
    rt.goSlide('next');
    rt.goSlide('prev');
    rt.quizAct('qz', { t: 'set', q: 'q1', resp: ['a'] });
    expect(of('qz').map((e) => e.attempt)).toEqual([1, 2]);
  });

  it('âm của đối tượng: media.play rồi media.stop (hết bài) có ms; âm phản hồi không ghi', () => {
    const { rt, tick, of } = setup((s) =>
      s.layers[0].objects.push(obj('au', 'audio', { config: { src: 'asset:a1' } })),
    );
    rt.audioChanged('au', 'asset:a1', false);
    tick(4000);
    rt.audioChanged(null, null, true);
    rt.audioChanged('au', { tts: 'hi' }, false);
    rt.audioChanged(null, null, false);
    expect(of('au').map((e) => `${e.verb} ${e.ms ?? ''} ${JSON.stringify(e.x)}`)).toEqual([
      'media.play  {"kind":"audio","src":"asset:a1"}',
      'media.stop 4000 {"ended":true}',
      'media.play  {"kind":"tts","src":"tts"}',
      'media.stop 0 {"ended":false}',
    ]);
  });

  it('không có nhật ký (trình soạn, Xem trước): không phát gì, chạy như cũ', () => {
    const course = newCourse('Kiểm', '16:9', DEFAULT_THEME);
    course.scenes[0].slides[0].layers[0].objects.push(quizCard('qz'));
    const rt = new Runtime(course, null, {
      playAudio: () => undefined,
      stopAudio: () => undefined,
      openLink: () => undefined,
      emphasize: () => undefined,
      emit: () => undefined,
    });
    rt.start();
    rt.quizAct('qz', { t: 'set', q: 'q1', resp: ['a'] });
    rt.quizAct('qz', { t: 'submit', q: 'q1' });
    rt.audioChanged('qz', 'x', false);
    expect(rt.run.quiz.qz.complete).toBe(true);
  });
});

describe('#5 player tách được khỏi trình soạn (H1)', () => {
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [];
    });
  it('src/player và src/lecture không import gì từ src/app', () => {
    const bad = [...files('src/player'), ...files('src/lecture')].filter((p) =>
      /from\s+['"](\.\.\/)+app\//.test(readFileSync(p, 'utf8')),
    );
    expect(bad).toEqual([]);
  });
});

describe('#7 số đo cho Q1 (H3): cỡ sự kiện trên course mẫu', () => {
  it('kịch bản dạy course-mau: in cỡ trung bình một sự kiện và số sự kiện / slide', async () => {
    const data = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));
    const v = validateCourse(data);
    if (!v.ok) throw new Error(v.errors.join('; '));
    const { rt, tick, log, sink } = setup(() => undefined, v.course);
    tick(3000);
    rt.interact('click', 'o_go3');
    tick(4000);
    rt.quizAct('o_t3p', { t: 'set', q: 'q', resp: ['0'] });
    rt.quizAct('o_t3p', { t: 'submit', q: 'q' });
    rt.quizAct('o_t3p', { t: 'reset' });
    rt.quizAct('o_t3p', { t: 'set', q: 'q', resp: ['1'] });
    rt.quizAct('o_t3p', { t: 'submit', q: 'q' });
    rt.goSlide('next');
    tick(2000);
    rt.goSlide('next');
    tick(2000);
    await log.close('user');
    allValid(sink.events);
    const bytes = sink.events.map((e) => new TextEncoder().encode(JSON.stringify(e)).length);
    const avg = bytes.reduce((a, b) => a + b, 0) / bytes.length;
    const slides = new Set(sink.events.map((e) => e.slide).filter(Boolean)).size;
    console.log(
      `[đo H3] ${sink.events.length} sự kiện, cỡ trung bình ${avg.toFixed(0)} byte, ` +
        `${(sink.events.length / slides).toFixed(1)} sự kiện / slide (${slides} slide)`,
    );
    expect(avg).toBeGreaterThan(100);
    expect(avg).toBeLessThan(1000);
  });
});
