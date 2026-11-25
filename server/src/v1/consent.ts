// Đồng ý và nhật ký truy cập (mốc 11 đợt 8; SPEC §20; KIEN-TRUC 4.2, 7.1, 7.4).
// - Quản trị trường ghi nhận đồng ý theo lớp (cả lớp hoặc vài học sinh), kèm bằng chứng. Mỗi lần ghi là
//   các dòng mới trong `consents` (chỉ ghi thêm: trạng thái = lần ghi gần nhất) và một dòng `access_log`.
// - Giáo viên dạy lớp xem có / không; quản trị trường xem thêm ai ghi, khi nào, bằng chứng.
// - `access_log` chỉ ghi thêm. Quản trị trường xem cả trường; người khác xem phần nói về mình.
import { activeSql } from '../../../src/core/rosterAt';
import {
  CONSENT_KINDS,
  classRecording,
  cleanEvidence,
  eventActor,
  foldConsents,
  hasConsent,
  isConsentKind,
  type ConsentRow,
} from '../../../src/core/consentRules';
import { can } from '../can';
import type { SchoolStore } from '../schoolDb';
import { randomHex } from '../secret';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';
import { userNames } from './library';

const now = () => Date.now();
const MAX_STUDENTS = 200;

/** Ghi một dòng nhật ký truy cập (chỉ ghi thêm). */
export async function logAccess(
  store: SchoolStore,
  userId: string,
  action: string,
  target: { kind: string; id: string },
  note: unknown = null,
) {
  await store.run(
    'INSERT INTO access_log (id, at, user_id, action, target_kind, target_id, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [
      `al_${randomHex(8)}`,
      now(),
      userId,
      action,
      target.kind,
      target.id,
      note === null ? null : JSON.stringify(note).slice(0, 2000),
    ],
  );
}

/** Lần ghi gần nhất theo học sinh của các học sinh `ids`. */
export async function consentState(store: SchoolStore, ids: string[]) {
  if (!ids.length) return foldConsents([]);
  const rows: ConsentRow[] = [];
  // SQLite giới hạn số tham số mỗi câu: đọc theo từng phần.
  for (let i = 0; i < ids.length; i += 90) {
    const part = ids.slice(i, i + 90);
    rows.push(
      ...(await store.all<ConsentRow>(
        `SELECT subject_id, kind, granted, at, recorded_by, evidence FROM consents
         WHERE subject_kind = 'student' AND subject_id IN (${part.map(() => '?').join(',')})
         ORDER BY at, rowid`,
        part,
      )),
    );
  }
  rows.sort((a, b) => a.at - b.at);
  return foldConsents(rows);
}

/** Người gắn với sự kiện của học sinh này: chính em, hoặc `anon` khi chưa có đồng ý `interaction`. */
export async function studentActor(store: SchoolStore, studentId: string): Promise<string> {
  const st = await consentState(store, [studentId]);
  return eventActor(studentId, st.get(studentId));
}

interface ClassRow {
  id: string;
  name: string;
}
async function classOf(c: Ctx, cid: string): Promise<ClassRow> {
  const cls = await c.db!.first<ClassRow>('SELECT id, name FROM classes WHERE id = ?', [cid]);
  if (!cls) throw fail(404, 'class', 'Không có lớp này.');
  return cls;
}

export const CONSENT_H: Record<string, Handler> = {
  /** Trạng thái đồng ý của một lớp. */
  async consents(c) {
    const cls = await classOf(c, c.params.cid);
    const rows = await c.db!.all<{ id: string; display_name: string }>(
      `SELECT s.id, s.display_name FROM students s JOIN student_classes k ON k.student_id = s.id
       WHERE k.class_id = ? AND ${activeSql('k')} AND s.status = 'active' ORDER BY k.from_at, s.rowid`,
      [cls.id],
    );
    const ids = rows.map((r) => r.id);
    const state = await consentState(c.db!, ids);
    const full = can(c.principal!, 'consent.record');
    const names = full
      ? await userNames(
          c,
          [...state.values()].flatMap((m) => Object.values(m).map((x) => x?.by ?? '')),
        )
      : new Map<string, string>();
    return {
      classId: cls.id,
      className: cls.name,
      recording: classRecording(ids, state),
      students: rows.map((s) => {
        const m = state.get(s.id);
        return {
          id: s.id,
          name: s.display_name,
          ...Object.fromEntries(CONSENT_KINDS.map((k) => [k, hasConsent(m, k)])),
          anon: eventActor(s.id, m) !== s.id,
          ...(full
            ? {
                last: Object.fromEntries(
                  CONSENT_KINDS.filter((k) => m?.[k]).map((k) => [
                    k,
                    { ...m![k]!, byName: names.get(m![k]!.by) ?? '' },
                  ]),
                ),
              }
            : {}),
        };
      }),
    };
  },

  /** Ghi nhận đồng ý cho cả lớp (hoặc vài học sinh trong lớp). */
  async consentRecord(c) {
    const cls = await classOf(c, str(c.body.classId, 64));
    const kind = c.body.kind;
    if (!isConsentKind(kind)) throw fail(400, 'kind', 'Loại đồng ý không đúng.');
    if (typeof c.body.granted !== 'boolean')
      throw fail(400, 'granted', 'Thiếu "đồng ý" hay "không đồng ý".');
    const ev = cleanEvidence(c.body.evidence);
    if (!ev.ok) throw fail(400, 'evidence', ev.message);
    const inClass = (
      await c.db!.all<{ id: string }>(
        `SELECT s.id FROM students s JOIN student_classes k ON k.student_id = s.id
         WHERE k.class_id = ? AND ${activeSql('k')} AND s.status = 'active'`,
        [cls.id],
      )
    ).map((r) => r.id);
    let ids = inClass;
    if (Array.isArray(c.body.studentIds)) {
      ids = [...new Set(c.body.studentIds.map((v) => str(v, 64)))];
      if (ids.some((id) => !inClass.includes(id)))
        throw fail(400, 'student', 'Có học sinh không thuộc lớp này.');
    }
    if (!ids.length) throw fail(400, 'student', 'Chưa chọn học sinh nào.');
    if (ids.length > MAX_STUDENTS)
      throw fail(400, 'student', `Mỗi lần ghi tối đa ${MAX_STUDENTS} học sinh.`);
    const at = now();
    const by = c.user!.id;
    await c.db!.batch(
      ids.map((id) => ({
        sql: `INSERT INTO consents (id, subject_kind, subject_id, kind, granted, at, recorded_by, evidence)
              VALUES (?, 'student', ?, ?, ?, ?, ?, ?)`,
        params: [`cs_${randomHex(8)}`, id, kind, c.body.granted ? 1 : 0, at, by, ev.text],
      })),
    );
    await logAccess(
      c.db!,
      by,
      'consent.record',
      { kind: 'class', id: cls.id },
      {
        kind,
        granted: c.body.granted,
        students: ids.length === inClass.length ? 'all' : ids,
      },
    );
    return { ok: true, count: ids.length };
  },

  /** Nhật ký truy cập: Vận hành xem cả trường; giáo viên xem phần nói về mình. */
  async accessLog(c) {
    const all = can(c.principal!, 'accesslog.view', { ownerId: '\u0000' });
    const lim = Math.min(Math.max(Number(c.url.searchParams.get('limit')) || 200, 1), 1000);
    const me = c.user!.id;
    const rows = await c.db!.all<{
      id: string;
      at: number;
      user_id: string;
      action: string;
      target_kind: string;
      target_id: string;
      note: string | null;
    }>(
      all
        ? 'SELECT * FROM access_log ORDER BY at DESC, rowid DESC LIMIT ?'
        : `SELECT * FROM access_log WHERE user_id = ? OR (target_kind = 'user' AND target_id = ?)
           ORDER BY at DESC, rowid DESC LIMIT ?`,
      all ? [lim] : [me, me, lim],
    );
    const names = await userNames(
      c,
      rows.map((r) => r.user_id),
    );
    // S0: tên đối tượng (học sinh, lớp, tài khoản) để nhật ký viết bằng lời.
    const pick = (k: string) => [
      ...new Set(rows.filter((r) => r.target_kind === k).map((r) => r.target_id)),
    ];
    const label = new Map<string, string>();
    const sts = pick('student');
    if (sts.length)
      for (const x of await c.db!.all<{ id: string; display_name: string }>(
        `SELECT id, display_name FROM students WHERE id IN (${sts.map(() => '?').join(',')})`,
        sts,
      ))
        label.set(`student:${x.id}`, x.display_name);
    const cls = pick('class');
    if (cls.length)
      for (const x of await c.db!.all<{ id: string; name: string }>(
        `SELECT id, name FROM classes WHERE id IN (${cls.map(() => '?').join(',')})`,
        cls,
      ))
        label.set(`class:${x.id}`, x.name);
    const users = await userNames(c, pick('user'));
    for (const [id, n] of users) label.set(`user:${id}`, n);
    return rows.map((r) => ({
      id: r.id,
      at: r.at,
      userId: r.user_id,
      userName: names.get(r.user_id) ?? (r.user_id.startsWith('usr_') ? '' : r.user_id),
      action: r.action,
      target: { kind: r.target_kind, id: r.target_id },
      targetName: label.get(`${r.target_kind}:${r.target_id}`) ?? null,
      note: r.note ? (JSON.parse(r.note) as unknown) : null,
    }));
  },
};
