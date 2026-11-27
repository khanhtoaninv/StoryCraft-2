// Hộp "Chọn từ giáo trình" (khung chung `PickFrame`; kế hoạch GT-11, GT-12): tiêu đề nêu buổi và Unit; cột trái
// chuyển nhóm; chọn giáo trình của lớp, tìm lesson theo mã hoặc tên, nhãn Gợi ý / Đã dạy xong / Dạy dở, mở xem tài
// nguyên. Thêm một lesson là thêm đủ tài nguyên; lesson đã bỏ bớt mục thì "Thêm lại" lấy lại đủ.
import { useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { KIND_NAME, type Curriculum } from '../core/serverLib';
import type { LessonHead } from './journeyTypes';
import { teach, viewItem } from './KhoBai';
import { Badge } from './OpsKit';
import { PickFrame, type PickGroup } from './PickFrame';
import { KindCover } from './resourceActions';

export interface LessonHistory {
  /** Lesson đã tick "Đã dạy xong" ở một buổi nào đó. */
  doneRefs: string[];
  /** Lesson đã dạy (xong hoặc dở). */
  taughtRefs: string[];
}

export function lessonStatus(h: LessonHistory | null, ref: string) {
  if (h?.doneRefs.includes(ref)) return { text: 'Đã dạy xong', tone: 'ok' as const };
  if (h?.taughtRefs.includes(ref)) return { text: 'Dạy dở', tone: 'warn' as const };
  return { text: 'Chưa dạy', tone: 'muted' as const };
}

const norm = (t: string) =>
  t.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

export function CurriculumPickBox({
  cur,
  sid,
  cid,
  history,
  session,
  have,
  onClose,
  onGroup,
  onAdd,
}: {
  cur: Curriculum[];
  sid: string;
  cid: string;
  history: LessonHistory | null;
  /** Dòng phụ tiêu đề: buổi nào, Unit nào. */
  session?: string;
  /** Lesson đã có trong buổi. */
  have: LessonHead[];
  onClose: () => void;
  onGroup: (g: PickGroup) => void;
  onAdd: (curriculumId: string, lessonId: string) => Promise<void>;
}) {
  const [branches, setBranches] = useState<
    { id: string; curriculumId: string; name: string }[] | null
  >(null);
  const [bid, setBid] = useState('');
  // `null`: chưa chọn tay, dùng lesson gợi ý; `''`: đã thu hết.
  const [chosen, setChosen] = useState<string | null>(null);
  const [q, setQ] = useState('');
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
  const lessons = (c?.units ?? []).flatMap((u) => u.lessons.map((k) => ({ ...k, unit: u.name })));
  // Lesson gợi ý: đang dạy dở, không thì lesson đầu chưa dạy.
  const suggested =
    lessons.find((l) => history?.taughtRefs.includes(l.id) && !history.doneRefs.includes(l.id)) ??
    lessons.find((l) => !history?.taughtRefs.includes(l.id)) ??
    null;
  const ref = chosen ?? (history ? (suggested?.id ?? '') : '');
  const needle = norm(q.trim());
  const shown = lessons.filter(
    (l) => !needle || norm(`${l.code} ${l.name} ${l.unit}`).includes(needle),
  );
  const open = lessons.find((l) => l.id === ref);
  const had = have.find((h) => h.curriculumId === c?.id && h.lessonId === ref && !h.gone);
  const full = !!had && had.removed === 0;
  const count = open?.items.filter((r) => c?.items[r]).length ?? 0;
  const add = async () => {
    if (!c || !open) return;
    setBusy(true);
    await onAdd(c.id, open.id);
    setBusy(false);
    onClose();
  };
  return (
    <PickFrame
      title="Chọn từ giáo trình"
      session={session}
      group="curriculum"
      onGroup={onGroup}
      testId="curriculum-box"
      onClose={onClose}
      foot={
        <>
          <span>
            <span data-testid="curriculum-box-count">
              {open ? `${open.code} · ${count} mục` : 'Chưa chọn lesson'}
            </span>
            <span className="acc-muted"> · chỉ trỏ tới tài nguyên của lesson, không sao chép</span>
          </span>
          <button type="button" className="ui-btn" onClick={onClose}>
            Hủy
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!open || busy || full}
            data-testid="curriculum-box-add"
            onClick={() => void add()}
          >
            {full ? 'Đã có trong buổi' : had ? 'Thêm lại đủ mục' : 'Thêm lesson vào buổi'}
          </button>
        </>
      }
    >
      {branches && branches.length === 0 && (
        <p className="acc-muted">Lớp chưa được gán giáo trình. Vận hành gán ở Cài đặt lớp.</p>
      )}
      <div className="pickc-top">
        {(branches?.length ?? 0) > 1 && (
          <div className="acc-tabs" role="group" aria-label="Giáo trình đã gán cho lớp">
            {branches!.map((b) => (
              <button
                key={b.id}
                type="button"
                className="acc-tab"
                aria-pressed={b.id === bid}
                aria-selected={b.id === bid}
                onClick={() => {
                  setBid(b.id);
                  setChosen(null);
                }}
              >
                {b.name}
              </button>
            ))}
          </div>
        )}
        <input
          className="ui-input pickc-search"
          type="search"
          placeholder="Tìm lesson theo mã, tên, unit…"
          aria-label="Tìm lesson"
          data-testid="curriculum-box-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <ul className="pickbox__lessons" data-testid="curriculum-box-set">
        {shown.map((l) => {
          const st = lessonStatus(history, l.id);
          const isOpen = l.id === ref;
          return (
            <li key={l.id} className="pickbox__lesson">
              <button
                type="button"
                className="gt-node"
                aria-current={isOpen ? 'true' : undefined}
                aria-expanded={isOpen}
                data-testid="curriculum-box-lesson"
                title={`${l.code} · ${l.name} (${l.unit})`}
                onClick={() => setChosen(isOpen ? '' : l.id)}
              >
                <span className="gt-node__code">{l.code}</span>
                <span className="gt-node__name">{l.name}</span>
                {suggested?.id === l.id && <Badge tone="info">Gợi ý</Badge>}
                <Badge tone={st.tone}>{st.text}</Badge>
                <span className="acc-muted pickbox__n">{l.items.length} mục</span>
              </button>
              {isOpen && (
                <ul className="pickbox__setlist" data-testid="curriculum-box-items">
                  {l.items.map((r, i) => {
                    const it = c?.items[r];
                    return (
                      <li key={r} className={i ? 'gt-row--sub' : undefined}>
                        <span className="pickbox__item">
                          {it && <KindCover kind={it.kind} />}
                          <span className="pickc-row__text">
                            <b>{it?.title ?? 'Mục không còn'}</b>
                            {it && <span className="acc-muted">{KIND_NAME[it.kind]}</span>}
                          </span>
                          {it && (
                            <button
                              type="button"
                              className="ui-btn ui-btn--line"
                              onClick={() =>
                                it.kind === 'course' || it.kind === 'storyline'
                                  ? teach(it)
                                  : void viewItem(it.id)
                              }
                            >
                              Xem
                            </button>
                          )}
                        </span>
                      </li>
                    );
                  })}
                  {!l.items.length && <li className="acc-muted">Lesson chưa có tài nguyên.</li>}
                </ul>
              )}
            </li>
          );
        })}
        {c && !shown.length && <li className="acc-muted">Không có lesson khớp.</li>}
      </ul>
    </PickFrame>
  );
}
