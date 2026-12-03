// Cột trái của trang Giáo trình: cây Unit › Lesson theo mã kèm tên, ô tìm không dấu theo mã và tên, nhãn định mức
// của Unit (số lesson vượt định mức thì cảnh báo kèm chữ). Unit không có lesson là lá (không có nút gập); số mục
// riêng của Unit nằm ở huy hiệu cạnh định mức. Dấu + ở hàng Giáo trình thêm Unit, ở hàng Unit thêm lesson (chỉ khi
// Unit chưa khởi tạo Bài giảng). Chấm trước mã: đặc là đơn vị giảng dạy đã khởi tạo, rỗng là chưa. Chọn một mục thì
// cột phải hiện chi tiết; mục đang chọn nằm trên địa chỉ để quay lại đúng chỗ.
import { useState, type DragEvent } from 'react';
import type { Curriculum } from '../core/serverLib';
import { Icon } from '../ui/Icon';
import { Badge } from './OpsKit';

export type GtSel =
  { k: 'gt' } | { k: 'unit'; uid: string } | { k: 'lesson'; uid: string; li: number };

export const selText = (s: GtSel) =>
  s.k === 'gt' ? 'g' : s.k === 'unit' ? `u.${s.uid}` : `l.${s.uid}.${s.li}`;
export function parseSel(t: string | null): GtSel | null {
  const [k, uid, li] = (t ?? '').split('.');
  if (k === 'g') return { k: 'gt' };
  if (k === 'u' && uid) return { k: 'unit', uid };
  if (k === 'l' && uid && /^\d+$/.test(li ?? '')) return { k: 'lesson', uid, li: Number(li) };
  return null;
}

/** Chấm trạng thái: đặc đã khởi tạo, rỗng chưa; `null` (Unit có lesson) thì chừa chỗ trống. */
const dot = (ready: boolean | null) => (
  <span
    className={
      ready === null ? 'gt-dot gt-dot--none' : ready ? 'gt-dot gt-dot--on' : 'gt-dot gt-dot--off'
    }
    data-testid={ready === null ? undefined : ready ? 'gt-dot-on' : 'gt-dot-off'}
    role="img"
    aria-label={
      ready === null ? 'Nhóm lesson' : ready ? 'Đã khởi tạo Bài giảng' : 'Chưa khởi tạo Bài giảng'
    }
  />
);

const norm = (t: string) =>
  t.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

export function CurriculumTree({
  cur,
  sel,
  onSelect,
  onAddUnit,
  onAddLesson,
  onMoveUnit,
  onMoveLesson,
}: {
  cur: Curriculum;
  sel: GtSel;
  onSelect: (s: GtSel) => void;
  /** Có thì hiện dấu + ở hàng Giáo trình: thêm Unit (người soạn giáo trình). */
  onAddUnit?: () => void;
  /** Có thì hiện dấu + ở hàng Unit chưa khởi tạo: thêm lesson. */
  onAddLesson?: (ui: number) => void;
  /** Có thì kéo Unit đổi chỗ (người soạn). */
  onMoveUnit?: (from: number, to: number) => void;
  /** Có thì kéo lesson đổi chỗ, kể cả sang Unit khác. */
  onMoveLesson?: (ui: number, from: number, toUi: number, to: number) => void;
}) {
  const [q, setQ] = useState('');
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [drag, setDrag] = useState<
    { k: 'unit'; ui: number } | { k: 'lesson'; ui: number; li: number } | null
  >(null);
  const [hot, setHot] = useState<string | null>(null);
  const needle = norm(q.trim());
  const canDrag = !!onMoveUnit && !!onMoveLesson && !needle;
  const toggle = (id: string) => {
    const n = new Set(closed);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    setClosed(n);
  };
  const rows = cur.units.map((u) => {
    const lessons = u.lessons.map((k, li) => ({ li, k }));
    const unitHit = !needle || norm(`${u.code} ${u.name}`).includes(needle);
    const shown = unitHit
      ? lessons
      : lessons.filter((l) => norm(`${l.k.code} ${l.k.name}`).includes(needle));
    return { u, lessons: shown, hit: unitHit || shown.length > 0 };
  });
  /** Thuộc tính kéo của một dòng (Unit hoặc lesson). */
  const grab = (d: NonNullable<typeof drag>) =>
    canDrag
      ? {
          draggable: true,
          onDragStart: (e: DragEvent) => {
            e.stopPropagation();
            e.dataTransfer.setData('text/plain', 'gt');
            e.dataTransfer.effectAllowed = 'move';
            setDrag(d);
          },
          onDragEnd: () => {
            setDrag(null);
            setHot(null);
          },
        }
      : {};
  /** Thả lên Unit `ui` (`li` null) hoặc lên lesson `li` của nó. */
  const land = (key: string, ui: number, li: number | null) =>
    canDrag
      ? {
          onDragOver: (e: DragEvent) => {
            if (!drag || (li !== null && drag.k !== 'lesson')) return;
            e.preventDefault();
            if (hot !== key) setHot(key);
          },
          onDragLeave: () => setHot((h) => (h === key ? null : h)),
          onDrop: (e: DragEvent) => {
            if (!drag || (li !== null && drag.k !== 'lesson')) return;
            e.preventDefault();
            e.stopPropagation();
            const d = drag;
            setDrag(null);
            setHot(null);
            if (d.k === 'unit') onMoveUnit?.(d.ui, ui);
            else onMoveLesson?.(d.ui, d.li, ui, li ?? cur.units[ui].lessons.length);
          },
        }
      : {};
  const grip = canDrag && (
    <span className="gt-grip" data-testid="gt-grip" aria-hidden="true" title="Kéo để đổi chỗ">
      <Icon name="grip" />
    </span>
  );
  const lessonCount = cur.units.reduce((n, u) => n + u.lessons.length, 0);
  return (
    <nav className="gt-tree" aria-label="Cây giáo trình" data-testid="gt-tree">
      <input
        className="ui-input"
        type="search"
        placeholder="Tìm mã hoặc tên…"
        aria-label="Tìm trong cây giáo trình"
        data-testid="gt-search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <span className="gt-node-row gt-node-row--root">
        <button
          type="button"
          className="gt-node gt-node--root"
          aria-current={sel.k === 'gt' ? 'true' : undefined}
          title={cur.name}
          data-testid="gt-node-root"
          onClick={() => onSelect({ k: 'gt' })}
        >
          {cur.code || 'Giáo trình'} · {cur.units.length} Unit · {lessonCount} lesson
        </button>
        {onAddUnit && (
          <button
            type="button"
            className="gt-plus"
            aria-label="Thêm Unit"
            title="Thêm Unit"
            data-testid="gt-add-unit"
            onClick={onAddUnit}
          >
            <Icon name="plus" />
          </button>
        )}
      </span>
      {rows
        .filter((r) => r.hit)
        .map((r) => {
          const hasLessons = r.u.lessons.length > 0;
          const open = !!needle || !closed.has(r.u.id);
          const over = !!r.u.quota && r.u.lessons.length > r.u.quota;
          return (
            <div key={r.u.id} className="gt-branch">
              <span
                className={hot === `u${r.u.id}` ? 'gt-node-row gt-node-row--hot' : 'gt-node-row'}
                data-testid="gt-unit-row"
                {...grab({ k: 'unit', ui: cur.units.indexOf(r.u) })}
                {...land(`u${r.u.id}`, cur.units.indexOf(r.u), null)}
              >
                {grip}
                {hasLessons ? (
                  <button
                    type="button"
                    className="gt-toggle"
                    aria-expanded={open}
                    aria-label={`${open ? 'Gập' : 'Mở'} ${r.u.name}`}
                    onClick={() => toggle(r.u.id)}
                  >
                    <Icon name={open ? 'chevronDown' : 'chevronRight'} />
                  </button>
                ) : (
                  <span className="gt-toggle gt-toggle--none" aria-hidden="true" />
                )}
                <button
                  type="button"
                  className="gt-node gt-node--unit"
                  aria-current={sel.k === 'unit' && sel.uid === r.u.id ? 'true' : undefined}
                  data-testid="gt-node-unit"
                  title={`${r.u.code} · ${r.u.name}`}
                  onClick={() => onSelect({ k: 'unit', uid: r.u.id })}
                >
                  {dot(hasLessons ? null : !!r.u.ready)}
                  <span className="gt-node__code">{r.u.code}</span>
                  <span className="gt-node__name">{r.u.name}</span>
                  {(r.u.items.length > 0 || !hasLessons) && (
                    <span
                      className="gt-node__count"
                      title="Số mục riêng của Unit"
                      data-testid="gt-node-own"
                    >
                      {r.u.items.length}
                    </span>
                  )}
                  {over ? (
                    <Badge tone="warn">vượt định mức {r.u.quota}</Badge>
                  ) : (
                    <span className="acc-muted gt-node__quota">
                      {r.u.quota ? `${r.u.quota} buổi` : '—'}
                    </span>
                  )}
                </button>
                {onAddLesson && !r.u.ready && (
                  <button
                    type="button"
                    className="gt-plus"
                    aria-label={`Thêm lesson vào ${r.u.name}`}
                    title="Thêm lesson"
                    data-testid="gt-add-lesson-tree"
                    onClick={() => onAddLesson(cur.units.indexOf(r.u))}
                  >
                    <Icon name="plus" />
                  </button>
                )}
              </span>
              {hasLessons &&
                open &&
                r.lessons.map((l) => (
                  <span
                    key={l.k.id}
                    className={
                      hot === `l${l.k.id}` ? 'gt-node-row gt-node-row--hot' : 'gt-node-row'
                    }
                    data-testid="gt-lesson-row"
                    {...grab({ k: 'lesson', ui: cur.units.indexOf(r.u), li: l.li })}
                    {...land(`l${l.k.id}`, cur.units.indexOf(r.u), l.li)}
                  >
                    {grip}
                    <button
                      type="button"
                      className="gt-node gt-node--lesson"
                      aria-current={
                        sel.k === 'lesson' && sel.uid === r.u.id && sel.li === l.li
                          ? 'true'
                          : undefined
                      }
                      data-testid="gt-node-lesson"
                      title={`${l.k.code} · ${l.k.name}`}
                      onClick={() => onSelect({ k: 'lesson', uid: r.u.id, li: l.li })}
                    >
                      {dot(!!l.k.ready)}
                      <span className="gt-node__code">{l.k.code}</span>
                      <span className="gt-node__name">{l.k.name}</span>
                      <span className="gt-node__count" data-testid="gt-node-count">
                        {l.k.items.length}
                      </span>
                    </button>
                  </span>
                ))}
            </div>
          );
        })}
      {needle && !rows.some((r) => r.hit) && <p className="acc-muted">Không có mục khớp.</p>}
      {cur.units.length > 0 && (
        <p className="gt-legend acc-muted">
          <span className="gt-dot gt-dot--on" aria-hidden="true" /> đã khởi tạo Bài giảng ·{' '}
          <span className="gt-dot gt-dot--off" aria-hidden="true" /> chưa khởi tạo (chưa dạy được)
        </p>
      )}
    </nav>
  );
}
