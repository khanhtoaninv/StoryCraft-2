// Chuẩn bị buổi ba nhóm (mốc 12 bản 3.2 đợt 6; KIEN-TRUC 12.8 D7, D8; SPEC §12 bản 3.2, bản phác màn Chuẩn bị
// buổi). Phần 1: chế độ buổi (Trình chiếu / Live Course / Live Quiz, lưu theo buổi), dải nhắc từ buổi trước.
// Phần 2: ba nhóm, mỗi nhóm "+ Nội dung" cùng hàng tiêu đề (trừ Sản phẩm học sinh: "+ Thêm" ở từng em):
// - Giáo trình: lesson chính (và lesson thêm) với set Thu gọn / Mở rộng, tick từng mục của set (không tải lên).
// - Thư viện: bài, tài nguyên, tệp của lớp, link; tải lên / dán link lưu vào Của tôi (Riêng tư) rồi thêm.
// - Sản phẩm học sinh: nhiều sản phẩm mỗi em, có tên hiển thị.
// Kéo ⋮⋮ (hoặc ↑ ↓) đổi thứ tự trong nhóm = thứ tự chiếu (mốc 13 dùng). Cột phải: tiến độ Unit, ô "Đã dạy xong
// lesson chính", ghi chú chuẩn bị (chỉ giáo viên thấy; buổi sau và người dạy thay đọc được). Chỉ lưu con trỏ.
import { useCallback, useEffect, useState, type DragEvent } from 'react';
import { api } from '../core/apiClient';
import type { Curriculum, ItemKind } from '../core/serverLib';
import { confirmDialog, toast } from '../ui/overlay';
import type { SessionView } from './ClassSchedule';
import { libApi } from './ctx';
import { teach, viewItem } from './KhoBai';
import type { SessionItem } from './journeyTypes';
import { ITEM_KIND_NAME } from './journeyTypes';
import { Badge } from './OpsKit';
import { ResourcePicker, type Picked } from './ResourcePicker';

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
interface Work {
  id: string;
  studentId: string;
  url: string;
  title: string | null;
}

export function SessionPrep({
  sid,
  cid,
  base,
  items,
  prep,
  editable,
  onChange,
  session,
}: {
  sid: string;
  cid: string;
  /** Đường API của buổi. */
  base: string;
  items: SessionItem[];
  prep: string;
  editable: boolean;
  onChange: () => void;
  session?: SessionView & { liveMode?: LiveMode };
}) {
  const [picking, setPicking] = useState(false);
  const [box, setBox] = useState(false);
  const [note, setNote] = useState(prep);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [cur, setCur] = useState<Curriculum[]>([]);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [roster, setRoster] = useState<{ id: string; name: string }[]>([]);
  const [works, setWorks] = useState<Work[]>([]);
  const [hint, setHint] = useState<{ prep: string | null; partial: string[] } | null>(null);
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
    void api<{
      recent: { prep: string | null }[];
      suggest: { partial: { title: string }[] }[];
    }>('GET', `/schools/${sid}/classes/${cid}/brief`).then(
      (r) =>
        r.ok &&
        setHint({
          prep: r.data.recent[0]?.prep ?? null,
          partial: r.data.suggest.flatMap((x) => x.partial.map((p) => p.title)),
        }),
    );
  }, [load, sid, cid]);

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
  /** "+ Thêm" sản phẩm cho một em: tên hiển thị + link (nhiều sản phẩm mỗi em). */
  const addWork = async (st: { id: string; name: string }) => {
    const d = await confirmDialog({
      title: `Sản phẩm của ${st.name}`,
      fields: [
        { label: 'Tên hiển thị', value: '' },
        { label: 'Dán link (https://…)', value: '' },
      ],
      confirmLabel: 'Thêm',
    });
    if (!d.ok) return;
    const [title, url] = d.values ?? [];
    const r = await api('POST', `${base}/works`, {
      rows: [{ studentId: st.id, url: (url ?? '').trim(), title }],
    });
    if (!r.ok) return toast(r.message, 'error');
    load();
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
  return (
    <div className="prep" data-testid="panel-items">
      <div className="prep__main">
        <section className="acc-card" data-testid="prep-part1">
          <h3 className="acc-h3">Phần 1 · Buổi học</h3>
          <label className="ops-field">
            <span className="ops-field__label">Chế độ buổi</span>
            <select
              className="ui-input"
              aria-label="Chế độ buổi"
              data-testid="prep-live-mode"
              value={session?.liveMode ?? 'present'}
              disabled={!editable || session?.status === 'done'}
              onChange={(e) => void setMode(e.target.value as LiveMode)}
            >
              {(Object.keys(LIVE_MODE_NAME) as LiveMode[]).map((m) => (
                <option key={m} value={m}>
                  {LIVE_MODE_NAME[m]}
                </option>
              ))}
            </select>
          </label>
          {hint && (hint.prep || hint.partial.length > 0) && (
            <p className="acc-warn" data-testid="prep-reminder">
              Nhắc từ buổi trước:
              {hint.partial.length ? ` còn dang dở ${hint.partial.join(', ')}.` : ''}
              {hint.prep ? ` Ghi chú: ${hint.prep}` : ''}
            </p>
          )}
        </section>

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
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        data-testid="prep-toggle"
                        onClick={() => setOpen((o) => ({ ...o, [l.ref]: !isOpen }))}
                      >
                        {isOpen ? 'Thu gọn' : 'Mở rộng'}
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
                            <span className="acc-muted">
                              {shown.includes(x.ref) ? ' · đã chiếu' : ' · chưa chiếu'}
                              {!on ? ' · để buổi sau' : ''}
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
              <li key={st.id} data-testid="prep-student">
                <span>
                  <b>{st.name}</b>{' '}
                  {works
                    .filter((w) => w.studentId === st.id)
                    .map((w) => (
                      <a
                        key={w.id}
                        className="acc-chip"
                        href={w.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        data-testid="prep-work"
                      >
                        {w.title || 'Sản phẩm'}
                      </a>
                    ))}
                </span>
                {editable && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    data-testid="prep-work-add"
                    onClick={() => void addWork(st)}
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
            {unit.unitName} · buổi {unit.n}
            {unit.quota ? `/${unit.quota}` : ''}
          </p>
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
      </aside>

      {picking && (
        <ResourcePicker
          sources={['library', 'mine', 'class', 'link']}
          sid={sid}
          cid={cid}
          onClose={() => setPicking(false)}
          onPick={async (list) => {
            await addItems(base, list);
            onChange();
          }}
        />
      )}
      {box && (
        <CurriculumBox
          cur={cur}
          sid={sid}
          cid={cid}
          onClose={() => setBox(false)}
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

/** Hộp chọn Giáo trình: giáo trình đã gán cho lớp → lesson → tick từng mục của set (không tải lên). */
function CurriculumBox({
  cur,
  sid,
  cid,
  onClose,
  onAdd,
}: {
  cur: Curriculum[];
  sid: string;
  cid: string;
  onClose: () => void;
  onAdd: (lessonRef: string, branch: string, picked: Picked[]) => Promise<void>;
}) {
  const [branches, setBranches] = useState<{ id: string; curriculumId: string; name: string }[]>(
    [],
  );
  const [bid, setBid] = useState('');
  const [ref, setRef] = useState('');
  const [tick, setTick] = useState<string[]>([]);
  useEffect(() => {
    void api<{ branches: { id: string; curriculumId: string; name: string }[] }>(
      'GET',
      `/schools/${sid}/classes/${cid}/schedules`,
    ).then((r) => {
      if (!r.ok) return;
      setBranches(r.data.branches);
      setBid(r.data.branches[0]?.id ?? '');
    });
  }, [sid, cid]);
  const c = cur.find((x) => x.id === branches.find((b) => b.id === bid)?.curriculumId);
  const lessons = (c?.units ?? []).flatMap((u) =>
    u.lessons.map((l, i) => ({
      ref: l,
      code: u.codes?.[i] ?? '',
      set: u.sets?.[i] ?? [],
      unit: u.name,
    })),
  );
  const cur1 = lessons.find((l) => l.ref === ref);
  return (
    <div
      className="ops-drawer"
      role="presentation"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <aside
        className="ops-drawer__panel"
        role="dialog"
        aria-modal="true"
        aria-label="Chọn từ giáo trình"
        data-testid="curriculum-box"
      >
        <header className="ops-drawer__head">
          <h2 className="acc-h2">Chọn từ giáo trình</h2>
          <button type="button" className="ui-btn ui-btn--line" onClick={onClose}>
            Đóng
          </button>
        </header>
        <div className="ops-drawer__body">
          <label className="ops-field">
            <span className="ops-field__label">Giáo trình đã gán cho lớp</span>
            <select className="ui-input" value={bid} onChange={(e) => setBid(e.target.value)}>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label className="ops-field">
            <span className="ops-field__label">Lesson</span>
            <select
              className="ui-input"
              data-testid="curriculum-box-lesson"
              value={ref}
              onChange={(e) => {
                setRef(e.target.value);
                setTick([]);
              }}
            >
              <option value="">Chọn lesson…</option>
              {lessons.map((l) => (
                <option key={l.ref} value={l.ref}>
                  {l.code} · {c?.items[l.ref]?.title ?? 'Thiếu bài'} ({l.unit})
                </option>
              ))}
            </select>
          </label>
          {cur1 && (
            <ul className="acc-list">
              {cur1.set.map((x) => (
                <li key={x.ref}>
                  <label className="acc-inline">
                    <input
                      type="checkbox"
                      checked={tick.includes(x.ref)}
                      onChange={(e) =>
                        setTick((t) =>
                          e.target.checked ? [...t, x.ref] : t.filter((y) => y !== x.ref),
                        )
                      }
                    />
                    {c?.items[x.ref]?.title ?? 'Thiếu bài'}
                  </label>
                  {!tick.includes(x.ref) && <span className="acc-muted"> · để buổi sau</span>}
                </li>
              ))}
              {!cur1.set.length && (
                <li className="acc-muted">Lesson đứng một mình (không có set).</li>
              )}
            </ul>
          )}
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!ref}
            data-testid="curriculum-box-add"
            onClick={() =>
              void onAdd(
                ref,
                bid,
                tick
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
                  ),
              ).then(onClose)
            }
          >
            Thêm vào buổi
          </button>
        </div>
      </aside>
    </div>
  );
}
