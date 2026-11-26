// Cột trái của trang Giáo trình: cây Unit › Lesson theo mã kèm tên, ô tìm không dấu theo mã và tên, nhãn định mức
// của Unit (số lesson vượt định mức thì cảnh báo kèm chữ). Chọn một mục thì cột phải hiện chi tiết; mục đang chọn
// nằm trên địa chỉ để quay lại đúng chỗ.
import { useState } from 'react';
import type { Curriculum } from '../core/serverLib';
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

const norm = (t: string) =>
  t.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

export function CurriculumTree({
  cur,
  sel,
  onSelect,
}: {
  cur: Curriculum;
  sel: GtSel;
  onSelect: (s: GtSel) => void;
}) {
  const [q, setQ] = useState('');
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const needle = norm(q.trim());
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
      <button
        type="button"
        className="gt-node gt-node--root"
        aria-current={sel.k === 'gt' ? 'true' : undefined}
        data-testid="gt-node-root"
        onClick={() => onSelect({ k: 'gt' })}
      >
        {cur.name}
      </button>
      {rows
        .filter((r) => r.hit)
        .map((r) => {
          const open = !!needle || !closed.has(r.u.id);
          const over = !!r.u.quota && r.u.lessons.length > r.u.quota;
          return (
            <div key={r.u.id} className="gt-branch">
              <span className="gt-node-row">
                <button
                  type="button"
                  className="gt-toggle"
                  aria-expanded={open}
                  aria-label={`${open ? 'Gập' : 'Mở'} ${r.u.name}`}
                  onClick={() => toggle(r.u.id)}
                >
                  {open ? '▾' : '▸'}
                </button>
                <button
                  type="button"
                  className="gt-node"
                  aria-current={sel.k === 'unit' && sel.uid === r.u.id ? 'true' : undefined}
                  data-testid="gt-node-unit"
                  title={`${r.u.code} · ${r.u.name}`}
                  onClick={() => onSelect({ k: 'unit', uid: r.u.id })}
                >
                  <span className="gt-node__code">{r.u.code}</span>
                  <span className="gt-node__name">{r.u.name}</span>
                  {over ? (
                    <Badge tone="warn">vượt định mức {r.u.quota}</Badge>
                  ) : (
                    <span className="acc-muted">{r.u.quota ? `${r.u.quota} buổi` : '—'}</span>
                  )}
                </button>
              </span>
              {open &&
                r.lessons.map((l) => (
                  <button
                    key={l.k.id}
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
                    <span className="gt-node__code">{l.k.code}</span>
                    <span className="gt-node__name">{l.k.name}</span>
                    <span className="gt-node__count" data-testid="gt-node-count">
                      {l.k.items.length}
                    </span>
                  </button>
                ))}
            </div>
          );
        })}
      {needle && !rows.some((r) => r.hit) && <p className="acc-muted">Không có mục khớp.</p>}
    </nav>
  );
}
