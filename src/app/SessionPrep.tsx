// Chuẩn bị buổi ba nhóm (mốc 12 bản 3.2 đợt 6; KIEN-TRUC 12.8 D7, D8; SPEC §12 bản 3.2, bản phác màn Chuẩn bị
// buổi). Phần 1: chế độ buổi (Trình chiếu / Live Course / Live Quiz, lưu theo buổi), dải nhắc từ buổi trước.
// Phần 2: ba nhóm, mỗi nhóm "+ Nội dung" cùng hàng tiêu đề (trừ Sản phẩm học sinh: "+ Thêm" ở từng em):
// - Giáo trình: lesson chính (và lesson thêm) với set Thu gọn / Mở rộng, tick từng mục của set (không tải lên).
// - Thư viện: bài, tài nguyên, tệp của lớp, link; tải lên / dán link lưu vào Của tôi (Riêng tư) rồi thêm.
// - Sản phẩm học sinh: nhiều sản phẩm mỗi em, có tên hiển thị.
// Kéo ⋮⋮ (hoặc ↑ ↓) đổi thứ tự trong nhóm = thứ tự chiếu (mốc 13 dùng). Cột phải: tiến độ Unit, ô "Đã dạy xong
// lesson chính", ghi chú chuẩn bị (chỉ giáo viên thấy; buổi sau và người dạy thay đọc được). Chỉ lưu con trỏ.
import { useCallback, useEffect, useState, type DragEvent, type ReactNode } from 'react';
import { api } from '../core/apiClient';
import type { Curriculum, ItemKind } from '../core/serverLib';
import { confirmDialog, toast } from '../ui/overlay';
import type { SessionView } from './ClassSchedule';
import { libApi } from './ctx';
import { teach, viewItem } from './KhoBai';
import type { SessionItem } from './journeyTypes';
import { ITEM_KIND_NAME } from './journeyTypes';
import { Avatar, Badge, dateText } from './OpsKit';
import { IconButton } from '../ui/IconButton';
import { CurriculumPickBox, lessonStatus, type LessonHistory } from './CurriculumPickBox';
import { removeWork, StudentWorkBox, type PrepWork } from './StudentWorkBox';
import { ResourcePicker, type Picked } from './ResourcePicker';
import { sessionLabel, type PickGroup } from './PickFrame';

/** Mở một mục của buổi: bài app → chạy bài; tài nguyên → xem; tệp của lớp, link → thẻ mới. */
export function openItem(sid: string, cid: string, it: Pick<SessionItem, 'kind' | 'ref'>) {
  if (it.kind === 'lesson') return teach({ kind: 'course' as ItemKind, id: it.ref });
  if (it.kind === 'item') return void viewItem(it.ref);
  if (it.kind === 'link') return void window.open(it.ref, '_blank', 'noopener');
  window.open(`/api/v1/schools/${sid}/classes/${cid}/files/${it.ref}/raw`, '_blank', 'noopener');
}

/** Thêm các mục đã chọn vào buổi (nhóm Thư viện mặc định). */
export async function addItems(
  base: string,
  list: Picked[],
  group: 'library' | 'curriculum' = 'library',
  lessonRef?: string,
) {
  let n = 0;
  for (const p of list) {
    const r = await api('POST', `${base}/items`, {
      kind: p.kind,
      ref: p.ref,
      title: p.title,
      group,
      lessonRef,
    });
    if (!r.ok) toast(`${p.title}: ${r.message}`, 'error');
    else n++;
  }
  if (n) toast(`Đã thêm ${n} mục vào buổi.`);
}

export const LIVE_MODE_NAME = {
  present: 'Trình chiếu',
  live_course: 'Live Course',
  live_quiz: 'Live Quiz',
} as const;
export type LiveMode = keyof typeof LIVE_MODE_NAME;

interface Mark {
  branch: string;
  ref: string;
  role: string;
  done: boolean;
  shown: string[];
}
type Work = PrepWork;

export function SessionPrep({
  sid,
  cid,
  base,
  items,
  prep,
  editable,
  onChange,
  session,
  info,
  lessonTools,
}: {
  /** Thông tin buổi ở Phần 1 (ngày giờ, giáo viên, hình thức). */
  info?: ReactNode;
  /** Lesson theo kế hoạch của buổi (mở bài, đổi lesson), đặt trong nhóm Giáo trình. */
  lessonTools?: ReactNode;
  sid: string;
  cid: string;
  /** Đường API của buổi. */
  base: string;
  items: SessionItem[];
  prep: string;
  editable: boolean;
  onChange: () => void;
  session?: SessionView & { liveMode?: LiveMode; joinCode?: string | null };
}) {
  const [picking, setPicking] = useState(false);
  const [box, setBox] = useState(false);
  const [note, setNote] = useState(prep);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [cur, setCur] = useState<Curriculum[]>([]);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [roster, setRoster] = useState<{ id: string; name: string }[]>([]);
  const [works, setWorks] = useState<Work[]>([]);
  // 0.12.46: Phần 1 có ba ô như bản phác: buổi trước, cần lưu ý, còn dang dở.
  const [hint, setHint] = useState<{
    prep: string | null;
    partial: string[];
    last: {
      at: number | null;
      lessons: string[];
      absent: string[];
      homework: string;
      summary: string | null;
    } | null;
    notes: string[];
    unclosed: number;
  } | null>(null);
  const [history, setHistory] = useState<LessonHistory | null>(null);
  const [workFor, setWorkFor] = useState<string | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const load = useCallback(() => {
    void api<Mark[]>('GET', `${base}/lessons`).then((r) => r.ok && setMarks(r.data));
    void api<Work[]>('GET', `${base}/works`).then((r) => r.ok && setWorks(r.data));
  }, [base]);
  useEffect(() => {
    load();
    void libApi()
      ?.curricula()
      .then(setCur, () => setCur([]));
    void api<{ students: { id: string; name: string }[] }>(
      'GET',
      `/schools/${sid}/classes/${cid}/students`,
    ).then((r) => r.ok && setRoster(r.data.students));
    void api<
      LessonHistory & {
        recent: {
          id: string;
          at: number | null;
          prep: string | null;
          lessons: { title: string; done: boolean }[];
          absentNames: string[];
          homework: { done: number; total: number; notDone: string[] };
          summary: string | null;
          closed: boolean;
        }[];
        suggest: { partial: { title: string }[] }[];
        noWork: string[];
        absentStreak: { name: string }[];
      }
    >('GET', `/schools/${sid}/classes/${cid}/brief`).then((r) => {
      if (!r.ok) return;
      // Buổi trước = buổi gần nhất đã qua khác buổi đang chuẩn bị.
      const last = r.data.recent.find((x) => x.id !== session?.id) ?? null;
      setHint({
        prep: last?.prep ?? null,
        partial: r.data.suggest.flatMap((x) => x.partial.map((p) => p.title)),
        last: last && {
          at: last.at,
          lessons: last.lessons.map((l) => `${l.title}${l.done ? ' (xong)' : ' (dạy dở)'}`),
          absent: last.absentNames,
          homework: last.homework.total
            ? `${last.homework.done}/${last.homework.total} em làm bài về nhà`
            : '',
          summary: last.summary,
        },
        notes: [
          ...(r.data.absentStreak.length
            ? [`Vắng 2 buổi liên tiếp: ${r.data.absentStreak.map((x) => x.name).join(', ')}`]
            : []),
          ...(last?.homework.notDone.length
            ? [`Chưa làm bài về nhà: ${last.homework.notDone.join(', ')}`]
            : []),
          ...(last?.prep ? [`Ghi chú buổi trước: ${last.prep}`] : []),
        ],
        unclosed: r.data.recent.filter((x) => !x.closed && x.id !== session?.id).length,
      });
      if (r.data.noWork.length)
        setHint((h) => h && { ...h, notes: [...h.notes, `Chưa nộp sản phẩm: ${r.data.noWork.join(', ')}`] });
      setHistory({
        doneRefs: r.data.doneRefs ?? [],
        taughtRefs: r.data.taughtRefs ?? [],
        shownAt: r.data.shownAt ?? {},
      });
    });
  }, [load, sid, cid, session?.id]);

  const group = (g: string) =>
    items.filter((x) => (x.group ?? 'library') === g).sort((a, b) => a.pos - b.pos);
  const lib = group('library');
  const curItems = group('curriculum');
  /** Set của một lesson (mã dòng bài) theo giáo trình đã gán cho lớp. */
  const lessonInfo = (ref: string) => {
    for (const c of cur)
      for (const u of c.units) {
        const i = u.lessons.indexOf(ref);
        if (i >= 0) return { c, set: u.sets?.[i] ?? [], code: u.codes?.[i] ?? '' };
      }
    return null;
  };
  const mains = (session?.lesson.items ?? []).filter((i) => i.ref);
  const extras = marks.filter((m) => m.role !== 'main');
  const shownOf = (ref: string) => marks.flatMap((m) => (m.ref === ref ? m.shown : []));

  const reorder = async (g: string, ids: string[]) => {
    // Thứ tự chung: nhóm Giáo trình, Thư viện; trong nhóm theo `ids`.
    const order = [
      ...(g === 'curriculum' ? ids : curItems.map((x) => x.id)),
      ...(g === 'library' ? ids : lib.map((x) => x.id)),
    ];
    const r = await api('PUT', `${base}/items`, { order });
    if (!r.ok) return toast(r.message, 'error');
    onChange();
  };
  const move = (g: string, list: SessionItem[], i: number, d: -1 | 1) => {
    const ids = list.map((x) => x.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    void reorder(g, ids);
  };
  const dropOn = (g: string, list: SessionItem[], target: string) => {
    if (!drag || drag === target) return;
    const ids = list.map((x) => x.id).filter((x) => x !== drag);
    const k = ids.indexOf(target);
    if (k < 0) return;
    ids.splice(k, 0, drag);
    setDrag(null);
    void reorder(g, ids);
  };
  const remove = async (it: SessionItem) => {
    const ok = await confirmDialog({
      title: `Bỏ "${it.title}" khỏi buổi?`,
      body: 'Chỉ bỏ khỏi buổi này; bài, tệp gốc vẫn còn.',
      confirmLabel: 'Bỏ khỏi buổi',
      danger: true,
    });
    if (!ok.ok) return;
    const r = await api('DELETE', `${base}/items/${it.id}`);
    if (!r.ok) return toast(r.message, 'error');
    onChange();
  };
  /** Tick / bỏ tick một mục của set (nhóm Giáo trình): thêm / bỏ con trỏ. */
  const toggleSet = async (lessonRef: string, ref: string, on: boolean) => {
    const c = lessonInfo(lessonRef)?.c;
    const it = c?.items[ref];
    if (!it) return toast('Mục không còn trong thư viện.', 'warn');
    if (on)
      await addItems(
        base,
        [
          {
            kind: it.kind === 'course' ? 'lesson' : 'item',
            ref: it.id,
            title: it.title,
            itemKind: it.kind,
          } as Picked,
        ],
        'curriculum',
        lessonRef,
      );
    else {
      const row = curItems.find((x) => x.ref === it.id && x.lessonRef === lessonRef);
      if (row) await api('DELETE', `${base}/items/${row.id}`);
    }
    onChange();
  };
  const saveNote = async () => {
    if (note.trim() === prep.trim()) return;
    const r = await api('PUT', `${base}/prep`, { text: note });
    if (!r.ok) return toast(r.message, 'error');
    toast('Đã lưu ghi chú chuẩn bị.');
    onChange();
  };
  /** Ô "Đã dạy xong lesson chính": ghi tiến độ của buổi (lesson chính + lesson thêm giữ nguyên). */
  const setDone = async (done: boolean) => {
    const list = [
      ...mains.map((m) => ({
        branch: m.branch,
        ref: m.ref!,
        role: 'main',
        done,
        shown: marks.find((x) => x.ref === m.ref)?.shown,
      })),
      ...extras.map((x) => ({ ...x })),
    ];
    const r = await api('PUT', `${base}/lessons`, { items: list });
    if (!r.ok) return toast(r.message, 'error');
    load();
    onChange();
  };
  const setMode = async (m: LiveMode) => {
    const r = await api('PATCH', base, { liveMode: m });
    if (!r.ok) return toast(r.message, 'error');
    toast(`Chế độ buổi: ${LIVE_MODE_NAME[m]}.`);
    onChange();
  };
  const mainDone = mains.length > 0 && mains.every((m) => marks.find((x) => x.ref === m.ref)?.done);
  const dragProps = (g: string, list: SessionItem[], id: string) =>
    editable
      ? {
          draggable: true,
          onDragStart: (e: DragEvent) => {
            e.dataTransfer.effectAllowed = 'move';
            setDrag(id);
          },
          onDragOver: (e: DragEvent) => drag && e.preventDefault(),
          onDrop: (e: DragEvent) => {
            e.preventDefault();
            dropOn(g, list, id);
          },
          onDragEnd: () => setDrag(null),
        }
      : {};
  const row = (g: string, list: SessionItem[], it: SessionItem, i: number) => (
    <li key={it.id} data-testid="item-row" data-group={g} {...dragProps(g, list, it.id)}>
      <span className="acc-row">
        {editable && (
          <span className="prep-grip" aria-hidden="true" title="Kéo để đổi thứ tự">
            ⋮⋮
          </span>
        )}
        <Badge>{ITEM_KIND_NAME[it.kind]}</Badge>
        <span>{it.title}</span>
      </span>
      <span className="acc-actions">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          onClick={() => openItem(sid, cid, it)}
        >
          Mở
        </button>
        {editable && (
          <>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              aria-label={`Đưa ${it.title} lên`}
              disabled={i === 0}
              onClick={() => move(g, list, i, -1)}
            >
              ↑
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              aria-label={`Đưa ${it.title} xuống`}
              disabled={i === list.length - 1}
              onClick={() => move(g, list, i, 1)}
            >
              ↓
            </button>
            <button type="button" className="ui-btn ui-btn--line" onClick={() => void remove(it)}>
              Bỏ
            </button>
          </>
        )}
      </span>
    </li>
  );
  const unit = (session?.lesson.items ?? []).find((i) => i.unit)?.unit;
  /** Unit đang học: danh sách lesson kèm trạng thái cho cột phải. */
  const unitLessons = (() => {
    for (const m of mains) {
      const found = lessonInfo(m.ref!);
      const u = found?.c.units.find((x) => x.lessons.includes(m.ref!));
      if (found && u)
        return u.lessons.map((ref, i) => ({
          ref,
          code: u.codes?.[i] ?? '',
          title: found.c.items[ref]?.title ?? 'Thiếu bài',
          here: mains.some((x) => x.ref === ref),
        }));
    }
    return [];
  })();
  const mode = session?.liveMode ?? 'present';
  // 6a, 6b, 6c dùng chung khung: tiêu đề nêu buổi, cột trái chuyển nhóm.
  const boxLabel = sessionLabel(session?.scheduledAt, unit?.unitName);
  const toGroup = (g: PickGroup) => {
    setPicking(g === 'library');
    setBox(g === 'curriculum');
    setWorkFor(g === 'student' ? '' : null);
  };
  return (
    <div className="prep" data-testid="panel-items">
      <div className="prep__main">
        <section className="acc-card" data-testid="prep-part1">
          <h3 className="acc-h3">Phần 1 · Thông tin buổi</h3>
          {info}
          <div className="ops-field">
            <span className="ops-field__label">Chế độ buổi</span>
            <div
              className="prep-modes"
              role="group"
              aria-label="Chế độ buổi"
              data-testid="prep-live-mode"
            >
              {(Object.keys(LIVE_MODE_NAME) as LiveMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  data-mode={m}
                  disabled={!editable || session?.status === 'done'}
                  onClick={() => mode !== m && void setMode(m)}
                >
                  {LIVE_MODE_NAME[m]}
                </button>
              ))}
            </div>
          </div>
          {hint && (
            <div className="prep-boxes" data-testid="prep-reminder">
              <div className="prep-box" data-testid="prep-box-last">
                <b>Buổi trước</b>
                {hint.last ? (
                  <>
                    <span>
                      {dateText(hint.last.at)} · {hint.last.lessons.join(' · ') || 'không ghi lesson'}
                    </span>
                    <span className="acc-muted">
                      Vắng: {hint.last.absent.join(', ') || 'không'}
                      {hint.last.homework ? ` · ${hint.last.homework}` : ''}
                    </span>
                    {hint.last.summary && <span className="acc-muted">{hint.last.summary}</span>}
                  </>
                ) : (
                  <span className="acc-muted">Đây là buổi đầu của lớp.</span>
                )}
              </div>
              <div className="prep-box" data-testid="prep-box-notes">
                <b>Cần lưu ý</b>
                {hint.notes.map((n) => (
                  <span key={n}>{n}</span>
                ))}
                {!hint.notes.length && <span className="acc-muted">Không có gì cần lưu ý.</span>}
              </div>
              <div className="prep-box prep-box--warn" data-testid="prep-box-partial">
                <b>Còn dang dở</b>
                {hint.partial.map((p) => (
                  <span key={p}>Dạy dở: {p}</span>
                ))}
                {hint.unclosed > 0 && <span>{hint.unclosed} báo cáo buổi chưa chốt</span>}
                {!hint.partial.length && !hint.unclosed && (
                  <span className="acc-muted">Không còn việc dang dở.</span>
                )}
              </div>
            </div>
          )}
          <a
            className="acc-link prep-classlink"
            href={`#/truong/${sid}/lop/${cid}`}
            data-testid="prep-class-link"
          >
            Xem trang lớp
          </a>
        </section>

        <h3 className="acc-h2 prep-part2">Phần 2 · Chọn nội dung</h3>
        <section className="acc-card" data-testid="prep-group-curriculum">
          <div className="acc-row acc-row--between">
            <h3 className="acc-h3">Giáo trình</h3>
            {editable && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid="prep-add-curriculum"
                onClick={() => setBox(true)}
              >
                + Nội dung
              </button>
            )}
          </div>
          {lessonTools}
          {mains.length === 0 && extras.length === 0 && (
            <p className="acc-muted">Buổi chưa có lesson theo giáo trình.</p>
          )}
          <ul className="ops-list">
            {[
              ...mains.map((m) => ({ ref: m.ref!, title: m.title, role: 'main' })),
              ...extras.map((x) => ({ ref: x.ref, title: null as string | null, role: x.role })),
            ].map((l) => {
              const info = lessonInfo(l.ref);
              const set = info?.set ?? [];
              const shown = shownOf(l.ref);
              const isOpen = open[l.ref] ?? true;
              return (
                <li key={`${l.role}-${l.ref}`} className="prep-lesson" data-testid="prep-lesson">
                  <span className="acc-row">
                    <Badge tone="ok">
                      {l.role === 'reopen'
                        ? 'Mở lại'
                        : l.role === 'extra'
                          ? 'Lesson thêm'
                          : 'Lesson chính'}
                    </Badge>
                    <b>
                      {info?.code ? `${info.code} · ` : ''}
                      {l.title ?? info?.c.items[l.ref]?.title ?? 'Lesson'}
                    </b>
                    {set.length > 0 && (
                      <span className="acc-muted" data-testid="prep-set-count">
                        set {set.length} mục · đã chiếu{' '}
                        {set.filter((x) => shown.includes(x.ref)).length}/{set.length}
                      </span>
                    )}
                    {set.length > 0 && (
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        data-testid="prep-toggle"
                        aria-expanded={isOpen}
                        onClick={() => setOpen((o) => ({ ...o, [l.ref]: !isOpen }))}
                      >
                        {isOpen ? 'Thu' : 'Mở'}
                      </button>
                    )}
                  </span>
                  {set.length > 0 && isOpen && (
                    <ul className="acc-list prep-set" data-testid="prep-set">
                      {set.map((x) => {
                        const it = info!.c.items[x.ref];
                        const on =
                          !!it && curItems.some((r) => r.ref === it.id && r.lessonRef === l.ref);
                        return (
                          <li key={x.ref}>
                            <label className="acc-inline">
                              <input
                                type="checkbox"
                                checked={on}
                                disabled={!editable || !it}
                                onChange={(e) => void toggleSet(l.ref, x.ref, e.target.checked)}
                              />
                              {it?.title ?? 'Thiếu bài'}
                            </label>
                            <span className="prep-flags">
                              <Badge tone={shown.includes(x.ref) ? 'ok' : 'muted'}>
                                {shown.includes(x.ref) ? 'Đã chiếu' : 'Chưa chiếu'}
                              </Badge>
                              {!on && <Badge tone="info">Để buổi sau</Badge>}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
          {curItems.length > 0 && (
            <ul className="ops-list">
              {curItems.map((it, i) => row('curriculum', curItems, it, i))}
            </ul>
          )}
        </section>

        <section className="acc-card" data-testid="prep-group-library">
          <div className="acc-row acc-row--between">
            <h3 className="acc-h3">Thư viện ({lib.length})</h3>
            {editable && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                onClick={() => setPicking(true)}
                data-testid="items-add"
              >
                + Nội dung
              </button>
            )}
          </div>
          {lib.length === 0 && (
            <p className="acc-muted">
              Chưa có. Thêm bài, tài nguyên thư viện, tệp của lớp hoặc link.
            </p>
          )}
          <ul className="ops-list">{lib.map((it, i) => row('library', lib, it, i))}</ul>
        </section>

        <section className="acc-card" data-testid="prep-group-student">
          <h3 className="acc-h3">Sản phẩm học sinh</h3>
          <ul className="ops-list">
            {roster.map((st) => (
              <li key={st.id} className="gt-row" data-testid="prep-student">
                <span className="gt-row__name">
                  <Avatar name={st.name} size={28} />
                  <b>{st.name}</b>
                  {works
                    .filter((w) => w.studentId === st.id)
                    .map((w) => (
                      <span key={w.id} className="acc-chip prep-chip">
                        <a
                          href={w.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          data-testid="prep-work"
                        >
                          {w.title || 'Sản phẩm'}
                        </a>
                        {editable && (
                          <IconButton
                            icon="close"
                            label={`Gỡ ${w.title || 'sản phẩm'} của ${st.name}`}
                            onClick={() => void removeWork(base, w).then((ok) => ok && load())}
                          />
                        )}
                      </span>
                    ))}
                </span>
                {editable && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    data-testid="prep-work-add"
                    onClick={() => setWorkFor(st.id)}
                  >
                    + Thêm
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <aside className="prep__side" data-testid="prep-side">
        {unit && (
          <p className={unit.over ? 'acc-warn' : 'acc-muted'} data-testid="prep-unit">
            <b>Tiến độ {unit.unitName}</b> · buổi {unit.n}
            {unit.quota ? `/${unit.quota}` : ''}
            {unit.over ? ' (vượt định mức)' : ''}
          </p>
        )}
        {unitLessons.length > 0 && (
          <ol className="prep-unit-list" data-testid="prep-unit-lessons">
            {unitLessons.map((l) => {
              const st = l.here
                ? { text: 'Buổi này', tone: 'info' as const }
                : lessonStatus(history, l.ref);
              return (
                <li key={l.ref} aria-current={l.here ? 'true' : undefined}>
                  <span className="prep-dot" data-tone={st.tone} aria-hidden="true" />
                  <span className="prep-unit-list__name" title={l.title}>
                    {l.code ? `${l.code} · ` : ''}
                    {l.title}
                  </span>
                  <span className="prep-unit-list__st">{st.text}</span>
                </li>
              );
            })}
          </ol>
        )}
        {mains.length > 0 && (
          <label className="ui-check acc-check">
            <input
              type="checkbox"
              data-testid="prep-main-done"
              checked={mainDone}
              disabled={!editable}
              onChange={(e) => void setDone(e.target.checked)}
            />
            <span>Đã dạy xong lesson chính</span>
          </label>
        )}
        <label className="ops-field">
          <span className="ops-field__label">Ghi chú chuẩn bị</span>
          <textarea
            className="ui-input ops-note-input"
            value={note}
            disabled={!editable}
            placeholder="Ví dụ: in 10 phiếu, chuẩn bị loa, chia nhóm 4 em"
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => void saveNote()}
            data-testid="prep-note"
          />
        </label>
        <p className="acc-muted">Chỉ giáo viên thấy; buổi sau và người dạy thay đọc được.</p>
        <div className="prep-live" data-testid="prep-live-box">
          <b>Live</b>
          <span>
            {LIVE_MODE_NAME[mode]}
            {mode === 'present'
              ? ': không cần mã vào buổi.'
              : session?.joinCode
                ? ` · mã buổi ${session.joinCode}`
                : ': mã buổi có khi bắt đầu.'}
          </span>
        </div>
      </aside>

      {picking && (
        <ResourcePicker
          sources={['library', 'mine', 'class', 'link']}
          sid={sid}
          cid={cid}
          title="Chọn từ Thư viện"
          session={boxLabel}
          onGroup={toGroup}
          onClose={() => setPicking(false)}
          onPick={async (list) => {
            await addItems(base, list);
            onChange();
          }}
        />
      )}
      {workFor !== null && (
        <StudentWorkBox
          session={boxLabel}
          onGroup={toGroup}
          sid={sid}
          cid={cid}
          base={base}
          roster={roster}
          works={works}
          start={workFor}
          onClose={() => setWorkFor(null)}
          onChanged={load}
        />
      )}
      {box && (
        <CurriculumPickBox
          cur={cur}
          sid={sid}
          cid={cid}
          history={history}
          session={boxLabel}
          inSession={[...mains.map((m) => m.ref!), ...marks.map((m) => m.ref)]}
          onClose={() => setBox(false)}
          onGroup={toGroup}
          onAdd={async (lessonRef, branch, picked) => {
            // Lesson kế tiếp (lớp nhanh) hoặc mở lại lesson cũ: ghi tiến độ, rồi thêm các mục đã tick.
            const role = marks.some((m) => m.ref === lessonRef) ? 'reopen' : 'extra';
            const list = [
              ...marks.map((m) => ({ ...m })),
              ...(mains.some((m) => m.ref === lessonRef) || marks.some((m) => m.ref === lessonRef)
                ? []
                : [{ branch, ref: lessonRef, role, done: false }]),
            ];
            await api('PUT', `${base}/lessons`, { items: list });
            await addItems(base, picked, 'curriculum', lessonRef);
            load();
            onChange();
          }}
        />
      )}
    </div>
  );
}
