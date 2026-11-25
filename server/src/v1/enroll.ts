// Xếp lớp ở mục Học sinh (mốc 12 bản 3.2 đợt 4; KIEN-TRUC 12.8 D3, D4; SPEC §15 bản 3.2). Mọi thao tác có
// ngày hiệu lực (`date` `YYYY-MM-DD`, trống = hôm nay) và chỉ thêm / đóng dòng `student_classes`, không xóa
// (`src/core/rosterAt.ts`). Không có đường xóa học sinh: "Ngừng học tất cả các lớp" đặt `students.status =
// 'stopped'`, hồ sơ giữ.
// - Gán lớp (nhiều em một lớp), Bảo lưu / Mở lại, Ngừng học (một lớp hoặc tất cả), lý do ghi `note`.
// - Chuyển lớp (`class_transfers`): Vận hành đăng ký thì hiệu lực ngay theo ngày (người đăng ký là người duyệt,
//   Q7); giáo viên lớp đăng ký thì chờ Vận hành duyệt.
import { atLocal, localDate } from '../../../src/core/schedule';
import {
  changeAt,
  type EnrollOp,
  type EnrollRow,
  type EnrollStatus,
} from '../../../src/core/rosterAt';
import { can } from '../can';
import type { SchoolStore, Stmt } from '../schoolDb';
import { randomHex } from '../secret';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';

const now = () => Date.now();

/** Ngày hiệu lực → mốc 0 giờ (giờ địa phương); trống = hôm nay. */
export function dayOf(v: unknown): { date: string; at: number } {
  const raw = str(v, 10);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : localDate(now());
  return { date, at: atLocal(date, '00:00') };
}

async function rowsOf(store: SchoolStore, studentIds: string[]): Promise<EnrollRow[]> {
  if (!studentIds.length) return [];
  return store.all<EnrollRow>(
    `SELECT student_id, class_id, status, from_at, to_at, note FROM student_classes
     WHERE student_id IN (${studentIds.map(() => '?').join(',')})`,
    studentIds,
  );
}

const toStmt = (o: EnrollOp): Stmt =>
  o.kind === 'insert'
    ? {
        sql: 'INSERT OR REPLACE INTO student_classes (student_id, class_id, from_at, to_at, status, note) VALUES (?, ?, ?, NULL, ?, ?)',
        params: [o.row.student_id, o.row.class_id, o.row.from_at, o.row.status, o.row.note ?? null],
      }
    : o.kind === 'close'
      ? {
          sql: 'UPDATE student_classes SET to_at = ? WHERE student_id = ? AND class_id = ? AND from_at = ? AND to_at IS NULL',
          params: [o.to_at, o.student_id, o.class_id, o.from_at],
        }
      : {
          sql: 'UPDATE student_classes SET status = ?, note = coalesce(?, note) WHERE student_id = ? AND class_id = ? AND from_at = ? AND to_at IS NULL',
          params: [o.status, o.note, o.student_id, o.class_id, o.from_at],
        };

/** Đổi trạng thái của các em ở các lớp từ ngày `at`; trả số cặp (em, lớp) đã đổi. */
export async function changeMany(
  store: SchoolStore,
  pairs: { studentId: string; classId: string }[],
  to: EnrollStatus | null,
  at: number,
  note: string | null,
): Promise<number> {
  const rows = await rowsOf(store, [...new Set(pairs.map((p) => p.studentId))]);
  const ops: EnrollOp[] = [];
  let n = 0;
  for (const p of pairs) {
    const o = changeAt(rows, p.studentId, p.classId, to, at, note);
    if (o.length) n++;
    ops.push(...o);
  }
  if (ops.length) await store.batch(ops.map(toStmt));
  return n;
}

/** Chuyển lớp từ ngày `at`: rời lớp cũ, vào lớp mới (đang học). */
export async function moveAt(
  store: SchoolStore,
  studentId: string,
  from: string,
  to: string,
  at: number,
) {
  const rows = await rowsOf(store, [studentId]);
  const ops = [
    ...changeAt(rows, studentId, from, null, at),
    ...changeAt(rows, studentId, to, 'active', at),
  ];
  if (ops.length) await store.batch(ops.map(toStmt));
}

function ids(v: unknown): string[] {
  return Array.isArray(v) ? [...new Set(v.map((x) => str(x, 64)).filter(Boolean))] : [];
}

async function openClass(c: Ctx, id: string) {
  const k = await c.db!.first<{ id: string; status: string; name: string }>(
    'SELECT id, status, name FROM classes WHERE id = ?',
    [id],
  );
  if (!k) throw fail(404, 'class', 'Không có lớp này.');
  if (k.status !== 'open') throw fail(409, 'archived', 'Lớp đã lưu trữ: chỉ xem.');
  return k;
}

async function mustStudents(c: Ctx, list: string[]) {
  if (!list.length) throw fail(400, 'student', 'Chưa chọn học sinh.');
  const have = await c.db!.all<{ id: string }>(
    `SELECT id FROM students WHERE id IN (${list.map(() => '?').join(',')})`,
    list,
  );
  if (have.length !== list.length) throw fail(400, 'student', 'Có học sinh không thuộc trường.');
}

/** Các lớp đang mở (chưa đóng) của em: lựa chọn "tất cả các lớp". */
async function openClassesOf(c: Ctx, studentId: string): Promise<string[]> {
  return (
    await c.db!.all<{ class_id: string }>(
      'SELECT DISTINCT class_id FROM student_classes WHERE student_id = ? AND to_at IS NULL',
      [studentId],
    )
  ).map((r) => r.class_id);
}

interface TransferRow {
  id: string;
  kind: string;
  student_id: string;
  from_class: string | null;
  to_class: string | null;
  effective_date: string;
  note: string | null;
  requested_by: string;
  approved_by: string | null;
  status: string;
  at: number;
}

export const ENROLL_H: Record<string, Handler> = {
  /** Gán lớp: nhiều em vào một lớp từ ngày hiệu lực; gán thêm lớp không làm mất lớp khác. */
  async enrollMany(c) {
    const list = ids(c.body.studentIds);
    await mustStudents(c, list);
    const k = await openClass(c, str(c.body.classId, 64));
    const { at } = dayOf(c.body.date);
    const added = await changeMany(
      c.db!,
      list.map((studentId) => ({ studentId, classId: k.id })),
      'active',
      at,
      null,
    );
    // Em đã ngừng học tất cả mà được gán lại thì học tiếp.
    await c.db!.run(
      `UPDATE students SET status = 'active' WHERE status = 'stopped' AND id IN (${list.map(() => '?').join(',')})`,
      list,
    );
    return { ok: true, added };
  },

  /**
   * Bảo lưu (`paused`), Mở lại (`active`), Ngừng học (`stopped`) ở một lớp hoặc mọi lớp đang mở (`classId:
   * 'all'`); lý do ghi vào dòng. Ngừng học tất cả: hồ sơ thành `stopped` (không xóa).
   */
  async enrollStatus(c) {
    const list = ids(c.body.studentIds);
    await mustStudents(c, list);
    const to = str(c.body.status, 10) as EnrollStatus;
    if (!['active', 'paused', 'stopped'].includes(to))
      throw fail(400, 'status', 'Trạng thái phải là đang học, bảo lưu hoặc ngừng học.');
    const { at } = dayOf(c.body.date);
    const cid = str(c.body.classId, 64);
    const reason = str(c.body.reason, 500).trim() || null;
    if (cid !== 'all') await openClass(c, cid);
    const pairs: { studentId: string; classId: string }[] = [];
    for (const s of list)
      for (const k of cid === 'all' ? await openClassesOf(c, s) : [cid])
        pairs.push({ studentId: s, classId: k });
    const n = await changeMany(c.db!, pairs, to, at, reason);
    if (to === 'stopped' && cid === 'all')
      await c.db!.run(
        `UPDATE students SET status = 'stopped' WHERE id IN (${list.map(() => '?').join(',')})`,
        list,
      );
    return { ok: true, changed: n };
  },

  /**
   * Đăng ký chuyển lớp (lớp cũ ở đường `:cid`). Người có quyền lập lớp (Vận hành) đăng ký thì hiệu lực ngay theo
   * ngày (người đăng ký là người duyệt, Q7); giáo viên lớp đăng ký thì chờ Vận hành duyệt.
   */
  async transferCreate(c) {
    const from = c.params.cid;
    const studentId = str(c.body.studentId, 64);
    await mustStudents(c, [studentId]);
    const to = await openClass(c, str(c.body.toClass, 64));
    if (to.id === from) throw fail(400, 'class', 'Chọn lớp khác lớp hiện tại.');
    const inFrom = await c.db!.first(
      'SELECT 1 FROM student_classes WHERE student_id = ? AND class_id = ? AND to_at IS NULL',
      [studentId, from],
    );
    if (!inFrom) throw fail(400, 'student', 'Học sinh không ở lớp này.');
    const { date, at } = dayOf(c.body.date);
    const direct = can(c.principal!, 'class.manage');
    const id = `tr_${randomHex(6)}`;
    await c.db!.run(
      `INSERT INTO class_transfers (id, kind, student_id, from_class, to_class, effective_date, note,
       requested_by, approved_by, status, at) VALUES (?, 'transfer', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        studentId,
        from,
        to.id,
        date,
        str(c.body.note, 500).trim() || null,
        c.user!.id,
        direct ? c.user!.id : null,
        direct ? 'approved' : 'pending',
        now(),
      ],
    );
    if (direct) await moveAt(c.db!, studentId, from, to.id, at);
    return { ok: true, id, status: direct ? 'approved' : 'pending' };
  },

  /** Yêu cầu chuyển lớp (mặc định đang chờ duyệt), kèm tên em và lớp. */
  async transfers(c) {
    const st = str(c.url.searchParams.get('status'), 20) || 'pending';
    const rows = await c.db!.all<TransferRow & { name: string }>(
      `SELECT t.*, s.display_name AS name FROM class_transfers t JOIN students s ON s.id = t.student_id
       WHERE t.status = ? ORDER BY t.at DESC LIMIT 200`,
      [st],
    );
    return rows.map((r) => ({
      id: r.id,
      studentId: r.student_id,
      studentName: r.name,
      fromClass: r.from_class,
      toClass: r.to_class,
      date: r.effective_date,
      note: r.note,
      requestedBy: r.requested_by,
      approvedBy: r.approved_by,
      status: r.status,
      at: r.at,
    }));
  },

  /** Vận hành duyệt / từ chối yêu cầu chuyển lớp; duyệt thì hiệu lực theo ngày đã đăng ký. */
  async transferDecide(c) {
    const t = await c.db!.first<TransferRow>('SELECT * FROM class_transfers WHERE id = ?', [
      c.params.tid,
    ]);
    if (!t) throw fail(404, 'transfer', 'Không có yêu cầu này.');
    if (t.status !== 'pending') throw fail(409, 'status', 'Yêu cầu đã được xử lý.');
    const ok = c.body.approve === true;
    await c.db!.run('UPDATE class_transfers SET status = ?, approved_by = ? WHERE id = ?', [
      ok ? 'approved' : 'rejected',
      c.user!.id,
      t.id,
    ]);
    if (ok && t.from_class && t.to_class)
      await moveAt(
        c.db!,
        t.student_id,
        t.from_class,
        t.to_class,
        atLocal(t.effective_date, '00:00'),
      );
    return { ok: true, status: ok ? 'approved' : 'rejected' };
  },

  /** Lịch sử xếp lớp và yêu cầu chuyển lớp của một em (ngăn chi tiết của mục Học sinh). */
  async studentHistory(c) {
    const sid = c.params.stid;
    const rows = await c.db!.all<EnrollRow & { name: string }>(
      `SELECT k.*, coalesce(c.name, '') AS name FROM student_classes k LEFT JOIN classes c ON c.id = k.class_id
       WHERE k.student_id = ? ORDER BY k.from_at, k.class_id`,
      [sid],
    );
    const tr = await c.db!.all<TransferRow>(
      'SELECT * FROM class_transfers WHERE student_id = ? ORDER BY at DESC',
      [sid],
    );
    const ops = can(c.principal!, 'class.viewAll');
    const mine = (k: string | null) =>
      ops || (!!k && (c.principal!.homeroom.includes(k) || c.principal!.subs.includes(k)));
    return {
      rows: rows
        .filter((r) => mine(r.class_id))
        .filter((r) => r.to_at === null || r.to_at > r.from_at)
        .map((r) => ({
          classId: r.class_id,
          className: r.name,
          status: r.status,
          from: localDate(r.from_at || 0),
          to: r.to_at === null ? null : localDate(r.to_at),
          note: r.note ?? null,
        })),
      transfers: tr
        .filter((t) => mine(t.from_class) || mine(t.to_class))
        .map((t) => ({
          id: t.id,
          fromClass: t.from_class,
          toClass: t.to_class,
          date: t.effective_date,
          status: t.status,
          note: t.note,
        })),
    };
  },
};
