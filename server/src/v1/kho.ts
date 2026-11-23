// Giáo trình theo trường của mốc 11 (SPEC §11.5 bản 2): `curricula.data` = `{ units: [{ id, name, lessons:
// [id bài] }] }`. Mốc 12 đợt 2: bài trỏ tới là mục đã duyệt của thư viện chung (`sys`). Đợt 3 thay bằng cây
// giáo trình chung ở `sys` (Học vụ quản).
import { randomHex } from '../secret';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';
import { sys } from './library';

const now = () => Date.now();
const store = (c: Ctx) => c.db!;
const ID = /^[\w-]{1,64}$/;

// ---------- Giáo trình ----------

interface CurriculumRow {
  id: string;
  name: string;
  data: string;
  updated_at: number;
}
interface Unit {
  id: string;
  name: string;
  lessons: string[];
}
const MAX_UNITS = 200;
const MAX_LESSONS = 200;

const curriculumOut = (r: CurriculumRow) => ({
  id: r.id,
  name: r.name,
  units: (JSON.parse(r.data) as { units?: Unit[] }).units ?? [],
  updatedAt: r.updated_at,
});

function readName(v: unknown, what: string) {
  const name = str(v, 200).trim();
  if (!name) throw fail(400, 'name', `Thiếu tên ${what}.`);
  return name;
}

/** Kiểm cấu trúc `units` (§11.5) và mọi bài trỏ tới đều có trong trường. */
async function readUnits(c: Ctx, v: unknown): Promise<Unit[]> {
  if (!Array.isArray(v) || v.length > MAX_UNITS)
    throw fail(400, 'units', 'Danh sách Unit không hợp lệ.');
  const units: Unit[] = v.map((u: unknown) => {
    const o = (u ?? {}) as Record<string, unknown>;
    const id = str(o.id, 64);
    if (!ID.test(id)) throw fail(400, 'units', 'Unit thiếu mã.');
    const lessons = o.lessons;
    if (!Array.isArray(lessons) || lessons.length > MAX_LESSONS)
      throw fail(400, 'units', `Unit "${str(o.name)}" có danh sách bài không hợp lệ.`);
    return {
      id,
      name: readName(o.name, 'Unit'),
      lessons: lessons.map((x) => {
        const s = str(x, 64);
        if (!ID.test(s)) throw fail(400, 'units', 'Mã bài không hợp lệ.');
        return s;
      }),
    };
  });
  const ids = [...new Set(units.flatMap((u) => u.lessons))];
  if (ids.length) {
    const have = new Set(
      (
        await sys(c).all<{ id: string }>(
          `SELECT id FROM library_items WHERE status = 'approved' AND deleted_at IS NULL
           AND id IN (${ids.map(() => '?').join(',')})`,
          ids,
        )
      ).map((r) => r.id),
    );
    const miss = ids.filter((id) => !have.has(id));
    if (miss.length) throw fail(422, 'lesson', 'Có bài không còn trong thư viện chung.', { miss });
  }
  return units;
}

async function curriculumOf(c: Ctx): Promise<CurriculumRow> {
  const row = await store(c).first<CurriculumRow>('SELECT * FROM curricula WHERE id = ?', [
    c.params.cuid,
  ]);
  if (!row) throw fail(404, 'curriculum', 'Không có giáo trình này.');
  return row;
}

// ---------- đường dẫn ----------

export const KHO_H: Record<string, Handler> = {
  // Giáo trình
  async curricula(c) {
    const rows = await store(c).all<CurriculumRow>('SELECT * FROM curricula ORDER BY name');
    return rows.map(curriculumOut);
  },
  async curriculumCreate(c) {
    const row: CurriculumRow = {
      id: `cu_${randomHex(6)}`,
      name: readName(c.body.name, 'giáo trình'),
      data: JSON.stringify({ units: [] }),
      updated_at: now(),
    };
    await store(c).run('INSERT INTO curricula (id, name, data, updated_at) VALUES (?, ?, ?, ?)', [
      row.id,
      row.name,
      row.data,
      row.updated_at,
    ]);
    return curriculumOut(row);
  },
  async curriculumPut(c) {
    const old = await curriculumOf(c);
    const name = readName(c.body.name, 'giáo trình');
    const units = await readUnits(c, c.body.units);
    const row = { ...old, name, data: JSON.stringify({ units }), updated_at: now() };
    await store(c).run('UPDATE curricula SET name = ?, data = ?, updated_at = ? WHERE id = ?', [
      row.name,
      row.data,
      row.updated_at,
      row.id,
    ]);
    return curriculumOut(row);
  },
  /** Xóa giáo trình (app hỏi xác nhận, SPEC 8.8). Bài trong Kho bài không bị đụng. */
  async curriculumDelete(c) {
    const row = await curriculumOf(c);
    await store(c).run('DELETE FROM curricula WHERE id = ?', [row.id]);
    return { ok: true };
  },
};
