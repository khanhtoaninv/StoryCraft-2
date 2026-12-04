// Báo cáo buổi, Chốt / Mở buổi và trang lớp (mốc 12 bản 3.2 đợt 5; SPEC §11.5, §15 bản 3.2; 0.13.9).
// - Báo cáo buổi: nhận xét chung, BTVN, Vấn đề; Chốt buổi (khóa) và Mở buổi.
// - "Cần biết trước khi dạy": 2–3 buổi gần nhất, em vắng 2 buổi liên tiếp, ghi chú chuẩn bị. Bỏ gợi ý bài.
import { activeSql } from '../../../src/core/rosterAt';
import { absentStreak } from '../../../src/core/progress';
import { parseLessonRef } from '../../../src/core/schedule';
import { plainText } from '../../../src/core/richText';
import type { Handler } from './api';
import { fail, str } from './http';
import { lessonItems } from './lessonLinks';
import {
  assertOpen,
  branchesOfClass,
  classPlan,
  closeSession,
  sessionIn,
  type SessionRow,
} from './sessions';

const now = () => Date.now();

function lessonsOf(raw: string | null) {
  const l = parseLessonRef(raw);
  return l?.kind === 'lesson' ? l.items : [];
}

export const PROGRESS_H: Record<string, Handler> = {
  /**
   * Báo cáo buổi: nhận xét chung (`text`), bài tập về nhà (`homework`), Vấn đề và Kiến nghị (`issues`). Chỉ
   * trường được gửi mới ghi. `close: true` chốt buổi, `close: false` về nháp, không gửi thì giữ nguyên. Buổi
   * đang / đã dạy.
   */
  sessionSummary: async (c) => {
    const s = await sessionIn(c);
    if (s.status === 'cancelled') throw fail(409, 'cancelled', 'Buổi đã nghỉ.');
    // Mở buổi: bỏ dấu chốt, buổi sửa được lại (ô khác trong cùng yêu cầu bị bỏ qua).
    if (c.body.close === false) {
      if (s.closed_at) await c.db!.run('UPDATE sessions SET closed_at = NULL WHERE id = ?', [s.id]);
      return { ok: true, closed: false };
    }
    assertOpen(s);
    const sets: string[] = [];
    const params: (string | number | null)[] = [];
    const fields = [
      ['text', 'summary'],
      ['homework', 'homework_text'],
      ['issues', 'issues'],
    ] as const;
    for (const [key, col] of fields)
      if (c.body[key] !== undefined) {
        sets.push(`${col} = ?`);
        params.push(str(c.body[key], 4000).trim() || null);
      }
    if (sets.length)
      await c.db!.run(`UPDATE sessions SET ${sets.join(', ')} WHERE id = ?`, [...params, s.id]);
    if (c.body.close === true)
      await closeSession(
        c,
        s,
        c.body.text !== undefined ? str(c.body.text, 4000) : (s.summary ?? ''),
      );
    return { ok: true, closed: c.body.close === true };
  },
  sessionSummaryGet: async (c) => {
    const s = await sessionIn(c);
    const items = await c.db!.all<{ grp: string; n: number }>(
      'SELECT grp, count(*) AS n FROM session_items WHERE session_id = ? GROUP BY grp',
      [s.id],
    );
    const fromLessons = (await lessonItems(c, c.db!, [s.id])).items.get(s.id)?.length ?? 0;
    const works = await c.db!.first<{ n: number }>(
      'SELECT count(*) AS n FROM student_works WHERE session_id = ?',
      [s.id],
    );
    return {
      summary: s.summary ?? '',
      homework: s.homework_text ?? '',
      issues: s.issues ?? '',
      closedAt: s.closed_at ?? null,
      // "Bài đã dạy" theo 3 nhóm (số mục; số bài đã chữa = số sản phẩm học sinh của buổi).
      taught: {
        curriculum: (items.find((x) => x.grp === 'curriculum')?.n ?? 0) + fromLessons,
        library: items.find((x) => x.grp === 'library')?.n ?? 0,
        student: works?.n ?? 0,
      },
    };
  },

  /**
   * "Cần biết trước khi dạy" của lớp: buổi tới và gợi ý lesson, thẻ "Còn dang dở", 3 buổi gần nhất (lesson, xong
   * hay dở, ghi chú chuẩn bị, điểm danh), em vắng 2 buổi liên tiếp. Chỉ tóm điều cần hành động.
   */
  classBrief: async (c) => {
    const cid = c.params.cid;
    const store = c.db!;
    const t = now();
    const plan = await classPlan(c, store, cid);
    const branches = await branchesOfClass(c, store, cid);
    const sessions = await store.all<SessionRow>(
      "SELECT * FROM sessions WHERE class_id = ? AND kind = 'class' AND status = 'done' ORDER BY coalesce(started_at, scheduled_at) DESC LIMIT 3",
      [cid],
    );
    const next = plan.find(
      (s) => s.status === 'planned' && (s.scheduledAt ?? 0) + s.minutes * 60_000 >= t,
    );
    // Tên lesson theo mã nội bộ (nhánh nào có thì lấy).
    const title = (ref: string, branch?: string) => {
      const b = branches.find((x) => x.id === branch && x.byId.has(ref));
      return (
        (b ?? branches.find((x) => x.byId.has(ref)))?.byId.get(ref)?.name ?? 'Lesson không còn'
      );
    };
    const att = sessions.length
      ? await store.all<{ session_id: string; student_id: string; state: string }>(
          `SELECT session_id, student_id, state FROM attendance WHERE session_id IN (${sessions.map(() => '?').join(',')})`,
          sessions.map((s) => s.id),
        )
      : [];
    const hw = sessions.length
      ? await store.all<{ session_id: string; student_id: string; state: string }>(
          `SELECT session_id, student_id, state FROM homework_results WHERE session_id IN (${sessions.map(() => '?').join(',')})`,
          sessions.map((s) => s.id),
        )
      : [];
    // Buổi gần nhất có sản phẩm học sinh: em có mặt mà chưa có sản phẩm.
    const last = sessions[0];
    const worked = last
      ? (
          await store.all<{ student_id: string }>(
            'SELECT DISTINCT student_id FROM student_works WHERE session_id = ?',
            [last.id],
          )
        ).map((w) => w.student_id)
      : [];
    const noWork = worked.length
      ? att
          .filter(
            (a) =>
              a.session_id === last.id && a.state !== 'absent' && !worked.includes(a.student_id),
          )
          .map((a) => a.student_id)
      : [];
    const everyone = [...new Set([...att, ...hw].map((a) => a.student_id))];
    const allNames = new Map(
      everyone.length
        ? (
            await store.all<{ id: string; display_name: string }>(
              `SELECT id, display_name FROM students WHERE id IN (${everyone.map(() => '?').join(',')})`,
              everyone,
            )
          ).map((r) => [r.id, r.display_name] as const)
        : [],
    );
    const namesOf = (list: { student_id: string }[]) =>
      list.map((x) => allNames.get(x.student_id)).filter((x): x is string => !!x);
    const absentIds = absentStreak(
      sessions.map((s) => ({ id: s.id, at: s.started_at ?? s.scheduled_at ?? 0 })),
      att.map((a) => ({ sessionId: a.session_id, studentId: a.student_id, state: a.state })),
      2,
    );
    const names = absentIds.length
      ? await store.all<{ id: string; display_name: string }>(
          `SELECT s.id, s.display_name FROM students s JOIN student_classes k ON k.student_id = s.id
           WHERE k.class_id = ? AND ${activeSql('k')} AND s.id IN (${absentIds.map(() => '?').join(',')})`,
          [cid, ...absentIds],
        )
      : [];
    return {
      next: next
        ? {
            id: next.id,
            scheduledAt: next.scheduledAt,
            minutes: next.minutes,
            items: next.lesson.items,
          }
        : null,
      recent: sessions.map((s) => ({
        id: s.id,
        at: s.started_at ?? s.scheduled_at,
        lessons: lessonsOf(s.lesson_ref).map((m) => ({
          ref: m.ref,
          title: title(m.ref, m.branch),
        })),
        prep: plainText(s.lesson_plan ?? '') || null,
        absent: att.filter((a) => a.session_id === s.id && a.state === 'absent').length,
        late: att.filter((a) => a.session_id === s.id && a.state === 'late').length,
        absentNames: namesOf(att.filter((a) => a.session_id === s.id && a.state === 'absent')),
        lateNames: namesOf(att.filter((a) => a.session_id === s.id && a.state === 'late')),
        homework: {
          done: hw.filter((h) => h.session_id === s.id && h.state === 'done').length,
          total: hw.filter((h) => h.session_id === s.id).length,
          notDone: namesOf(hw.filter((h) => h.session_id === s.id && h.state !== 'done')),
        },
        summary: s.summary ?? null,
        homeworkText: s.homework_text ?? null,
        issues: s.issues ?? null,
        closed: !!s.closed_at,
      })),
      noWork: namesOf(noWork.map((student_id) => ({ student_id }))),
      absentStreak: names.map((n) => ({ id: n.id, name: n.display_name })),
    };
  },
};
