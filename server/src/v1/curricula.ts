// Kho giáo trình (mốc 12 đợt 3; bản 3.2 đợt 3: KIEN-TRUC 12.8 D2; SPEC §11.5 bản 3.2): Giáo trình › Level ›
// Unit › Lesson (`src/core/curriculumData.ts`). Lesson có mã (duy nhất trong giáo trình), bài chính và set tài
// nguyên là **con trỏ** tới dòng bài của thư viện (`origin_id`), không chép; lớp dùng bản đã duyệt mới nhất.
// Unit có định mức buổi (tham khảo). Mốc giữa / cuối kỳ sau một Unit. Học vụ sửa (Admin thay khi cần); giáo
// viên, Vận hành xem. Một mục có thể nằm ở nhiều lesson, nhiều set của nhiều giáo trình (một dòng lưu).
// Gỡ mục khỏi thư viện (Học vụ "Gỡ…") thì lesson / set trỏ tới nó báo "thiếu bài", không lỗi.
import {
  allRefs,
  allUnits,
  duplicateCode,
  fromApi,
  normalizeData,
  toApi,
  type CData,
} from '../../../src/core/curriculumData';
import { schoolDb } from '../schoolDb';
import { randomHex } from '../secret';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';
import { moveStatus, sys, type ItemRow } from './library';

const now = () => Date.now();
const MAX_UNITS = 200;
const MAX_LESSONS = 200;
const MAX_SET = 50;

interface CurriculumRow {
  id: string;
  name: string;
  data: string;
  updated_at: number;
}

const parse = (r: CurriculumRow): CData => normalizeData(r.data, r.name);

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

/** Giáo trình cho app (dạng `toApi`); `items` cho biết bản đang dùng của mọi con trỏ (null = thiếu bài). */
async function out(c: Ctx, rows: CurriculumRow[]) {
  const parsed = rows.map((r) => ({ r, d: parse(r) }));
  const have = await approvedByOrigin(
    c,
    parsed.flatMap(({ d }) => allRefs(d)),
  );
  return parsed.map(({ r, d }) => ({
    id: r.id,
    name: r.name,
    ...toApi(d),
    items: Object.fromEntries(
      allRefs(d).map((ref) => {
        const it = have.get(ref);
        return [
          ref,
          it
            ? {
                id: it.id,
                title: it.title,
                kind: it.kind,
                rev: it.rev,
                ratio: it.ratio,
                visibility: it.visibility,
              }
            : null,
        ];
      }),
    ),
    updatedAt: r.updated_at,
  }));
}

/**
 * Lesson vừa chọn bài chính mà chưa có set: lấy set của bài ở thư viện (các mục con đang chia sẻ) làm set ban
 * đầu; sau đó hai bên sửa riêng.
 */
async function fillSets(c: Ctx, data: CData, old: CData | null) {
  const had = new Set(old ? allUnits(old).flatMap((u) => u.lessons.map((k) => k.ref)) : []);
  const fresh = allUnits(data)
    .flatMap((u) => u.lessons)
    .filter((k) => !had.has(k.ref) && !k.set.length);
  if (!fresh.length) return;
  const links = await sys(c).all<{ child: string; parent: string }>(
    'SELECT child, parent FROM library_sets ORDER BY parent, pos',
  );
  if (!links.length) return;
  const approved = await approvedByOrigin(
    c,
    links.map((l) => l.child),
  );
  const shared = (ref: string) => {
    const r = approved.get(ref);
    return !!r && r.visibility !== 'private';
  };
  for (const k of fresh)
    k.set = links
      .filter((l) => l.parent === k.ref && shared(l.child))
      .slice(0, MAX_SET)
      .map((l) => ({ ref: l.child, kind: 'pointer' as const }));
}

function readName(v: unknown, what: string) {
  const name = str(v, 200).trim();
  if (!name) throw fail(400, 'name', `Thiếu tên ${what}.`);
  return name;
}

/**
 * Đọc giáo trình từ thân yêu cầu (dạng `toApi`; nhận cả dạng cũ có `sessions` / `counts`, Q4). Con trỏ mới thêm
 * (bài chính hoặc set) phải trỏ tới mục có trong thư viện; bài Riêng tư của giáo viên thì thành Theo giáo
 * trình (D1). Con trỏ đã có từ trước mà mục bị gỡ thì giữ (báo thiếu bài).
 */
async function readData(
  c: Ctx,
  body: Record<string, unknown>,
  name: string,
  old: CData | null,
): Promise<CData> {
  if (!Array.isArray(body.units) || body.units.length > MAX_UNITS)
    throw fail(400, 'units', 'Danh sách Unit không hợp lệ.');
  for (const u of body.units as Record<string, unknown>[]) {
    if (!/^[\w-]{1,64}$/.test(str(u?.id, 64))) throw fail(400, 'units', 'Unit thiếu mã.');
    if (!Array.isArray(u?.lessons) || u.lessons.length > MAX_LESSONS)
      throw fail(400, 'units', `Unit "${str(u?.name)}" có danh sách bài không hợp lệ.`);
    for (const l of u.lessons as unknown[]) {
      const ref = typeof l === 'string' ? l : str((l as { ref?: unknown } | null)?.ref, 64);
      if (!/^[\w-]{1,64}$/.test(ref)) throw fail(400, 'units', 'Mã bài không hợp lệ.');
    }
    if (!str(u?.name, 200).trim()) throw fail(400, 'name', 'Thiếu tên Unit.');
  }
  const data = fromApi(body, name, old);
  if (allUnits(data).some((u) => u.lessons.some((k) => k.set.length > MAX_SET)))
    throw fail(400, 'set', `Mỗi set tối đa ${MAX_SET} mục.`);
  const dup = duplicateCode(data);
  if (dup) throw fail(400, 'code', `Mã lesson "${dup}" bị trùng trong giáo trình.`);
  const had = new Set(old ? allRefs(old) : []);
  const fresh = allRefs(data).filter((r) => !had.has(r));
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
        { miss: none },
      );
  }
  await fillSets(c, data, old);
  const unitIds = new Set(allUnits(data).map((u) => u.id));
  const milestones: CData['milestones'] = [];
  for (const m of Array.isArray(body.milestones) ? (body.milestones as unknown[]) : []) {
    const o = (m ?? {}) as Record<string, unknown>;
    if (o.kind !== 'mid' && o.kind !== 'final')
      throw fail(400, 'milestones', 'Mốc kỳ phải là giữa kỳ hoặc cuối kỳ.');
  }
  for (const m of data.milestones) {
    // Unit đã bị xóa thì bỏ mốc theo.
    if (!unitIds.has(m.after)) continue;
    if (milestones.some((x) => x.kind === m.kind))
      throw fail(400, 'milestones', 'Mỗi giáo trình một mốc giữa kỳ, một mốc cuối kỳ.');
    milestones.push(m);
  }
  return { ...data, milestones };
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
    const name = readName(c.body.name, 'giáo trình');
    const row: CurriculumRow = {
      id: `cu_${randomHex(6)}`,
      name,
      data: JSON.stringify(normalizeData({ code: str(c.body.code, 12) }, name)),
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
    const data = await readData(c, c.body, name, parse(old));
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
  /**
   * Lớp đang dùng giáo trình (bản 3.2 đợt 3): mọi trường, lớp đang mở có nhánh trỏ tới giáo trình, kèm số buổi
   * đã dạy của lớp. Chỉ tên lớp và số đếm (K4: không dữ liệu học sinh).
   */
  async curriculumClasses(c) {
    const row = await rowOf(c);
    const schools = await sys(c).all<{ id: string; name: string }>(
      "SELECT id, name FROM schools WHERE status != 'deleted' ORDER BY name",
    );
    const list: { school: string; classId: string; name: string; done: number }[] = [];
    for (const sc of schools) {
      const rows = await schoolDb(c.env.SCHOOL_DB, sc.id).all<{
        id: string;
        name: string;
        done: number;
      }>(
        `SELECT k.id, k.name, (SELECT count(*) FROM sessions s WHERE s.class_id = k.id AND s.status = 'done')
         AS done FROM class_curricula x JOIN classes k ON k.id = x.class_id
         WHERE x.curriculum_id = ? AND k.status = 'open' ORDER BY k.name`,
        [row.id],
      );
      for (const r of rows)
        list.push({ school: sc.name, classId: r.id, name: r.name, done: r.done });
    }
    return list;
  },
};
