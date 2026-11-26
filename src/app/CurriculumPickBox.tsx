// Hộp "Chọn từ giáo trình" (màn 6a bản phác): cột trái chuyển nhóm; chọn giáo trình của lớp, tìm lesson trong
// danh sách có nhãn trạng thái; chọn lesson thì hiện set với ô tick và nhãn chưa chiếu / đã chiếu / để buổi
// sau; chân hộp đếm số mục đã chọn.
import { useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import type { Curriculum } from '../core/serverLib';
import { Badge, dateText, Drawer } from './OpsKit';
import type { Picked } from './ResourcePicker';

export interface LessonHistory {
  /** Lesson đã tick "Đã dạy xong" ở một buổi nào đó. */
  doneRefs: string[];
  /** Lesson đã dạy (xong hoặc dở). */
  taughtRefs: string[];
  /** Mục của set → giờ buổi gần nhất đã chiếu. */
  shownAt: Record<string, number>;
}

export function lessonStatus(h: LessonHistory | null, ref: string) {
  if (h?.doneRefs.includes(ref)) return { text: 'Đã dạy', tone: 'ok' as const };
  if (h?.taughtRefs.includes(ref)) return { text: 'Đang dạy dở', tone: 'warn' as const };
  return { text: 'Chưa dạy', tone: 'muted' as const };
}

const norm = (t: string) =>
  t.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

export function CurriculumPickBox({
  cur,
  sid,
  cid,
  history,
  onClose,
  onSwitchLibrary,
  onAdd,
}: {
  cur: Curriculum[];
  sid: string;
  cid: string;
  history: LessonHistory | null;
  onClose: () => void;
  onSwitchLibrary: () => void;
  onAdd: (lessonRef: string, branch: string, picked: Picked[]) => Promise<void>;
}) {
  const [branches, setBranches] = useState<
    { id: string; curriculumId: string; name: string }[] | null
  >(null);
  const [bid, setBid] = useState('');
  const [ref, setRef] = useState('');
  const [q, setQ] = useState('');
  const [tick, setTick] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void api<{ branches: { id: string; curriculumId: string; name: string }[] }>(
      'GET',
      `/schools/${sid}/classes/${cid}/schedules`,
    ).then((r) => {
      setBranches(r.ok ? r.data.branches : []);
      if (r.ok) setBid(r.data.branches[0]?.id ?? '');
    });
  }, [sid, cid]);
  const c = cur.find((x) => x.id === branches?.find((b) => b.id === bid)?.curriculumId);
  const lessons = (c?.units ?? []).flatMap((u) =>
    u.lessons.map((l, i) => ({
      ref: l,
      code: u.codes?.[i] ?? '',
      title: c?.items[l]?.title ?? 'Thiếu bài',
      set: u.sets?.[i] ?? [],
      unit: u.name,
    })),
  );
  const needle = norm(q.trim());
  const shown = lessons.filter(
    (l) => !needle || norm(`${l.code} ${l.title} ${l.unit}`).includes(needle),
  );
  const open = lessons.find((l) => l.ref === ref);
  const picked = tick
    .map((r) => c?.items[r])
    .filter((it): it is NonNullable<typeof it> => !!it)
    .map(
      (it) =>
        ({
          kind: it.kind === 'course' ? 'lesson' : 'item',
          ref: it.id,
          title: it.title,
          itemKind: it.kind,
        }) as Picked,
    );
  const add = async () => {
    setBusy(true);
    await onAdd(ref, bid, picked);
    setBusy(false);
    onClose();
  };
  return (
    <Drawer title="Chọn từ giáo trình" onClose={onClose} testId="curriculum-box" wide>
      <div className="pickbox">
        <nav className="pickbox__groups" aria-label="Nhóm nội dung">
          <button type="button" className="gt-node" aria-current="true">
            Giáo trình
          </button>
          <button
            type="button"
            className="gt-node"
            data-testid="pickbox-to-library"
            onClick={onSwitchLibrary}
          >
            Thư viện
          </button>
        </nav>
        <div className="pickbox__main">
          {branches && branches.length === 0 && (
            <p className="acc-muted">Lớp chưa được gán giáo trình. Vận hành gán ở Cài đặt lớp.</p>
          )}
          {(branches?.length ?? 0) > 1 && (
            <div className="ops-tabs" role="group" aria-label="Giáo trình đã gán cho lớp">
              {branches!.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className="ops-tab"
                  aria-pressed={b.id === bid}
                  aria-selected={b.id === bid}
                  onClick={() => {
                    setBid(b.id);
                    setRef('');
                    setTick([]);
                  }}
                >
                  {b.name}
                </button>
              ))}
            </div>
          )}
          <input
            className="ui-input"
            type="search"
            placeholder="Tìm lesson theo mã, tên, unit…"
            aria-label="Tìm lesson"
            data-testid="curriculum-box-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <div className="pickbox__two">
            <ul className="pickbox__lessons">
              {shown.map((l) => {
                const st = lessonStatus(history, l.ref);
                return (
                  <li key={l.ref}>
                    <button
                      type="button"
                      className="gt-node"
                      aria-current={l.ref === ref ? 'true' : undefined}
                      data-testid="curriculum-box-lesson"
                      title={`${l.code} · ${l.title} (${l.unit})`}
                      onClick={() => {
                        setRef(l.ref);
                        setTick([]);
                      }}
                    >
                      <span className="gt-node__code">{l.code}</span>
                      <span className="gt-node__name">{l.title}</span>
                      <Badge tone={st.tone}>{st.text}</Badge>
                    </button>
                  </li>
                );
              })}
              {c && !shown.length && <li className="acc-muted">Không có lesson khớp.</li>}
            </ul>
            <div className="pickbox__set" data-testid="curriculum-box-set">
              {!open && <p className="acc-muted">Chọn một lesson để xem tài nguyên trong set.</p>}
              {open && (
                <>
                  <h3 className="acc-h3">
                    {open.code} · {open.title}
                  </h3>
                  <ul className="ops-list">
                    {open.set.map((x) => {
                      const on = tick.includes(x.ref);
                      const at = history?.shownAt[x.ref];
                      return (
                        <li key={x.ref}>
                          <label className="enroll-pick">
                            <input
                              type="checkbox"
                              checked={on}
                              onChange={() =>
                                setTick(on ? tick.filter((y) => y !== x.ref) : [...tick, x.ref])
                              }
                            />
                            <span className="enroll-pick__name">
                              {c?.items[x.ref]?.title ?? 'Thiếu bài'}
                            </span>
                            {at ? (
                              <Badge tone="ok">Đã chiếu ở buổi {dateText(at)}</Badge>
                            ) : (
                              <Badge>Chưa chiếu</Badge>
                            )}
                            {!on && <Badge tone="info">Để buổi sau</Badge>}
                          </label>
                        </li>
                      );
                    })}
                    {!open.set.length && (
                      <li className="acc-muted">Lesson đứng một mình (không có set).</li>
                    )}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="pickbox__foot">
        <span data-testid="curriculum-box-count">Đã chọn {picked.length} mục</span>
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          disabled={!ref || busy}
          data-testid="curriculum-box-add"
          onClick={() => void add()}
        >
          Thêm vào buổi
        </button>
      </div>
    </Drawer>
  );
}
