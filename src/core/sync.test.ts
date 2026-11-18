// Mốc 8 đợt 3 (0.8.3): gói thay đổi bài giảng. Thước đo #2–#5 (DE-XUAT-KE-HOACH-MOC-8 mục 5);
// #1 móc vào hồi quy trình duyệt (e2e/fixtures.ts).
import { describe, expect, it } from 'vitest';
import sample from '../../docs/vi-du/course-mau.json';
import { baseLayer } from './courseOps';
import { MemoryStorage } from './storage';
import { EditorStore } from './store';
import {
  canon,
  LocalCourseSync,
  packBytes,
  replayCheck,
  replayPacks,
  type CoursePack,
} from './sync';
import type { Course, Obj } from './types';
import { validateCourse } from './validate';

const course = () => structuredClone(sample) as unknown as Course;

function opened(c: Course = course(), withSync = true) {
  const sync = new LocalCourseSync();
  const store = new EditorStore(new MemoryStorage(), withSync ? sync : undefined);
  let t = 0;
  store.now = () => t;
  store.open(c);
  return { store, sync, base: c, tick: (ms: number) => (t += ms) };
}

/** Đối tượng Text trên layer nền của slide đầu. */
const firstObj = (c: Course) => baseLayer(c.scenes[0].slides[0]).objects[0];

/** Số ngẫu nhiên theo hạt cố định (mulberry32): chuỗi thao tác lặp lại được. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('gói thay đổi: sinh gói', () => {
  it('mỗi lần sửa thành công một gói; seq tăng 1 theo bài; nhãn là tên lệnh', () => {
    const { store, sync, base } = opened();
    store.edit('Đổi tên', (d) => void (d.title = 'A'));
    store.edit('Đổi tên', (d) => void (d.title = 'B'));
    const packs = sync.packs(base.id);
    expect(packs.map((p) => [p.courseId, p.seq, p.label])).toEqual([
      [base.id, 1, 'Đổi tên'],
      [base.id, 2, 'Đổi tên'],
    ]);
    expect(packs[1].patches).toEqual([{ op: 'replace', path: ['title'], value: 'B' }]);
  });

  it('không sinh gói khi: sửa không đổi gì, bị từ chối vì không hợp lệ, bài đã Hoàn thành, không còn gì để hoàn tác', () => {
    const { store, sync, base } = opened();
    store.edit('Không đổi', () => {});
    // Id trùng: sai luật dữ liệu, bị từ chối trước khi nhận.
    expect(
      store.edit('Hỏng', (d) => {
        const l = baseLayer(d.scenes[0].slides[0]);
        l.objects.push({ ...l.objects[0] });
      }),
    ).toBe(false);
    store.undo();
    store.redo();
    expect(sync.count).toBe(0);
    const done = opened({ ...course(), status: 'done' });
    done.store.edit('Đổi tên', (d) => void (d.title = 'A'));
    expect(done.sync.count).toBe(0);
    expect(sync.packs(base.id)).toEqual([]);
  });

  it('hoàn tác / làm lại cũng là gói (bản vá ngược / xuôi); phát lại ra đúng', () => {
    const { store, sync, base } = opened();
    store.edit('Đổi tên', (d) => void (d.title = 'A'));
    store.undo();
    store.redo();
    store.undo();
    const packs = sync.packs(base.id);
    expect(packs.map((p) => p.label)).toEqual([
      'Đổi tên',
      'Hoàn tác: Đổi tên',
      'Làm lại: Đổi tên',
      'Hoàn tác: Đổi tên',
    ]);
    expect(packs[1].patches).toEqual([{ op: 'replace', path: ['title'], value: base.title }]);
    expect(canon(replayPacks(base, packs))).toBe(canon(store.course));
  });

  it('sửa gộp: hoàn tác một bước gỡ cả chuỗi gộp', () => {
    const { store, sync, base, tick } = opened();
    for (const ch of ['a', 'ab', 'abc']) {
      store.edit('Gõ tiêu đề', (d) => void (d.title = ch), { merge: 'title' });
      tick(200);
    }
    store.undo();
    expect(store.course.title).toBe(base.title);
    const packs = sync.packs(base.id);
    expect(packs).toHaveLength(4);
    expect(canon(replayPacks(base, packs))).toBe(canon(store.course));
  });

  it('không có nơi nhận gói thì trình soạn chạy như cũ, không giữ gói', () => {
    const { store } = opened(course(), false);
    expect(store.edit('Đổi tên', (d) => void (d.title = 'A'))).toBe(true);
    store.undo();
    expect(store.course.title).toBe(course().title);
    expect(store.replayRef).toBeNull();
  });

  it('mở lại bài: seq nối tiếp; replayCheck chỉ lấy gói từ lần mở này', () => {
    const { store, sync, base } = opened();
    store.edit('Đổi tên', (d) => void (d.title = 'A'));
    const mid = store.course;
    store.open(mid);
    store.edit('Đổi tên', (d) => void (d.title = 'B'));
    expect(sync.packs(base.id).map((p) => p.seq)).toEqual([1, 2]);
    expect(replayCheck(store.replayRef, sync.packs(base.id))).toEqual({ packs: 1, ok: true });
  });

  it('khóa bài: mở là xin khóa, đóng là trả khóa (bản cục bộ luôn cấp)', async () => {
    const { store, sync, base } = opened();
    expect(await sync.lock('x')).toEqual({ ok: true });
    expect(sync.locked.has(base.id)).toBe(true);
    await store.close();
    expect(sync.locked.has(base.id)).toBe(false);
  });
});

describe('#2 #3 chuỗi 200 thao tác ngẫu nhiên có hoàn tác, làm lại, sửa gộp', () => {
  for (const seed of [1, 2, 3]) {
    it(`hạt ${seed}: sau mỗi gói, phát lại ra đúng bản của trình soạn và hợp lệ với schema`, () => {
      const r = rng(seed);
      const { store, sync, base, tick } = opened();
      const pick = <T>(l: T[]) => l[Math.floor(r() * l.length)];
      /** Bản của trình soạn ngay sau mỗi gói, theo seq. */
      const states = new Map<number, Course>();
      const record = () => {
        const n = sync.count;
        if (n && !states.has(n)) states.set(n, store.course);
      };
      let added = 0;
      for (let i = 0; i < 200; i++) {
        const slide = pick(store.course.scenes[0].slides);
        const layer = baseLayer(slide);
        const objs = layer.objects;
        const op = Math.floor(r() * 9);
        const sid = slide.id;
        const lid = layer.id;
        const lay = (d: Course) =>
          d.scenes[0].slides.find((s) => s.id === sid)!.layers.find((l) => l.id === lid)!;
        if (op === 0) store.undo();
        else if (op === 1) store.redo();
        else if (op === 2 && objs.length) {
          // Kéo: sửa gộp liên tiếp.
          const id = pick(objs).id;
          const steps = 1 + Math.floor(r() * 4);
          for (let k = 0; k < steps; k++) {
            store.edit(
              'Di chuyển',
              (d) => {
                const o = lay(d).objects.find((x) => x.id === id)!;
                o.x += 5;
                o.y += 3;
              },
              { merge: `move:${id}` },
            );
            tick(r() < 0.8 ? 100 : 2000);
          }
        } else if (op === 3) {
          store.edit('Đổi tên course', (d) => void (d.title = `T${i}`), { merge: 'title' });
          tick(500);
        } else if (op === 4) {
          added += 1;
          const o: Obj = {
            id: `o_r${seed}_${added}`,
            type: 'text',
            name: `R${added}`,
            x: 10,
            y: 10,
            w: 100,
            h: 40,
            text: `chữ ${added}`,
          };
          store.edit('Thêm Text', (d) => void lay(d).objects.push(o));
        } else if (op === 5) {
          const mine = objs.filter((o) => o.id.startsWith(`o_r${seed}_`));
          if (mine.length) {
            const id = pick(mine).id;
            store.edit('Xóa', (d) => {
              const l = lay(d);
              l.objects = l.objects.filter((o) => o.id !== id);
            });
          }
        } else if (op === 6 && objs.length > 1) {
          // Đổi thứ tự lớp: chuyển đối tượng đầu xuống cuối.
          store.edit('Đưa xuống dưới cùng', (d) => {
            const l = lay(d);
            l.objects.push(l.objects.shift()!);
          });
        } else if (op === 7 && objs.length) {
          const id = pick(objs).id;
          const color = pick(['#ff0000', '#00aa00', 'token:color.primary']);
          store.edit('Đổi màu nền', (d) => {
            const o = lay(d).objects.find((x) => x.id === id)!;
            o.style = { ...o.style, fill: color };
          });
        } else if (op === 8 && objs.length) {
          const id = pick(objs).id;
          store.edit('Ẩn / hiện', (d) => {
            const o = lay(d).objects.find((x) => x.id === id)!;
            if (o.hidden) delete o.hidden;
            else o.hidden = true;
          });
        }
        record();
      }
      const packs = sync.packs(base.id);
      expect(packs.length).toBeGreaterThan(100);
      expect(packs.map((p) => p.seq)).toEqual(packs.map((_, i) => i + 1));
      expect(packs.some((p) => p.label.startsWith('Hoàn tác'))).toBe(true);
      expect(packs.some((p) => p.label.startsWith('Làm lại'))).toBe(true);
      // Phát lại từng gói như máy chủ: mỗi bản trung gian hợp lệ và giống bản của trình soạn.
      let c = base;
      for (const p of packs) {
        c = replayPacks(c, [p]);
        expect(validateCourse(c).ok, `gói ${p.seq} "${p.label}"`).toBe(true);
        const want = states.get(p.seq);
        if (want) expect(canon(c), `gói ${p.seq}`).toBe(canon(want));
      }
      expect(canon(c)).toBe(canon(store.course));
      expect(replayCheck(store.replayRef, packs)).toEqual({ packs: packs.length, ok: true });
    });
  }
});

describe('#4 #5 không chậm, gói nhỏ', () => {
  it('#4 một lần edit trên course-mau tăng ≤ 20% và dưới 16 ms (đo 500 lần)', () => {
    const run = (withSync: boolean) => {
      const { store } = opened(course(), withSync);
      const t0 = performance.now();
      for (let i = 0; i < 500; i++)
        store.edit('Di chuyển', (d) => {
          const o = firstObj(d);
          o.x = (o.x + 1) % 50;
        });
      return (performance.now() - t0) / 500;
    };
    run(false);
    run(true);
    const off: number[] = [];
    const on: number[] = [];
    for (let k = 0; k < 5; k++) {
      off.push(run(false));
      on.push(run(true));
    }
    const best = (l: number[]) => Math.min(...l);
    const a = best(off);
    const b = best(on);
    console.log(
      `[đo đợt 3 #4] một lần edit: không gói ${a.toFixed(3)} ms, có gói ${b.toFixed(3)} ms (+${(((b - a) / a) * 100).toFixed(1)}%)`,
    );
    expect(b).toBeLessThan(16);
    expect(b).toBeLessThanOrEqual(a * 1.2);
  });

  it('#5 cỡ trung bình một gói ≤ 2 KB với kéo, gõ chữ, đổi màu', () => {
    const { store, sync, base, tick } = opened();
    const id = firstObj(base).id;
    const at = (d: Course) => baseLayer(d.scenes[0].slides[0]).objects.find((o) => o.id === id)!;
    for (let i = 0; i < 20; i++) {
      store.edit(
        'Di chuyển',
        (d) => {
          at(d).x += 4;
          at(d).y += 2;
        },
        { merge: 'kéo' },
      );
      tick(1600);
    }
    let text = '';
    for (const ch of 'Bài học hôm nay: phép cộng trong phạm vi 10') {
      text += ch;
      store.edit('Sửa chữ', (d) => void (at(d).text = text), { merge: 'gõ' });
      tick(1600);
    }
    for (const c of ['#ff0000', '#00aa00', '#0000ff', 'token:color.primary']) {
      store.edit('Đổi màu chữ', (d) => void (at(d).style = { ...at(d).style, color: c }));
    }
    const packs: CoursePack[] = sync.packs(base.id);
    const avg = packs.reduce((s, p) => s + packBytes(p), 0) / packs.length;
    const max = Math.max(...packs.map(packBytes));
    console.log(
      `[đo đợt 3 #5] ${packs.length} gói, cỡ trung bình ${avg.toFixed(0)} byte, lớn nhất ${max} byte`,
    );
    expect(avg).toBeLessThanOrEqual(2048);
    expect(sync.bytes).toBe(packs.reduce((s, p) => s + packBytes(p), 0));
  });
});
