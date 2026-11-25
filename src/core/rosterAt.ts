// Danh sách học sinh của lớp theo ngày (mốc 12 bản 3.2 đợt 4; KIEN-TRUC 12.8 D3, D4). Một học sinh học được
// nhiều lớp; mỗi dòng `student_classes` là một khoảng [from_at, to_at) với trạng thái `active` (đang học),
// `paused` (bảo lưu), `stopped` (ngừng học). Chuyển lớp, bảo lưu, ngừng học có ngày hiệu lực: đóng dòng cũ ở
// ngày đó, mở dòng mới từ ngày đó. Dòng không bao giờ bị xóa (lịch sử xếp lớp). Logic thuần, dùng chung app
// và máy chủ (máy chủ dùng `activeSql` cùng điều kiện).

export type EnrollStatus = 'active' | 'paused' | 'stopped';
export interface EnrollRow {
  student_id: string;
  class_id: string;
  status: EnrollStatus;
  from_at: number;
  to_at: number | null;
  note?: string | null;
}

/** Dòng có hiệu lực lúc `t`. */
export const covers = (r: Pick<EnrollRow, 'from_at' | 'to_at'>, t: number) =>
  r.from_at <= t && (r.to_at === null || r.to_at > t);

/** Học sinh đang học lớp `classId` lúc `t` (điểm danh, báo cáo, Hôm nay, vào buổi dùng chung). */
export function rosterAt(rows: EnrollRow[], classId: string, t: number): string[] {
  return [
    ...new Set(
      rows
        .filter((r) => r.class_id === classId && r.status === 'active' && covers(r, t))
        .map((r) => r.student_id),
    ),
  ];
}

/** Trạng thái của học sinh ở một lớp lúc `t` (null = không thuộc lớp lúc đó). */
export function statusAt(
  rows: EnrollRow[],
  studentId: string,
  classId: string,
  t: number,
): EnrollStatus | null {
  const r = rows.find((x) => x.student_id === studentId && x.class_id === classId && covers(x, t));
  return r?.status ?? null;
}

/**
 * Điều kiện SQL "dòng `a` đang học lúc `t`" (cùng nghĩa với `rosterAt`). `t` là số do máy chủ tạo, không phải
 * dữ liệu người dùng, nên ghép thẳng vào câu lệnh.
 */
export function activeSql(a = 'k', t = Date.now()): string {
  const n = Math.floor(Number(t));
  if (!Number.isFinite(n)) throw new Error('thời điểm không hợp lệ');
  return `(${a}.status = 'active' AND ${a}.from_at <= ${n} AND (${a}.to_at IS NULL OR ${a}.to_at > ${n}))`;
}

/** Dòng "mở" (chưa có ngày kết thúc) của học sinh ở lớp: trạng thái hiện hành hoặc đã hẹn. */
export const openRow = (rows: EnrollRow[], studentId: string, classId: string) =>
  rows
    .filter((r) => r.student_id === studentId && r.class_id === classId && r.to_at === null)
    .sort((a, b) => b.from_at - a.from_at)[0] ?? null;

export type EnrollOp =
  | { kind: 'close'; student_id: string; class_id: string; from_at: number; to_at: number }
  | { kind: 'insert'; row: EnrollRow }
  | {
      kind: 'status';
      student_id: string;
      class_id: string;
      from_at: number;
      status: EnrollStatus;
      note: string | null;
    };

/**
 * Đổi trạng thái của học sinh ở lớp từ ngày `at` (gán lớp, bảo lưu, mở lại, ngừng học, rời lớp khi chuyển). Trả
 * các thao tác ghi; không đổi gì (đã đúng trạng thái) thì trả mảng rỗng.
 * - Dòng mở bắt đầu từ `at` trở đi: đổi trạng thái tại chỗ (cùng ngày bắt đầu, không sinh dòng 0 ngày).
 * - Còn lại: đóng dòng mở ở `at`, mở dòng mới từ `at`.
 * `to: null` = rời lớp (chuyển đi): chỉ đóng dòng mở.
 */
export function changeAt(
  rows: EnrollRow[],
  studentId: string,
  classId: string,
  to: EnrollStatus | null,
  at: number,
  note: string | null = null,
): EnrollOp[] {
  const cur = openRow(rows, studentId, classId);
  if (!cur) {
    if (!to) return [];
    return [
      {
        kind: 'insert',
        row: {
          student_id: studentId,
          class_id: classId,
          status: to,
          from_at: at,
          to_at: null,
          note,
        },
      },
    ];
  }
  if (to === cur.status && note === null) return [];
  if (cur.from_at >= at) {
    if (!to)
      return [
        {
          kind: 'close',
          student_id: studentId,
          class_id: classId,
          from_at: cur.from_at,
          to_at: cur.from_at,
        },
      ];
    return [
      {
        kind: 'status',
        student_id: studentId,
        class_id: classId,
        from_at: cur.from_at,
        status: to,
        note,
      },
    ];
  }
  const ops: EnrollOp[] = [
    { kind: 'close', student_id: studentId, class_id: classId, from_at: cur.from_at, to_at: at },
  ];
  if (to)
    ops.push({
      kind: 'insert',
      row: { student_id: studentId, class_id: classId, status: to, from_at: at, to_at: null, note },
    });
  return ops;
}

/** Áp các thao tác lên bảng trong bộ nhớ (kiểm đơn vị, và để máy chủ tính trước khi ghi). */
export function applyOps(rows: EnrollRow[], ops: EnrollOp[]): EnrollRow[] {
  let out = rows.slice();
  for (const o of ops) {
    if (o.kind === 'insert') out.push(o.row);
    else
      out = out.map((r) =>
        r.student_id === o.student_id &&
        r.class_id === o.class_id &&
        r.from_at === o.from_at &&
        r.to_at === null
          ? o.kind === 'close'
            ? { ...r, to_at: o.to_at }
            : { ...r, status: o.status, note: o.note ?? r.note ?? null }
          : r,
      );
  }
  return out;
}
