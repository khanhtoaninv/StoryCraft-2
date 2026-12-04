// Trang buổi, tab Bài giảng: ba mục ngang cấp Giáo trình · Thư viện · Học sinh, mỗi mục thu / thả được. Mặc
// định trống: chỉ hiện nội dung đã thêm. Thêm lesson từ giáo trình thì thêm đủ tài nguyên (đổi theo giáo trình);
// bỏ được từng mục, không đổi thứ tự trong lesson. Nhóm Thư viện kéo tay 6 chấm (hoặc phím ↑ ↓) đổi thứ tự. Mục
// bị vô hiệu hiện mờ, không mở được, chỉ còn nút "Bỏ". Chỉ lưu con trỏ.
import { useCallback, useEffect, useState, type DragEvent, type ReactNode } from 'react';
import { api } from '../core/apiClient';
import { KIND_NAME, type Curriculum, type ItemKind } from '../core/serverLib';
import { Icon } from '../ui/Icon';
import { useAccount } from './accountState';
import { isManagerMe } from './libActions';
import { IconButton } from '../ui/IconButton';
import { confirmDialog, toast } from '../ui/overlay';
import type { SessionView } from './ClassSchedule';
import { libApi } from './ctx';
import { CurriculumPickBox, type LessonHistory } from './CurriculumPickBox';
import { DISABLED_NAME, ITEM_KIND_NAME, type LessonHead, type SessionItem } from './journeyTypes';
import { teach, viewItem } from './KhoBai';
import type { Person } from './MentionArea';
import { Avatar, Badge } from './OpsKit';
import { sessionLabel, type PickGroup } from './PickFrame';
import { ResourceLine } from './ResourceLine';
import { ResourcePicker, type Picked } from './ResourcePicker';
import { SessionCreate } from './SessionCreate';
import type { SessionLink } from './newItem';
import { removeWork, StudentWorkBox, type PrepWork } from './StudentWorkBox';

/** Mở một mục của buổi: bài app → chạy bài; tài nguyên → xem; tệp của lớp, link → thẻ mới. */
export function openItem(sid: string, cid: string, it: Pick<SessionItem, 'kind' | 'ref'>) {
  if (it.kind === 'lesson') return teach({ kind: 'course' as ItemKind, id: it.ref });
  if (it.kind === 'item') return void viewItem(it.ref);
  if (it.kind === 'link') return void window.open(it.ref, '_blank', 'noopener');
  window.open(`/api/v1/schools/${sid}/classes/${cid}/files/${it.ref}/raw`, '_blank', 'noopener');
}

/**
 * Thêm đúng các mục đã tick ở hộp chọn vào buổi (nhóm Thư viện; không kéo theo set). Trả mã các mục chưa thêm
 * được.
 */
export async function addItems(base: string, list: Picked[]) {
  let n = 0;
  const left: string[] = [];
  for (const p of list) {
    const r = await api('POST', `${base}/items`, {
      kind: p.kind,
      ref: p.ref,
      title: p.title,
      group: 'library',
      only: true,
    });
    if (!r.ok) {
      toast(`${p.title}: ${r.message}`, 'error');
      left.push(p.ref);
    } else n++;
  }
  if (n) toast(`Đã thêm ${n} mục vào buổi.`);
  return left;
}

/** Loại để vẽ biểu tượng; tệp của lớp chưa rõ loại thì vẽ như tài liệu. */
const kindOf = (it: SessionItem): ItemKind => {
  const k = it.itemKind ?? '';
  if (Object.hasOwn(KIND_NAME, k)) return k as ItemKind;
  return it.kind === 'lesson' ? 'course' : it.kind === 'link' ? 'link' : 'pdf';
};

const Grip = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    {[3, 8, 13].flatMap((y) =>
      [5, 11].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />),
    )}
  </svg>
);

export function SessionContent({
  sid,
  cid,
  base,
  s,
  items,
  lessons,
  roster,
  editable,
  onChange,
  picking,
  onPicking: setPicking,
  link,
}: {
  sid: string;
  cid: string;
  /** Đường API của buổi. */
  base: string;
  s: SessionView;
  items: SessionItem[];
  /** Lesson đã thêm vào buổi. */
  lessons: LessonHead[];
  roster: Person[];
  editable: boolean;
  onChange: () => void;
  /** Bộ chọn Thư viện đang mở (nút "+ Thêm tài nguyên" của thanh đầu cũng mở nó). */
  picking: boolean;
  onPicking: (open: boolean) => void;
  /** Để "+ Tạo mới" trong bộ chọn đưa bài về đúng buổi. */
  link: SessionLink;
}) {
  const account = useAccount();
  // Học vụ, Admin chọn được cả tài nguyên Hệ thống (TV-10).
  const manager = isManagerMe(account.status === 'in' ? account.me : null);
  const [box, setBox] = useState(false);
  const [creating, setCreating] = useState(false);
  const [workFor, setWorkFor] = useState<string | null>(null);
  const [cur, setCur] = useState<Curriculum[]>([]);
  const [works, setWorks] = useState<PrepWork[]>([]);
  const [history, setHistory] = useState<LessonHistory | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const [closed, setClosed] = useState<PickGroup[]>([]);
  const load = useCallback(() => {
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
        }),
    );
  }, [load, sid, cid]);

  const group = (g: string) =>
    items.filter((x) => (x.group ?? 'library') === g).sort((a, b) => a.pos - b.pos);
  const lib = group('library');
  const curItems = group('curriculum');
  /** Đổi thứ tự nhóm Thư viện (lesson giữ thứ tự của giáo trình). */
  const reorder = async (ids: string[]) => {
    const r = await api('PUT', `${base}/items`, { order: ids });
    if (!r.ok) return toast(r.message, 'error');
    onChange();
  };
  const move = (id: string, d: -1 | 1) => {
    const ids = lib.map((x) => x.id);
    const i = ids.indexOf(id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    void reorder(ids);
  };
  const dropOn = (target: string) => {
    if (!drag || drag === target) return;
    const from = lib.findIndex((x) => x.id === drag);
    const to = lib.findIndex((x) => x.id === target);
    setDrag(null);
    if (from < 0 || to < 0) return;
    const ids = lib.map((x) => x.id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    void reorder(ids);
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
  const removeLesson = async (h: LessonHead) => {
    const ok = await confirmDialog({
      title: `Bỏ lesson "${h.name}" khỏi buổi?`,
      body: 'Mọi tài nguyên của lesson rời buổi này; giáo trình không đổi.',
      confirmLabel: 'Bỏ khỏi buổi',
      danger: true,
    });
    if (!ok.ok) return;
    const r = await api('DELETE', `${base}/lesson-links/${h.curriculumId}/${h.lessonId}`);
    if (!r.ok) return toast(r.message, 'error');
    onChange();
  };
  const row = (g: string, it: SessionItem) => {
    const movable = editable && g === 'library';
    return (
      <li
        key={it.id}
        className={['sb-item', it.disabled ? 'sb-item--off' : '', it.sub ? 'sb-item--sub' : '']
          .filter(Boolean)
          .join(' ')}
        data-testid="item-row"
        data-group={g}
        onDragOver={(e: DragEvent) => movable && drag && e.preventDefault()}
        onDrop={(e: DragEvent) => {
          e.preventDefault();
          if (movable) dropOn(it.id);
        }}
      >
        {movable && (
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
              move(it.id, e.key === 'ArrowUp' ? -1 : 1);
            }}
          >
            <Grip />
          </button>
        )}
        <span
          className="sb-item__name"
          title={ITEM_KIND_NAME[it.kind]}
          data-testid="item-kind"
          data-kind={it.itemKind ?? it.kind}
        >
          <ResourceLine kind={kindOf(it)} title={it.title} by={it.by} />
        </span>
        {it.disabled && (
          <span data-testid="item-disabled">
            <Badge tone={it.disabled === 'rejected' ? 'bad' : 'warn'}>
              {DISABLED_NAME[it.disabled]}
            </Badge>
          </span>
        )}
        <span className="acc-actions">
          {!it.disabled && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() => openItem(sid, cid, it)}
            >
              Xem
            </button>
          )}
          {editable && (
            <button type="button" className="ui-btn ui-btn--line" onClick={() => void remove(it)}>
              Bỏ
            </button>
          )}
        </span>
      </li>
    );
  };
  const section = (
    g: PickGroup,
    title: string,
    count: number,
    testId: string,
    add: { id: string; run: () => void; lead?: { id: string; label: string; run: () => void } },
    children: ReactNode,
    /** Hiện thay dòng "Chưa thêm nội dung" khi mục trống. */
    empty?: ReactNode,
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
            <span className="acc-row">
              {add.lead && (
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  data-testid={add.lead.id}
                  onClick={add.lead.run}
                >
                  {add.lead.label}
                </button>
              )}
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid={add.id}
                onClick={add.run}
              >
                + Nội dung
              </button>
            </span>
          )}
        </div>
        {open && (count ? children : (empty ?? <p className="acc-muted">Chưa thêm nội dung.</p>))}
      </section>
    );
  };
  /** Mục của một lesson đã thêm; lesson không còn thì là các mục cố định đã chép. */
  const ofLesson = (h: LessonHead) =>
    curItems.filter(
      (x) => x.lessonRef === h.lessonId && (h.gone || x.curriculumId === h.curriculumId),
    );
  // Mục cố định của dữ liệu cũ (không thuộc lesson nào đang theo).
  const loose = curItems.filter((x) => !lessons.some((h) => ofLesson(h).includes(x)));
  /** Bài tính theo giáo trình cho buổi này (chưa ai thêm gì): hiện mờ để biết "Xem bài" mở bài nào. */
  const ghosts = s.lesson.items.filter((i) => i.ref && i.title);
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
        curItems.length || lessons.length,
        'prep-group-curriculum',
        { id: 'prep-add-curriculum', run: () => setBox(true) },
        <>
          {lessons.map((h) => (
            <div key={`${h.curriculumId}~${h.lessonId}`} data-testid="prep-lesson">
              <div className="acc-row acc-row--between">
                <span>
                  <b>
                    {h.code} · {h.name}
                  </b>{' '}
                  {h.gone && <Badge tone="warn">Lesson không còn</Badge>}
                </span>
                {editable && !h.gone && (
                  <button
                    type="button"
                    className="acc-link"
                    data-testid="prep-lesson-remove"
                    onClick={() => void removeLesson(h)}
                  >
                    Bỏ lesson
                  </button>
                )}
              </div>
              <ul className="ops-list">{ofLesson(h).map((it) => row('curriculum', it))}</ul>
            </div>
          ))}
          {loose.length > 0 && (
            <ul className="ops-list">{loose.map((it) => row('curriculum', it))}</ul>
          )}
        </>,
        ghosts.length ? (
          <div className="sb-ghost" data-testid="prep-ghost">
            {ghosts.map((i) => (
              <p key={`${i.branch}~${i.ref}`}>
                <Badge tone="muted">Theo giáo trình</Badge>{' '}
                <b>{i.code ? `${i.code} · ${i.title}` : i.title}</b>
              </p>
            ))}
            <span className="acc-muted">
              Chưa thêm nội dung riêng cho buổi; buổi dùng bài này theo giáo trình của lớp. Bấm "+
              Nội dung" để thêm.
            </span>
          </div>
        ) : undefined,
      )}
      {section(
        'library',
        'Thư viện',
        lib.length,
        'prep-group-library',
        {
          id: 'items-add',
          run: () => setPicking(true),
          lead: { id: 'items-create', label: '+ Tạo', run: () => setCreating(true) },
        },
        <ul className="ops-list">{lib.map((it) => row('library', it))}</ul>,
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

      {creating && (
        <SessionCreate link={link} onAdded={onChange} onClose={() => setCreating(false)} />
      )}
      {picking && (
        <ResourcePicker
          sources={[...(manager ? (['system'] as const) : []), 'library', 'mine', 'class']}
          sid={sid}
          cid={cid}
          title="Chọn từ Thư viện"
          session={boxLabel}
          onGroup={toGroup}
          onClose={() => setPicking(false)}
          have={items.map((x) => x.ref)}
          create={link}
          onPick={async (list) => {
            const left = await addItems(base, list);
            onChange();
            return left;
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
          have={lessons}
          onClose={() => setBox(false)}
          onGroup={toGroup}
          onAdd={async (curriculumId, lessonId) => {
            const r = await api('POST', `${base}/lesson-links`, { curriculumId, lessonId });
            if (!r.ok) return toast(r.message, 'error');
            toast('Đã thêm lesson vào buổi.');
            onChange();
          }}
        />
      )}
    </div>
  );
}
