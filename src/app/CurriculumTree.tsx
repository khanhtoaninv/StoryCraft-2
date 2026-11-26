// Cột trái của Kho giáo trình (màn 3 bản phác): cây Level › Unit › Lesson của giáo trình đang mở, ô tìm không
// dấu theo mã và tên, nhãn định mức của Unit (số lesson vượt định mức thì cảnh báo kèm chữ). Chọn một mục thì
// cột phải hiện chi tiết; mục đang chọn nằm trên địa chỉ để quay lại đúng chỗ.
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
  const levels = cur.levels ?? [];
  const toggle = (id: string) => {
    const n = new Set(closed);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    setClosed(n);
  };
  const rows = cur.units.map((u, ui) => {
    const lessons = u.lessons.map((ref, li) => ({
      li,
      code: u.codes?.[li] || `Lesson ${li + 1}`,
      title: cur.items[ref]?.title ?? 'Thiếu bài',
      // 0.12.45: số mục của lesson (bài chính + set) ghi ở cuối hàng.
      count: 1 + (u.sets?.[li]?.length ?? 0),
    }));
    const unitHit = !needle || norm(u.name).includes(needle);
    const shown = unitHit
      ? lessons
      : lessons.filter((l) => norm(`${l.code} ${l.title}`).includes(needle));
    return { u, ui, lessons: shown, hit: unitHit || shown.length > 0 };
  });
  return (
    <nav className="gt-tree" aria-label="Cây giáo trình" data-testid="gt-tree">
      <input
        className="ui-input"
        type="search"
        placeholder="Tìm mã hoặc tên lesson…"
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
        .map((r, i, all) => {
          const open = !!needle || !closed.has(r.u.id);
          const over = !!r.u.quota && r.u.lessons.length > r.u.quota;
          return (
            <div key={r.u.id} className="gt-branch">
              {levels.length > 0 && (i === 0 || all[i - 1].u.levelId !== r.u.levelId) && (
                <span className="gt-node-level">
                  {levels.find((l) => l.id === r.u.levelId)?.name ?? 'Level'}
                </span>
              )}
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
                  onClick={() => onSelect({ k: 'unit', uid: r.u.id })}
                >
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
                    key={l.li}
                    type="button"
                    className="gt-node gt-node--lesson"
                    aria-current={
                      sel.k === 'lesson' && sel.uid === r.u.id && sel.li === l.li
                        ? 'true'
                        : undefined
                    }
                    data-testid="gt-node-lesson"
                    title={`${l.code} · ${l.title}`}
                    onClick={() => onSelect({ k: 'lesson', uid: r.u.id, li: l.li })}
                  >
                    <span className="gt-node__code">{l.code}</span>
                    <span className="gt-node__name">{l.title}</span>
                    <span className="gt-node__count" data-testid="gt-node-count">
                      {l.count}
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
