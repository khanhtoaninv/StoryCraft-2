// Dữ liệu lớp cho ngăn Quản lớp của màn dạy (mốc 13a): danh sách học sinh kèm ngày sinh, điểm danh và bài về nhà của
// sổ buổi, sản phẩm học sinh đã nộp. Ghi điểm danh và điểm BTVN qua API sổ buổi sẵn có (`PUT .../records`).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../core/apiClient';
import { toast } from '../ui/overlay';
import type { AttState } from '../app/OpsKit';
import type { BookRow } from '../app/sessionBook';
import type { PrevReport } from '../app/SessionInfo';
import type { Stu } from './teachLogic';

export interface Work {
  id: string;
  studentId: string;
  name: string;
  url: string;
  note: string | null;
  self: boolean;
  at: number;
}

export function useTeachRoster(sid: string, cid: string, seid: string, scheduledAt: number | null) {
  const base = `/schools/${sid}/classes/${cid}/sessions/${seid}`;
  const [students, setStudents] = useState<{ id: string; name: string; birth: string }[]>([]);
  const [rows, setRows] = useState<BookRow[]>([]);
  const [works, setWorks] = useState<Work[]>([]);
  const [homework, setHomework] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!sid) return;
    void api<{ students: { id: string; name: string; birth?: string }[] }>(
      'GET',
      `/schools/${sid}/classes/${cid}/students`,
    ).then(
      (r) =>
        r.ok &&
        setStudents(r.data.students.map((s) => ({ id: s.id, name: s.name, birth: s.birth ?? '' }))),
    );
    void api<{ session: { rows: BookRow[] } | null }>(
      'GET',
      `/schools/${sid}/classes/${cid}/book?session=${seid}`,
    ).then((r) => r.ok && r.data.session && setRows(r.data.session.rows));
    void api<Work[]>('GET', `${base}/works`).then((r) => r.ok && setWorks(r.data));
  }, [sid, cid, seid, base]);
  useEffect(() => {
    load();
  }, [load]);
  // Bài về nhà giao ở buổi trước.
  useEffect(() => {
    if (!sid) return;
    void api<{ recent: PrevReport[] }>('GET', `/schools/${sid}/classes/${cid}/brief`).then((r) => {
      if (!r.ok) return;
      const p = r.data.recent.find(
        (x) => x.id !== seid && (x.at ?? 0) < (scheduledAt ?? Number.MAX_SAFE_INTEGER),
      );
      setHomework(p?.homeworkText ?? null);
    });
  }, [sid, cid, seid, scheduledAt]);

  const stu = useMemo<Stu[]>(
    () =>
      students.map((s) => {
        const r = rows.find((x) => x.studentId === s.id);
        return {
          id: s.id,
          name: s.name,
          birth: s.birth,
          att: r?.att ?? null,
          hw: r?.hw?.state ?? null,
          hwScore: r?.homeworkScore ?? null,
        };
      }),
    [students, rows],
  );

  const record = useCallback(
    async (body: Record<string, unknown>) => {
      const r = await api('PUT', `${base}/records`, body);
      if (!r.ok) {
        toast(r.message, 'error');
        load();
      }
    },
    [base, load],
  );
  /** Đặt điểm danh cho vài em cùng lúc (hiện ngay, lỗi thì đọc lại). */
  const setAtt = useCallback(
    (list: { id: string; state: AttState | null }[]) => {
      setRows((old) => {
        const map = new Map(list.map((x) => [x.id, x.state]));
        const have = new Set(old.map((r) => r.studentId));
        const patched = old.map((r) =>
          map.has(r.studentId) ? { ...r, att: map.get(r.studentId)! } : r,
        );
        const add = list
          .filter((x) => !have.has(x.id))
          .map((x): BookRow => ({
            studentId: x.id,
            name: students.find((s) => s.id === x.id)?.name ?? '',
            att: x.state,
            hw: null,
            score: null,
            classScore: null,
            homeworkScore: null,
            comment: null,
          }));
        return [...patched, ...add];
      });
      void record({ attendance: list.map((x) => ({ studentId: x.id, state: x.state })) });
    },
    [record, students],
  );
  const setHwScore = useCallback(
    (id: string, v: number | null) => {
      setRows((old) => old.map((r) => (r.studentId === id ? { ...r, homeworkScore: v } : r)));
      void record({ marks: [{ studentId: id, homeworkScore: v }] });
    },
    [record],
  );
  const setHwState = useCallback(
    (id: string, state: 'done' | 'partial' | 'missing' | null) => {
      setRows((old) =>
        old.map((r) =>
          r.studentId === id ? { ...r, hw: state ? { state, score: null, note: null } : null } : r,
        ),
      );
      void record({ homework: [{ studentId: id, state }] });
    },
    [record],
  );
  return { stu, works, homework, setAtt, setHwScore, setHwState, reload: load };
}
