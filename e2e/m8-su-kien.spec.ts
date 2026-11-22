// Mốc 8 · đợt 1 (0.8.1) và đợt 2 (0.8.2): sự kiện học tập (DE-XUAT-KE-HOACH-MOC-8 mục 5,
// docs/SU-KIEN-HOC-TAP.md). Đợt 1: #3 nâng DB, #4 ghi bền, #5 ghi nhanh. Đợt 2: #3 chuỗi sự kiện của
// kịch bản dạy cố định, #4 trình soạn không phát, #6 không chậm.
import { expect, test, type Page } from './fixtures';
import { importSample, openSample, sampleCourse } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

/** Đọc mọi sự kiện đã ghi trên máy (ghi nốt lô đang chờ trước). */
const stored = (page: Page): Promise<any[]> =>
  page.evaluate(async () => {
    const { store, sink } = (window as any).__sc.events;
    await sink.flush();
    return store.list();
  });

test.describe('đợt 1 · lớp sự kiện cục bộ', () => {
  test('#3 nâng cơ sở dữ liệu 2 → 3 không mất course và Take note', async ({ page }) => {
    const course = sampleCourse();
    const noteKey = JSON.stringify(['local', course.id, 'les1']);
    // Dựng cơ sở dữ liệu bản 2 (như 0.7.x) trước khi app chạy.
    await page.addInitScript(
      ({ course, noteKey }) => {
        if (!location.search.includes('seed')) return;
        const req = indexedDB.open('storycraft', 2);
        req.onupgradeneeded = () => {
          const d = req.result;
          const tx = req.transaction!;
          d.createObjectStore('courses', { keyPath: 'id' });
          d.createObjectStore('notes', { keyPath: 'key' });
          tx.objectStore('courses').put({ id: course.id, updatedAt: 1, course });
          tx.objectStore('notes').put({
            key: noteKey,
            account: 'local',
            courseId: course.id,
            lessonId: 'les1',
            body: '<p>Ghi chú cũ</p>',
            updatedAt: 1,
          });
        };
        req.onsuccess = () => req.result.close();
      },
      { course, noteKey },
    );
    await page.goto('/?seed=1');
    await expect(page.getByTestId('course-item')).toHaveCount(1);
    const after = await page.evaluate(async (id) => {
      const sc = (window as any).__sc;
      const c = await sc.storage.load(id);
      const note = await sc.notes.storage.load({
        account: 'local',
        courseId: id,
        lessonId: 'les1',
      });
      const db: IDBDatabase = await new Promise((res, rej) => {
        const r = indexedDB.open('storycraft');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      const out = { version: db.version, stores: [...db.objectStoreNames].sort() };
      db.close();
      return { course: JSON.stringify(c), note, ...out };
    }, course.id);
    // Mốc 10 đợt 1 nâng lên bản 4 (kho `templates`); mốc 11 đợt 6 nâng lên bản 5 (kho `outbox`).
    expect(after.version).toBe(5);
    expect(after.stores).toEqual(['courses', 'events', 'notes', 'outbox', 'templates']);
    expect(after.course).toBe(JSON.stringify(course));
    expect(after.note).toBe('<p>Ghi chú cũ</p>');
  });

  test('#4 #5 ghi 1000 sự kiện dưới 1 giây; tải lại trang đọc đủ 1000, đúng thứ tự seq', async ({
    page,
  }) => {
    await page.goto('/');
    const ms = await page.evaluate(async () => {
      const { sink } = (window as any).__sc.events;
      const t0 = performance.now();
      for (let i = 1; i <= 1000; i++)
        sink.emit({
          v: 1,
          id: `ev_k${i}`,
          seq: i,
          tc: Date.now(),
          t: null,
          actor: 'local',
          role: 'teacher',
          school: null,
          class: null,
          session: 'ses_k',
          course: 'c_k',
          rev: 1,
          slide: 's1',
          layer: null,
          obj: null,
          q: null,
          verb: 'slide.enter',
          result: null,
          attempt: null,
          ms: null,
        });
      await sink.flush();
      return performance.now() - t0;
    });
    console.log(`[đo đợt 1 #5] ghi 1000 sự kiện: ${ms.toFixed(0)} ms`);
    expect(ms).toBeLessThan(1000);
    await page.reload();
    await expect(page.getByLabel('Tên course mới')).toBeVisible();
    const evs = await stored(page);
    expect(evs).toHaveLength(1000);
    expect(evs.map((e) => e.seq)).toEqual(Array.from({ length: 1000 }, (_, i) => i + 1));
  });
});

test.describe('đợt 2 · player phát sự kiện', () => {
  async function teach(page: Page) {
    await importSample(page);
    await page.getByTestId('course-item').first().getByRole('button', { name: 'Dạy' }).click();
    await expect(page.getByTestId('player')).toBeVisible();
    await page.waitForFunction(() => !!(window as any).__scPlay?.rt);
  }

  test('#3 kịch bản dạy cố định trên course-mau ra đúng chuỗi sự kiện', async ({ page }) => {
    await teach(page);
    await page.evaluate(() => {
      const { rt } = (window as any).__scPlay;
      rt.interact('click', 'o_go3');
      rt.quizAct('o_t3p', { t: 'set', q: 'q', resp: ['0'] });
      rt.quizAct('o_t3p', { t: 'submit', q: 'q' });
      rt.quizAct('o_t3p', { t: 'reset' });
      rt.quizAct('o_t3p', { t: 'set', q: 'q', resp: ['1'] });
      rt.quizAct('o_t3p', { t: 'submit', q: 'q' });
      rt.goSlide('next');
    });
    await page
      .getByTestId('player')
      .getByRole('button', { name: /^Thoát/ })
      .click();
    await expect(page.getByTestId('player')).toHaveCount(0);
    const evs = await stored(page);
    const line = (e: any) =>
      [e.verb, e.slide, e.layer, e.obj, e.q, e.attempt, e.result?.ok]
        .map((v) => (v === null || v === undefined ? '-' : String(v)))
        .join(' ');
    expect(evs.map(line)).toEqual([
      'session.start - - - - - -',
      'slide.enter sl1 - - - - -',
      'task.open sl1 tk3 - - - -',
      'answer sl1 tk3 o_t3p q 1 -',
      'submit sl1 tk3 o_t3p q 1 false',
      'retry sl1 tk3 o_t3p - - -',
      'answer sl1 tk3 o_t3p q 2 -',
      'submit sl1 tk3 o_t3p q 2 true',
      'task.close sl1 tk3 - - - -',
      'slide.leave sl1 - - - - -',
      'slide.enter sl2 - - - - -',
      'slide.leave sl2 - - - - -',
      'session.end - - - - - -',
    ]);
    // Một buổi, seq liền nhau từ 1, ngữ cảnh cục bộ.
    expect(new Set(evs.map((e) => e.session)).size).toBe(1);
    expect(evs.map((e) => e.seq)).toEqual(evs.map((_, i) => i + 1));
    expect(evs[0]).toMatchObject({ actor: 'local', role: 'teacher', course: 'c_demo', t: null });
    expect(evs[0].x).toEqual({ mode: 'local' });
    expect(evs.at(-1).x).toEqual({ reason: 'user' });
  });

  test('#4 trình soạn và Xem trước không phát sự kiện', async ({ page }) => {
    await openSample(page);
    await page.getByTestId('preview-btn').click();
    await expect(page.getByTestId('player')).toBeVisible();
    const hasLog = await page.evaluate(() => {
      const { rt } = (window as any).__scPlay;
      rt.interact('click', 'o_go3');
      rt.quizAct('o_t3p', { t: 'set', q: 'q', resp: ['1'] });
      rt.quizAct('o_t3p', { t: 'submit', q: 'q' });
      rt.goSlide('next');
      return !!rt.host.log;
    });
    expect(hasLog).toBe(false);
    await page.keyboard.press('Escape');
    expect(await stored(page)).toHaveLength(0);
  });

  test('#6 chuyển slide và bấm đáp án không chậm thêm quá 5 ms (đo 100 lần)', async ({ page }) => {
    await teach(page);
    const r = await page.evaluate(() => {
      const { rt } = (window as any).__scPlay;
      const R = rt.constructor;
      const host = rt.host;
      const off = { ...host, log: undefined };
      const run = (h: unknown) => {
        const x = new R(rt.course, null, h);
        x.start();
        const t0 = performance.now();
        for (let i = 0; i < 100; i++) {
          x.goSlide(i % 2 ? 'prev' : 'next');
          x.quizAct('o_t3p', { t: 'set', q: 'q', resp: [String(i % 3)] });
          x.quizAct('o_t3p', { t: 'submit', q: 'q' });
        }
        return (performance.now() - t0) / 100;
      };
      // Chạy làm nóng rồi đo xen kẽ, lấy trung bình.
      run(off);
      run(host);
      const a: number[] = [];
      const b: number[] = [];
      for (let k = 0; k < 3; k++) {
        a.push(run(off));
        b.push(run(host));
      }
      const avg = (l: number[]) => l.reduce((s, v) => s + v, 0) / l.length;
      return { off: avg(a), on: avg(b) };
    });
    console.log(
      `[đo đợt 2 #6] trung bình một lần (chuyển slide + trả lời): không ghi ${r.off.toFixed(2)} ms, có ghi ${r.on.toFixed(2)} ms`,
    );
    expect(r.on - r.off).toBeLessThanOrEqual(5);
  });
});
