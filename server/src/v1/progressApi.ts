// Tiến độ theo lesson và trang lớp (mốc 12 bản 3.2 đợt 5; KIEN-TRUC 12.8 D6; SPEC §11.5, §15 bản 3.2).
// - Ghi lesson đã dạy của buổi (chính / thêm / mở lại), cờ "Đã dạy xong lesson chính", mục set đã chiếu.
// - "Cần biết trước khi dạy": 2–3 buổi gần nhất, thẻ "Còn dang dở", em vắng 2 buổi liên tiếp, ghi chú chuẩn bị,
//   gợi ý lesson cho buổi tới (`nextLessons`), "Sang Unit tiếp" khi hết Unit.
import { activeSql } from '../../../src/core/rosterAt';
import { absentStreak, lessonStates, nextLessons } from '../../../src/core/progress';
import { plainText } from '../../../src/core/richText';
import type { Handler } from './api';
import { fail, str } from './http';
import { approvedByOrigin } from './curricula';
import { branchesOfClass, classPlan, marksOfClass, sessionIn, type SessionRow } from './sessions';

const now = () => Date.now();

function readItems(v: unknown) {
  if (!Array.isArray(v) || v.length > 30)
    throw fail(400, 'items', 'Danh sách lesson không hợp lệ.');
  return v.map((x) => {
    const o = (x ?? {}) as Record<string, unknown>;
    const ref = str(o.ref, 64);
    if (!/^[\w-]{1,64}$/.test(ref)) throw fail(400, 'items', 'Mã lesson không hợp lệ.');
    const role = ['main', 'extra', 'reopen'].includes(str(o.role, 10)) ? str(o.role, 10) : 'main';
    return {
      branch: str(o.branch, 64),
      ref,
      role,
      done: o.done === true,
      shown: Array.isArray(o.shown)
        ? o.shown
            .map((y) => str(y, 64))
            .filter(Boolean)
            .slice(0, 100)
        : null,
    };
  });
}

export const PROGRESS_H: Record<string, Handler> = {
  /**
   * Ghi tiến độ của buổi: thay toàn bộ danh sách lesson của buổi (chính, thêm, mở lại) kèm cờ xong và mục set đã
   * chiếu. Buổi chưa dạy cũng ghi được (chuẩn bị: lesson thêm, ô "Đã dạy xong" tick trước).
   */
  sessionLessons: async (c) => {
    const s = await sessionIn(c);
    if (s.status === 'cancelled') throw fail(409, 'cancelled', 'Buổi đã nghỉ.');
    const items = readItems(c.body.items);
    const old = await c.db!.all<{ branch: string; ref: string; shown: string }>(
      'SELECT branch, ref, shown FROM session_lessons WHERE session_id = ?',
      [s.id],
    );
    await c.db!.batch([
      { sql: 'DELETE FROM session_lessons WHERE session_id = ?', params: [s.id] },
      ...items.map((i) => ({
        sql: 'INSERT OR REPLACE INTO session_lessons (session_id, branch, ref, role, done, shown) VALUES (?, ?, ?, ?, ?, ?)',
        params: [
          s.id,
          i.branch,
          i.ref,
          i.role,
          i.done ? 1 : 0,
          JSON.stringify(
            i.shown ??
              JSON.parse(old.find((o) => o.branch === i.branch && o.ref === i.ref)?.shown ?? '[]'),
          ),
        ],
      })),
    ]);
    return { ok: true };
  },

  /**
   * Báo cáo buổi: nhận xét chung (`text`), bài tập về nhà (`homework`), Vấn đề và Kiến nghị (`issues`). Chỉ
   * trường được gửi mới ghi. `close: true` chốt buổi, `close: false` về nháp, không gửi thì giữ nguyên. Buổi
   * đang / đã dạy.
   */
  sessionSummary: async (c) => {
    const s = await sessionIn(c);
    if (s.status !== 'live' && s.status !== 'done')
      throw fail(409, 'status', 'Chỉ ghi báo cáo cho buổi đang dạy hoặc đã dạy.');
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
    if (typeof c.body.close === 'boolean') {
      sets.push('closed_at = ?');
      params.push(c.body.close ? now() : null);
    }
    if (sets.length)
      await c.db!.run(`UPDATE sessions SET ${sets.join(', ')} WHERE id = ?`, [...params, s.id]);
    return { ok: true, closed: c.body.close === true };
  },
  sessionSummaryGet: async (c) => {
    const s = await sessionIn(c);
    const items = await c.db!.all<{ grp: string; n: number }>(
      'SELECT grp, count(*) AS n FROM session_items WHERE session_id = ? GROUP BY grp',
      [s.id],
    );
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
        curriculum: items.find((x) => x.grp === 'curriculum')?.n ?? 0,
        library: items.find((x) => x.grp === 'library')?.n ?? 0,
        student: works?.n ?? 0,
      },
    };
  },

  /** Tiến độ một buổi (để màn chuẩn bị / sau buổi hiện ô "Đã dạy xong lesson chính"). */
  sessionLessonsGet: async (c) => {
    const s = await sessionIn(c);
    const rows = await c.db!.all<{
      branch: string;
      ref: string;
      role: string;
      done: number;
      shown: string;
    }>('SELECT branch, ref, role, done, shown FROM session_lessons WHERE session_id = ?', [s.id]);
    return rows.map((r) => ({
      branch: r.branch,
      ref: r.ref,
      role: r.role,
      done: r.done === 1,
      shown: JSON.parse(r.shown || '[]') as string[],
    }));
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
    const marks = await marksOfClass(store, cid);
    const sessions = await store.all<SessionRow>(
      "SELECT * FROM sessions WHERE class_id = ? AND kind = 'class' AND status = 'done' ORDER BY coalesce(started_at, scheduled_at) DESC LIMIT 3",
      [cid],
    );
    const next = plan.find(
      (s) => s.status === 'planned' && (s.scheduledAt ?? 0) + s.minutes * 60_000 >= t,
    );
    // Gợi ý lesson theo nhánh; lesson dạy dở có tên để thẻ "Còn dang dở".
    const suggest = branches.map((b) => ({
      branch: b.id,
      branchName: b.name,
      next: nextLessons(b.lessons, marks, b.id, b.unitOf, 1),
      partial: [...lessonStates(b.id, marks).entries()]
        .filter(([, v]) => v.partial)
        .map(([ref, v]) => ({ ref, lastSession: v.lastSession, shown: v.shown })),
    }));
    const refs = [
      ...new Set([
        ...suggest.flatMap((x) => [...x.next.map((n) => n.ref), ...x.partial.map((p) => p.ref)]),
        ...marks.map((m) => m.ref),
      ]),
    ];
    const titles = await approvedByOrigin(c, refs);
    const title = (ref: string) => titles.get(ref)?.title ?? 'Thiếu bài';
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
    // Mục set đã chiếu gần nhất lúc nào (hộp "Chọn từ giáo trình").
    const shownAt: Record<string, number> = {};
    for (const m of [...marks].sort((a, b) => a.at - b.at))
      for (const r of m.shown ?? []) shownAt[r] = m.at;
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
      suggest: suggest.map((x) => ({
        branch: x.branch,
        branchName: x.branchName,
        next: x.next.map((n) => ({ ...n, title: title(n.ref) })),
        partial: x.partial.map((p) => ({ ...p, title: title(p.ref) })),
      })),
      recent: sessions.map((s) => ({
        id: s.id,
        at: s.started_at ?? s.scheduled_at,
        lessons: marks
          .filter((m) => m.sessionId === s.id)
          .map((m) => ({ ref: m.ref, title: title(m.ref), role: m.role, done: m.done })),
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
      doneRefs: [...new Set(marks.filter((m) => m.done).map((m) => m.ref))],
      taughtRefs: [...new Set(marks.map((m) => m.ref))],
      shownAt,
      absentStreak: names.map((n) => ({ id: n.id, name: n.display_name })),
    };
  },
};
