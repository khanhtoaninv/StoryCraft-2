// Cây giáo trình chung (mốc 12 đợt 3; SPEC §11.5 bản 3.0; KIEN-TRUC 12.1, 12.2): Giáo trình › Unit › Lesson,
// mỗi lesson là **tham chiếu** tới một dòng bài của thư viện chung (`origin_id`), không chép; lớp dùng bản đã
// duyệt mới nhất. Đánh dấu mốc giữa kỳ / cuối kỳ sau một unit. Học vụ sửa (Admin thay khi cần); giáo viên,
// Vận hành xem. Một mục có thể nằm ở nhiều lesson của nhiều giáo trình.
// Gỡ mục khỏi thư viện (Học vụ "Gỡ…") thì lesson trỏ tới nó báo "thiếu bài", không lỗi.
import { randomHex } from '../secret';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';
import { moveStatus, sys, type ItemRow } from './library';

const now = () => Date.now();
const ID = /^[\w-]{1,64}$/;
const MAX_UNITS = 200;
const MAX_LESSONS = 200;

interface Lesson {
  ref: string;
  /** Số buổi của lesson (S2b; mặc định 1). */
  sessions?: number;
}
interface Unit {
  id: string;
  name: string;
  lessons: Lesson[];
}
interface Milestone {
  kind: 'mid' | 'final';
  after: string;
}
interface Data {
  units: Unit[];
  milestones: Milestone[];
}
interface CurriculumRow {
  id: string;
  name: string;
  data: string;
  updated_at: number;
}

const parse = (r: CurriculumRow): Data => {
  const d = JSON.parse(r.data) as Partial<Data>;
  return { units: d.units ?? [], milestones: d.milestones ?? [] };
};

/** Bản đã duyệt mới nhất của từng dòng bài `refs` (thiếu thì không có trong bảng trả về). */
export async function approvedByOrigin(c: Ctx, refs: string[]) {
  const out = new Map<string, ItemRow>();
  const list = [...new Set(refs)];
  for (let i = 0; i < list.length; i += 90) {
    const part = list.slice(i, i + 90);
    const rows = await sys(c).all<ItemRow>(
      `SELECT * FROM library_items WHERE status = 'approved' AND deleted_at IS NULL
       AND origin_id IN (${part.map(() => '?').join(',')}) ORDER BY rev`,
      part,
    );
    for (const r of rows) out.set(r.origin_id, r);
  }
  return out;
}

/** Giáo trình cho app: lesson là mã dòng bài; `items` cho biết bản đang dùng (null = thiếu bài). */
async function out(c: Ctx, rows: CurriculumRow[]) {
  const parsed = rows.map((r) => ({ r, d: parse(r) }));
  const refs = parsed.flatMap(({ d }) => d.units.flatMap((u) => u.lessons.map((l) => l.ref)));
  const have = await approvedByOrigin(c, refs);
  return parsed.map(({ r, d }) => ({
    id: r.id,
    name: r.name,
    units: d.units.map((u) => ({
      id: u.id,
      name: u.name,
      lessons: u.lessons.map((l) => l.ref),
      counts: u.lessons.map((l) => l.sessions ?? 1),
    })),
    milestones: d.milestones,
    items: Object.fromEntries(
      [...new Set(d.units.flatMap((u) => u.lessons.map((l) => l.ref)))].map((ref) => {
        const it = have.get(ref);
        return [
          ref,
          it ? { id: it.id, title: it.title, kind: it.kind, rev: it.rev, ratio: it.ratio } : null,
        ];
      }),
    ),
    updatedAt: r.updated_at,
  }));
}

function readName(v: unknown, what: string) {
  const name = str(v, 200).trim();
  if (!name) throw fail(400, 'name', `Thiếu tên ${what}.`);
  return name;
}

/**
 * Kiểm `units` và `milestones`. Lesson nhận mã dòng bài (chuỗi) hoặc `{ ref }`. Lesson mới thêm phải trỏ tới
 * mục đã duyệt; lesson đã có từ trước mà mục bị gỡ khỏi thư viện thì giữ (báo thiếu bài).
 */
async function readData(c: Ctx, body: Record<string, unknown>, old: Data | null): Promise<Data> {
  const v = body.units;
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
      lessons: lessons.map((x, i) => {
        const ref = typeof x === 'string' ? str(x, 64) : str((x as Lesson | null)?.ref, 64);
        if (!ID.test(ref)) throw fail(400, 'units', 'Mã bài không hợp lệ.');
        // S2b: số buổi của lesson: `{ ref, sessions }` hoặc mảng `counts` song song với `lessons`.
        const raw =
          typeof x === 'object' && x !== null
            ? Number((x as Lesson).sessions)
            : Array.isArray(o.counts)
              ? Number(o.counts[i])
              : 1;
        const n = Number.isInteger(raw) && raw >= 1 && raw <= 10 ? raw : 1;
        return n > 1 ? { ref, sessions: n } : { ref };
      }),
    };
  });
  const had = new Set(old?.units.flatMap((u) => u.lessons.map((l) => l.ref)) ?? []);
  const fresh = [...new Set(units.flatMap((u) => u.lessons.map((l) => l.ref)))].filter(
    (r) => !had.has(r),
  );
  if (fresh.length) {
    const ok = await approvedByOrigin(c, fresh);
    const miss = fresh.filter((r) => !ok.has(r));
    // Bản 3.2 D1: Học vụ đưa bài Riêng tư (chưa duyệt) của giáo viên vào lesson: bài thành Theo giáo trình,
    // khóa nội dung như bài đã duyệt; chủ bài vẫn là giáo viên.
    const none: string[] = [];
    for (const ref of miss) {
      const row = await sys(c).first<ItemRow>(
        'SELECT * FROM library_items WHERE origin_id = ? AND deleted_at IS NULL ORDER BY rev DESC LIMIT 1',
        [ref],
      );
      if (!row || row.status === 'pending') none.push(ref);
      else
        await moveStatus(c, row, 'approved', { note: row.review_note, visibility: 'curriculum' });
    }
    if (none.length)
      throw fail(
        422,
        'lesson',
        'Chỉ gắn được bài có trong thư viện (bài đang chờ duyệt thì duyệt trước).',
        {
          miss: none,
        },
      );
  }
  const unitIds = new Set(units.map((u) => u.id));
  const ms = Array.isArray(body.milestones) ? body.milestones : (old?.milestones ?? []);
  const milestones: Milestone[] = [];
  for (const m of ms as unknown[]) {
    const o = (m ?? {}) as Record<string, unknown>;
    const kind = o.kind === 'mid' || o.kind === 'final' ? o.kind : null;
    const after = str(o.after, 64);
    if (!kind) throw fail(400, 'milestones', 'Mốc kỳ phải là giữa kỳ hoặc cuối kỳ.');
    // Unit đã bị xóa thì bỏ mốc theo.
    if (!unitIds.has(after)) continue;
    if (milestones.some((x) => x.kind === kind))
      throw fail(400, 'milestones', 'Mỗi giáo trình một mốc giữa kỳ, một mốc cuối kỳ.');
    milestones.push({ kind, after });
  }
  return { units, milestones };
}

async function rowOf(c: Ctx): Promise<CurriculumRow> {
  const row = await sys(c).first<CurriculumRow>('SELECT * FROM curricula WHERE id = ?', [
    c.params.cuid,
  ]);
  if (!row) throw fail(404, 'curriculum', 'Không có giáo trình này.');
  return row;
}

export const CURRICULUM_H: Record<string, Handler> = {
  async curricula(c) {
    return out(c, await sys(c).all<CurriculumRow>('SELECT * FROM curricula ORDER BY name'));
  },
  async curriculumCreate(c) {
    const row: CurriculumRow = {
      id: `cu_${randomHex(6)}`,
      name: readName(c.body.name, 'giáo trình'),
      data: JSON.stringify({ units: [], milestones: [] } satisfies Data),
      updated_at: now(),
    };
    await sys(c).run('INSERT INTO curricula (id, name, data, updated_at) VALUES (?, ?, ?, ?)', [
      row.id,
      row.name,
      row.data,
      row.updated_at,
    ]);
    return (await out(c, [row]))[0];
  },
  async curriculumPut(c) {
    const old = await rowOf(c);
    const name = readName(c.body.name, 'giáo trình');
    const data = await readData(c, c.body, parse(old));
    const row = { ...old, name, data: JSON.stringify(data), updated_at: now() };
    await sys(c).run('UPDATE curricula SET name = ?, data = ?, updated_at = ? WHERE id = ?', [
      row.name,
      row.data,
      row.updated_at,
      row.id,
    ]);
    return (await out(c, [row]))[0];
  },
  /** Xóa giáo trình (app hỏi xác nhận, SPEC 8.8). Mục trong thư viện không bị đụng. */
  async curriculumDelete(c) {
    const row = await rowOf(c);
    await sys(c).run('DELETE FROM curricula WHERE id = ?', [row.id]);
    return { ok: true };
  },
};
