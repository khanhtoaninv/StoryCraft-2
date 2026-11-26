// Trang buổi, tab Bài giảng: ba mục ngang cấp Giáo trình · Thư viện · Học sinh, mỗi mục thu / thả được. Mặc
// định trống: chỉ hiện nội dung đã thêm. Thêm lesson từ giáo trình thì thêm đủ set. Kéo tay 6 chấm (hoặc phím
// ↑ ↓ khi đang ở tay kéo) đổi thứ tự = thứ tự chiếu. Chỉ lưu con trỏ.
import { useCallback, useEffect, useState, type DragEvent, type ReactNode } from 'react';
import { api } from '../core/apiClient';
import type { Curriculum, ItemKind } from '../core/serverLib';
import { Icon, type IconName } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import { confirmDialog, toast } from '../ui/overlay';
import type { SessionView } from './ClassSchedule';
import { libApi } from './ctx';
import { CurriculumPickBox, type LessonHistory } from './CurriculumPickBox';
import type { SessionItem } from './journeyTypes';
import { ITEM_KIND_NAME } from './journeyTypes';
import { teach, viewItem } from './KhoBai';
import type { Person } from './MentionArea';
import { Avatar, Badge } from './OpsKit';
import { sessionLabel, type PickGroup } from './PickFrame';
import { ResourcePicker, type Picked } from './ResourcePicker';
import { removeWork, StudentWorkBox, type PrepWork } from './StudentWorkBox';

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

/** Biểu tượng theo loại tài nguyên. */
const KIND_ICONS: Record<string, IconName> = {
  link: 'link',
  video: 'video',
  audio: 'audio',
  image: 'image',
  pdf: 'text',
  course: 'layers',
  lesson: 'layers',
  storyline: 'play',
  html: 'block',
};
const iconOf = (it: SessionItem): IconName =>
  KIND_ICONS[it.itemKind ?? it.kind] ?? (it.kind === 'file' ? 'text' : 'tag');

const Grip = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    {[3, 8, 13].flatMap((y) =>
      [5, 11].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />),
    )}
  </svg>
);

interface Mark {
  branch: string;
  ref: string;
  role: string;
  done: boolean;
  shown: string[];
}

export function SessionContent({
  sid,
  cid,
  base,
  s,
  items,
  roster,
  editable,
  onChange,
}: {
  sid: string;
  cid: string;
  /** Đường API của buổi. */
  base: string;
  s: SessionView;
  items: SessionItem[];
  roster: Person[];
  editable: boolean;
  onChange: () => void;
}) {
  const [picking, setPicking] = useState(false);
  const [box, setBox] = useState(false);
  const [workFor, setWorkFor] = useState<string | null>(null);
  const [cur, setCur] = useState<Curriculum[]>([]);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [works, setWorks] = useState<PrepWork[]>([]);
  const [history, setHistory] = useState<LessonHistory | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const [closed, setClosed] = useState<PickGroup[]>([]);
  const load = useCallback(() => {
    void api<Mark[]>('GET', `${base}/lessons`).then((r) => r.ok && setMarks(r.data));
    void api<PrepWork[]>('GET', `${base}/works`).then((r) => r.ok && setWorks(r.data));
  }, [base]);
  useEffect(() => {
    load();
    void libApi()
      ?.curricula()
      .then(setCur, () => setCur([]));
    void api<LessonHistory>('GET', `/schools/${sid}/classes/${cid}/brief`).then(
      (r) =>
        r.ok &&
        setHistory({
          doneRefs: r.data.doneRefs ?? [],
          taughtRefs: r.data.taughtRefs ?? [],
          shownAt: r.data.shownAt ?? {},
        }),
    );
  }, [load, sid, cid]);

  const group = (g: string) =>
    items.filter((x) => (x.group ?? 'library') === g).sort((a, b) => a.pos - b.pos);
  const lib = group('library');
  const curItems = group('curriculum');
  const lessonName = (ref: string) => {
    for (const c of cur)
      for (const u of c.units) {
        const i = u.lessons.indexOf(ref);
        if (i >= 0)
          return [u.codes?.[i], c.items[ref]?.title ?? 'Thiếu bài'].filter(Boolean).join(' · ');
      }
    return 'Lesson';
  };
  const shown = new Set(marks.flatMap((m) => m.shown));
  /** Mục đã chiếu: set ghi theo mã dòng bài, mục của buổi trỏ tới bản đang dùng. */
  const wasShown = (it: SessionItem) =>
    cur.some((c) => Object.entries(c.items).some(([ref, x]) => x?.id === it.ref && shown.has(ref)));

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
  const move = (g: string, list: SessionItem[], id: string, d: -1 | 1) => {
    const ids = list.map((x) => x.id);
    const i = ids.indexOf(id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    void reorder(g, ids);
  };
  const dropOn = (g: string, list: SessionItem[], target: string) => {
    if (!drag || drag === target) return;
    const from = list.findIndex((x) => x.id === drag);
    const to = list.findIndex((x) => x.id === target);
    setDrag(null);
    if (from < 0 || to < 0) return;
    const ids = list.map((x) => x.id);
    ids.splice(to, 0, ...ids.splice(from, 1));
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
  const row = (g: string, list: SessionItem[], it: SessionItem) => (
    <li
      key={it.id}
      className="sb-item"
      data-testid="item-row"
      data-group={g}
      onDragOver={(e: DragEvent) => drag && e.preventDefault()}
      onDrop={(e: DragEvent) => {
        e.preventDefault();
        dropOn(g, list, it.id);
      }}
    >
      {editable && (
        <button
          type="button"
          className="sb-grip"
          draggable
          aria-label={`Kéo để đổi thứ tự ${it.title} (hoặc phím lên, xuống)`}
          title="Kéo để đổi thứ tự"
          onDragStart={(e) => {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', it.id);
            setDrag(it.id);
          }}
          onDragEnd={() => setDrag(null)}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
            e.preventDefault();
            move(g, list, it.id, e.key === 'ArrowUp' ? -1 : 1);
          }}
        >
          <Grip />
        </button>
      )}
      <span
        className="sb-kind"
        title={ITEM_KIND_NAME[it.kind]}
        data-testid="item-kind"
        data-kind={it.itemKind ?? it.kind}
      >
        <Icon name={iconOf(it)} />
      </span>
      <span className="sb-item__name">{it.title}</span>
      {g === 'curriculum' && wasShown(it) && <Badge tone="ok">Đã chiếu</Badge>}
      <span className="acc-actions">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          onClick={() => openItem(sid, cid, it)}
        >
          Mở
        </button>
        {editable && (
          <button type="button" className="ui-btn ui-btn--line" onClick={() => void remove(it)}>
            Bỏ
          </button>
        )}
      </span>
    </li>
  );
  const section = (
    g: PickGroup,
    title: string,
    count: number,
    testId: string,
    add: { id: string; run: () => void },
    children: ReactNode,
  ) => {
    const open = !closed.includes(g);
    return (
      <section className="acc-card" data-testid={testId}>
        <div className="acc-row acc-row--between">
          <h3 className="acc-h3">
            <button
              type="button"
              className="sb-fold"
              aria-expanded={open}
              data-testid="sb-fold"
              onClick={() => setClosed((l) => (open ? [...l, g] : l.filter((x) => x !== g)))}
            >
              <Icon name={open ? 'chevronDown' : 'chevronRight'} />
              {title} ({count})
            </button>
          </h3>
          {editable && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid={add.id}
              onClick={add.run}
            >
              + Nội dung
            </button>
          )}
        </div>
        {open && (count ? children : <p className="acc-muted">Chưa thêm nội dung.</p>)}
      </section>
    );
  };
  // Lesson của các mục đã thêm, theo thứ tự xuất hiện.
  const refs = [...new Set(curItems.map((x) => x.lessonRef ?? ''))];
  const withWork = roster.filter((p) => works.some((w) => w.studentId === p.id));
  const boxLabel = sessionLabel(s.scheduledAt, s.lesson.items.find((i) => i.unit)?.unit?.unitName);
  const toGroup = (g: PickGroup) => {
    setPicking(g === 'library');
    setBox(g === 'curriculum');
    setWorkFor(g === 'student' ? '' : null);
  };
  return (
    <div className="sb-tab" data-testid="panel-items">
      {section(
        'curriculum',
        'Giáo trình',
        curItems.length,
        'prep-group-curriculum',
        { id: 'prep-add-curriculum', run: () => setBox(true) },
        refs.map((ref) => {
          const list = curItems.filter((x) => (x.lessonRef ?? '') === ref);
          return (
            <div key={ref} data-testid="prep-lesson">
              <b>{lessonName(ref)}</b>
              <ul className="ops-list">{list.map((it) => row('curriculum', curItems, it))}</ul>
            </div>
          );
        }),
      )}
      {section(
        'library',
        'Thư viện',
        lib.length,
        'prep-group-library',
        { id: 'items-add', run: () => setPicking(true) },
        <ul className="ops-list">{lib.map((it) => row('library', lib, it))}</ul>,
      )}
      {section(
        'student',
        'Học sinh',
        works.length,
        'prep-group-student',
        { id: 'prep-work-add', run: () => setWorkFor('') },
        <ul className="ops-list">
          {withWork.map((st) => (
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
                  onClick={() => setWorkFor(st.id)}
                >
                  + Thêm
                </button>
              )}
            </li>
          ))}
        </ul>,
      )}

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
          have={curItems}
          onClose={() => setBox(false)}
          onGroup={toGroup}
          onAdd={async (lessonRef, branch, picked) => {
            // Lesson không phải lesson chính của buổi (lớp nhanh, mở lại lesson cũ): ghi vào tiến độ.
            const main = s.lesson.items.some((m) => m.ref === lessonRef);
            if (!main && !marks.some((m) => m.ref === lessonRef))
              await api('PUT', `${base}/lessons`, {
                items: [...marks, { branch, ref: lessonRef, role: 'extra', done: false }],
              });
            await addItems(base, picked, 'curriculum', lessonRef);
            load();
            onChange();
          }}
        />
      )}
    </div>
  );
}
