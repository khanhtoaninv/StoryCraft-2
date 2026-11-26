// Hộp "Chọn từ giáo trình" (màn 6a bản phác; 0.12.45 dùng khung chung `PickFrame`): tiêu đề nêu buổi và Unit;
// cột trái chuyển nhóm; chọn giáo trình của lớp, tìm lesson trong danh sách có nhãn trạng thái. Mở sẵn lesson
// gợi ý (đang dạy dở, không thì lesson đầu chưa dạy) và tick sẵn mục chưa chiếu; set mở ngay dưới lesson, mỗi
// mục một dòng có nhãn trạng thái theo lịch sử buổi. Chân hộp đếm số mục; chọn 0 mục thì nút Thêm tắt.
import { useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { KIND_NAME, type Curriculum } from '../core/serverLib';
import { Badge, dateText } from './OpsKit';
import { PickFrame, type PickGroup } from './PickFrame';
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

/**
 * Trạng thái một mục của set theo lịch sử buổi: đã chiếu (có ngày), hoặc lesson đã dạy xong / đang dạy dở (mục
 * chưa ghi chiếu nhưng lesson đã dạy: không ghi "Chưa chiếu" nữa), hoặc chưa chiếu.
 */
export function setItemStatus(h: LessonHistory | null, lessonRef: string, ref: string) {
  const at = h?.shownAt[ref];
  if (at) return { text: `Đã chiếu ${dateText(at)}`, tone: 'ok' as const, fresh: false };
  if (h?.doneRefs.includes(lessonRef))
    return { text: 'Lesson đã dạy', tone: 'ok' as const, fresh: false };
  if (h?.taughtRefs.includes(lessonRef))
    return { text: 'Lesson dạy dở', tone: 'warn' as const, fresh: true };
  return { text: 'Chưa chiếu', tone: 'muted' as const, fresh: true };
}

const norm = (t: string) =>
  t.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

export function CurriculumPickBox({
  cur,
  sid,
  cid,
  history,
  session,
  inSession,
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
  /** Lesson đã có trong buổi (không đếm thêm lần nữa). */
  inSession: string[];
  onClose: () => void;
  onGroup: (g: PickGroup) => void;
  onAdd: (lessonRef: string, branch: string, picked: Picked[]) => Promise<void>;
}) {
  const [branches, setBranches] = useState<
    { id: string; curriculumId: string; name: string }[] | null
  >(null);
  const [bid, setBid] = useState('');
  // `null`: chưa chọn tay, dùng lesson gợi ý; `''`: đã thu hết.
  const [chosenRef, setRef] = useState<string | null>(null);
  const [q, setQ] = useState('');
  // `null`: tick mặc định (mục chưa chiếu của lesson đang mở).
  const [ticked, setTick] = useState<string[] | null>(null);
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
  // Lesson gợi ý: đang dạy dở, không thì lesson đầu chưa dạy.
  const suggested =
    lessons.find(
      (l) => history?.taughtRefs.includes(l.ref) && !history.doneRefs.includes(l.ref),
    ) ??
    lessons.find((l) => !history?.taughtRefs.includes(l.ref)) ??
    null;
  const ref = chosenRef ?? (history ? (suggested?.ref ?? '') : '');
  // Tick sẵn các mục chưa chiếu của set.
  const tick =
    ticked ??
    (lessons.find((x) => x.ref === ref)?.set ?? [])
      .filter((x) => setItemStatus(history, ref, x.ref).fresh)
      .map((x) => x.ref);
  const pickLesson = (r: string) => {
    setRef(r);
    setTick(null);
  };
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
  // Lesson chưa có trong buổi cũng là một mục (bài chính); lesson đã có chỉ đếm mục set mới tick.
  const lessonNew = !!open && !inSession.includes(open.ref);
  const count = picked.length + (lessonNew ? 1 : 0);
  const add = async () => {
    setBusy(true);
    await onAdd(ref, bid, picked);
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
            <span data-testid="curriculum-box-count">Đã chọn {count} mục</span>
            <span className="acc-muted">
              {' '}
              · chỉ thêm con trỏ tới tài nguyên, không sao chép
            </span>
          </span>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!ref || busy || count === 0}
            data-testid="curriculum-box-add"
            onClick={() => void add()}
          >
            Thêm {count || ''} mục vào buổi
          </button>
        </>
      }
    >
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
                setRef(null);
                setTick(null);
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
      <ul className="pickbox__lessons" data-testid="curriculum-box-set">
        {shown.map((l) => {
          const st = lessonStatus(history, l.ref);
          const isOpen = l.ref === ref;
          return (
            <li key={l.ref} className="pickbox__lesson">
              <button
                type="button"
                className="gt-node"
                aria-current={isOpen ? 'true' : undefined}
                aria-expanded={isOpen}
                data-testid="curriculum-box-lesson"
                title={`${l.code} · ${l.title} (${l.unit})`}
                onClick={() => (isOpen ? setRef('') : pickLesson(l.ref))}
              >
                <span className="gt-node__code">{l.code}</span>
                <span className="gt-node__name">{l.title}</span>
                {suggested?.ref === l.ref && <Badge tone="info">Gợi ý</Badge>}
                <Badge tone={st.tone}>{st.text}</Badge>
                <span className="acc-muted pickbox__n">
                  {l.set.length ? `set ${l.set.length}` : 'một mình'}
                </span>
              </button>
              {isOpen && (
                <ul className="pickbox__setlist" data-testid="curriculum-box-items">
                  {l.set.map((x) => {
                    const on = tick.includes(x.ref);
                    const it = c?.items[x.ref];
                    const s = setItemStatus(history, l.ref, x.ref);
                    return (
                      <li key={x.ref}>
                        <label className="pickbox__item">
                          <input
                            type="checkbox"
                            checked={on}
                            disabled={!it}
                            onChange={() =>
                              setTick(on ? tick.filter((y) => y !== x.ref) : [...tick, x.ref])
                            }
                          />
                          <span className="pickbox__item-name">{it?.title ?? 'Thiếu bài'}</span>
                          {it && <Badge>{KIND_NAME[it.kind]}</Badge>}
                          <Badge tone={s.tone}>{s.text}</Badge>
                          {!on && <Badge tone="info">Để buổi sau</Badge>}
                        </label>
                      </li>
                    );
                  })}
                  {!l.set.length && (
                    <li className="acc-muted">Lesson đứng một mình (không có set).</li>
                  )}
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
