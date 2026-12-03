// Hộp "Chọn từ giáo trình" (khung chung `PickFrame`; kế hoạch GT-11, GT-12): tiêu đề nêu buổi và Unit; cột trái
// chuyển nhóm; chọn giáo trình của lớp, tìm lesson theo mã hoặc tên, nhãn Gợi ý / Đã dạy xong / Dạy dở, mở xem tài
// nguyên. Thêm một lesson là thêm đủ tài nguyên; lesson đã bỏ bớt mục thì "Thêm lại" lấy lại đủ.
import { useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { unitEntries } from '../core/curriculumData';
import type { Curriculum } from '../core/serverLib';
import type { LessonHead } from './journeyTypes';
import { teach, viewItem } from './KhoBai';
import { LessonMark } from './ClassWeek';
import { Badge } from './OpsKit';
import { PickFrame, type PickGroup } from './PickFrame';
import { ResourceLine } from './ResourceLine';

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
    { id: string; curriculumId: string; name: string; isDefault?: boolean }[] | null
  >(null);
  const [bid, setBid] = useState('');
  // `null`: chưa chọn tay, dùng lesson gợi ý; `''`: đã thu hết.
  const [chosen, setChosen] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void api<{
      branches: { id: string; curriculumId: string; name: string; isDefault?: boolean }[];
    }>('GET', `/schools/${sid}/classes/${cid}/schedules`).then((r) => {
      setBranches(r.ok ? r.data.branches : []);
      // Mặc định: giáo trình mặc định của lớp, không có thì giáo trình đầu.
      if (r.ok) setBid((r.data.branches.find((b) => b.isDefault) ?? r.data.branches[0])?.id ?? '');
    });
  }, [sid, cid]);
  const curOf = (id?: string) => cur.find((x) => x.id === id);
  const lessonsOf = (cu?: Curriculum) =>
    (cu?.units ?? []).flatMap((u) =>
      unitEntries(u).map((k) => ({
        ...k,
        unit: u.name,
        unitId: u.id,
        cid: cu!.id,
        cname: cu!.name,
        key: `${cu!.id}:${k.id}`,
      })),
    );
  /** Giáo trình đang chọn ở ô xổ xuống. */
  const c = curOf(branches?.find((b) => b.id === bid)?.curriculumId);
  const lessons = lessonsOf(c);
  /** Mọi giáo trình đã gán cho lớp (mỗi giáo trình một lần): ô tìm tìm trong tất cả. */
  const everyCur = [...new Set((branches ?? []).map((b) => b.curriculumId))]
    .map((id) => curOf(id))
    .filter((x): x is Curriculum => !!x);
  const everyLesson = everyCur.flatMap((x) => lessonsOf(x));
  // Lesson gợi ý: đang dạy dở, không thì lesson đầu chưa dạy.
  const suggested =
    lessons.find((l) => history?.taughtRefs.includes(l.id) && !history.doneRefs.includes(l.id)) ??
    lessons.find((l) => !history?.taughtRefs.includes(l.id)) ??
    null;
  const ref = chosen ?? (history ? (suggested?.key ?? '') : '');
  const needle = norm(q.trim());
  const shown = (needle ? everyLesson : lessons).filter(
    (l) => !needle || norm(`${l.code} ${l.name} ${l.unit} ${l.cname}`).includes(needle),
  );
  const open = everyLesson.find((l) => l.key === ref);
  const oc = curOf(open?.cid);
  const had = have.find((h) => h.curriculumId === open?.cid && h.lessonId === open?.id && !h.gone);
  const full = !!had && had.removed === 0;
  const count = open?.items.filter((r) => oc?.items[r]).length ?? 0;
  // Cả Unit: nội dung riêng rồi từng lesson (mục đã có đủ trong buổi thì bỏ qua).
  const wholeUnit = open
    ? everyLesson.filter((l) => l.cid === open.cid && l.unitId === open.unitId)
    : [];
  const addUnit = async () => {
    if (!oc) return;
    setBusy(true);
    for (const k of wholeUnit)
      if (
        !have.some(
          (h) => h.curriculumId === oc.id && h.lessonId === k.id && !h.gone && h.removed === 0,
        )
      )
        await onAdd(oc.id, k.id);
    setBusy(false);
    onClose();
  };
  const add = async () => {
    if (!oc || !open) return;
    setBusy(true);
    await onAdd(oc.id, open.id);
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
          {wholeUnit.length > 1 && (
            <button
              type="button"
              className="ui-btn"
              disabled={busy}
              data-testid="curriculum-box-add-unit"
              onClick={() => void addUnit()}
            >
              Thêm cả Unit
            </button>
          )}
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
          <select
            className="ui-input pickc-select"
            aria-label="Giáo trình đã gán cho lớp"
            data-testid="curriculum-box-select"
            value={bid}
            onChange={(e) => {
              setBid(e.target.value);
              setChosen(null);
            }}
          >
            {branches!.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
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
          const isOpen = l.key === ref;
          return (
            <li key={l.key} className="pickbox__lesson">
              <button
                type="button"
                className="gt-node"
                aria-current={isOpen ? 'true' : undefined}
                aria-expanded={isOpen}
                data-testid="curriculum-box-lesson"
                title={`${l.code} · ${l.name} (${l.unit})`}
                onClick={() => {
                  setChosen(isOpen ? '' : l.key);
                  // Chọn từ kết quả tìm của giáo trình khác: chuyển ô xổ xuống sang giáo trình đó.
                  const b = branches?.find((x) => x.curriculumId === l.cid);
                  if (b && b.id !== bid && !isOpen) setBid(b.id);
                }}
              >
                <span className="gt-node__code">{l.code}</span>
                <span className="gt-node__name">{l.name}</span>
                {needle && everyCur.length > 1 && (
                  <span className="acc-muted pickbox__cur" data-testid="curriculum-box-cur">
                    {l.cname}
                  </span>
                )}
                {suggested?.key === l.key && <Badge tone="info">Gợi ý</Badge>}
                {st.tone !== 'muted' && <LessonMark done={st.tone === 'ok'} label={st.text} />}
                <span className="acc-muted pickbox__n">
                  {l.items.filter((r) => curOf(l.cid)?.items[r]).length} mục
                </span>
              </button>
              {isOpen && (
                <ul className="pickbox__setlist" data-testid="curriculum-box-items">
                  {l.items.map((r, i) => {
                    const it = curOf(l.cid)?.items[r];
                    return (
                      <li key={r} className={i ? 'gt-row--sub' : undefined}>
                        <span className="pickbox__item">
                          <ResourceLine
                            kind={it?.kind}
                            title={it?.title ?? 'Mục không còn'}
                            by={it?.ownerName}
                          />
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
        {(c || needle) && !shown.length && <li className="acc-muted">Không có lesson khớp.</li>}
      </ul>
    </PickFrame>
  );
}
