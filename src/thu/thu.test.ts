// Mốc 8 đợt 4 (0.8.4): bài của buổi thử, ranh giới mã và dữ liệu cá nhân (#7: không có tên thật;
// tên học sinh chỉ ở máy chủ thử, không vào nhật ký trên máy).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkEvent, SessionLog } from '../core/events';
import { LiveSink, MemoryLiveQueue, type LiveSocket } from '../core/liveSink';
import { validateCourse } from '../core/validate';
import { Runtime, type Host } from '../player/runtime';
import { THU_CLASS, THU_STUDENTS } from '../../server/src/roster';
import { optionText, THU_OPTIONS, THU_QUIZ, thuCourse } from './thuCourse';

const src = (dir: string) =>
  readdirSync(dir)
    .filter((f) => /\.tsx?$/.test(f) && !f.endsWith('.test.ts'))
    .map((f) => ({ f, text: readFileSync(join(dir, f), 'utf8') }));

describe('bài của buổi thử', () => {
  it('hợp lệ với schema; một câu FreeQuiz Chọn một, đáp án đúng là "Meo meo"', () => {
    const c = thuCourse();
    const v = validateCourse(c);
    expect(v.ok, v.ok ? '' : v.errors.join('; ')).toBe(true);
    const fq = c.scenes[0].slides[0].layers[0].objects.find((o) => o.id === THU_QUIZ.obj)!;
    expect(fq.type).toBe('freequiz');
    expect(optionText(['thu_a'])).toBe('Meo meo');
    expect(optionText(['thu_c'])).toBe('Ò ó o');
    expect(optionText(null)).toBeNull();
    // Id cố định: máy giáo viên và học sinh dựng ra cùng một bài.
    expect(JSON.stringify(thuCourse().scenes)).toBe(JSON.stringify(c.scenes));
  });

  it('học sinh chọn rồi nộp trên Player thật: sự kiện đúng khuôn, resp là id đáp án', async () => {
    const c = thuCourse();
    const sent: Record<string, unknown>[] = [];
    const sock: LiveSocket = {
      send: (d) => sent.push(JSON.parse(d)),
      close: () => undefined,
      onopen: null,
      onmessage: null,
      onclose: null,
    };
    const sink = new LiveSink({
      url: 'ws://x',
      role: 'student',
      queue: new MemoryLiveQueue(),
      makeSocket: () => sock,
    });
    await sink.start();
    sock.onopen?.({});
    const log = new SessionLog(
      {
        actor: 'hs02',
        role: 'student',
        school: 'truong_thu',
        class: THU_CLASS.id,
        session: 'ses_x',
        course: c.id,
        rev: 1,
      },
      sink,
    );
    const host: Host = {
      playAudio: () => undefined,
      stopAudio: () => undefined,
      openLink: () => undefined,
      emphasize: () => undefined,
      emit: () => undefined,
      log,
    };
    const rt = new Runtime(c, null, host);
    rt.start();
    rt.interact('click', THU_OPTIONS[1].id);
    rt.quizAct(THU_QUIZ.obj, { t: 'submit', q: THU_QUIZ.q });
    const evs = sent.filter((m) => m.type === 'event').map((m) => m.e as Record<string, unknown>);
    for (const e of evs) expect(checkEvent(e)).toBeNull();
    const submit = evs.find((e) => e.verb === 'submit')!;
    expect(submit).toMatchObject({ actor: 'hs02', obj: THU_QUIZ.obj, q: THU_QUIZ.q });
    expect(submit.result).toMatchObject({ ok: false, resp: [THU_OPTIONS[1].id] });
  });
});

describe('#7 dữ liệu cá nhân', () => {
  it('lớp giả: 30 tên dạng "Học sinh NN", không có tên thật; PIN 4 số khác nhau', () => {
    expect(THU_STUDENTS).toHaveLength(30);
    for (const s of THU_STUDENTS) {
      expect(s.name).toMatch(/^Học sinh \d{2}$/);
      expect(s.pin).toMatch(/^\d{4}$/);
    }
    expect(new Set(THU_STUDENTS.map((s) => s.pin)).size).toBe(30);
  });

  it('sự kiện gửi lên và hàng đợi trên máy chỉ có id học sinh, không có tên', async () => {
    const queue = new MemoryLiveQueue();
    const sent: string[] = [];
    const sock: LiveSocket = {
      send: (d) => sent.push(d),
      close: () => undefined,
      onopen: null,
      onmessage: null,
      onclose: null,
    };
    const sink = new LiveSink({ url: 'ws://x', role: 'student', queue, makeSocket: () => sock });
    await sink.start();
    sock.onopen?.({});
    const c = thuCourse();
    const log = new SessionLog(
      {
        actor: THU_STUDENTS[0].id,
        role: 'student',
        school: 'truong_thu',
        class: THU_CLASS.id,
        session: 'ses_y',
        course: c.id,
        rev: 1,
      },
      sink,
    );
    const rt = new Runtime(c, null, {
      playAudio: () => undefined,
      stopAudio: () => undefined,
      openLink: () => undefined,
      emphasize: () => undefined,
      emit: () => undefined,
      log,
    });
    rt.start();
    rt.interact('click', THU_OPTIONS[0].id);
    rt.quizAct(THU_QUIZ.obj, { t: 'submit', q: THU_QUIZ.q });
    await sink.flush();
    const onDevice = JSON.stringify(await queue.load()) + sent.join('\n');
    expect(sent.length).toBeGreaterThan(2);
    for (const s of THU_STUDENTS) expect(onDevice).not.toContain(s.name);
    expect(onDevice).not.toContain('Học sinh');
    expect(onDevice).toContain(THU_STUDENTS[0].id);
  });

  it('màn thử không ghi vào nhật ký cục bộ của trình soạn và không giữ danh sách lớp', () => {
    for (const { f, text } of src('src/thu')) {
      expect(text, f).not.toMatch(/from '\.\.\/app\//);
      expect(text, f).not.toMatch(/IndexedDbEventStore|BatchSink|eventSink/);
      expect(text, f).not.toMatch(/server\/src\/roster/);
      expect(text, f).not.toMatch(/localStorage/);
    }
    // Hằng số dùng chung với màn thử không có tên hay PIN.
    const shared = readFileSync('server/src/thuConst.ts', 'utf8');
    for (const s of THU_STUDENTS) {
      expect(shared).not.toContain(s.name);
      expect(shared).not.toContain(s.pin);
    }
  });

  it('ranh giới: core và server không import giao diện (KIEN-TRUC mục 3)', () => {
    for (const { f, text } of src('src/core'))
      expect(text, f).not.toMatch(/from '\.\.\/(app|thu|player|lecture|ui)\//);
    for (const { f, text } of src('server/src'))
      expect(text, f).not.toMatch(/from '[^']*src\/(app|thu|player|lecture|ui)\//);
  });
});
