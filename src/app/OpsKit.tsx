// Bộ thành phần dữ liệu dùng chung của các màn vận hành (phiên 47, đợt A; DE-XUAT-GIAO-DIEN-VAN-HANH §2):
// bảng có sắp xếp / tìm / lọc / chọn nhiều / phân trang, huy hiệu trạng thái (màu + chữ), ô số, thanh tiến độ,
// tab, ngăn chi tiết bên phải, trạng thái rỗng, trường nhập có nhãn. Chỉ dùng token UI (SPEC §9).
import { covered } from '../ui/covered';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api } from '../core/apiClient';
import { localDate, localTime } from '../core/schedule';
import { Icon } from '../ui/Icon';
import { useAvatarOf } from './avatarStore';
import './ops.css';

/** Lấy dữ liệu một đường GET, kèm hàm tải lại. `path` null: chưa gọi. */
export function useGet<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState<{ status: number; message: string } | null>(null);
  const load = useCallback(() => {
    if (!path) return;
    void api<T>('GET', path).then((r) => {
      if (r.ok) {
        setData(r.data);
        setErr(null);
      } else setErr({ status: r.status, message: r.message });
    });
  }, [path]);
  useEffect(load, [load]);
  return { data, err, load };
}

export type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'muted';

export function Badge({ tone = 'muted', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`ops-badge ops-badge--${tone}`}>{children}</span>;
}

/** Điểm danh (bản 3.2 D9: ba trạng thái, bỏ có phép), bài về nhà: tên và màu theo trạng thái. */
export const ATT_NAME = {
  present: 'Có mặt',
  late: 'Muộn',
  absent: 'Vắng',
} as const;
export const ATT_TONE: Record<keyof typeof ATT_NAME, Tone> = {
  present: 'ok',
  late: 'warn',
  absent: 'bad',
};
export const HW_NAME = { done: 'Đã làm', partial: 'Làm một phần', missing: 'Chưa làm' } as const;
export const HW_TONE: Record<keyof typeof HW_NAME, Tone> = {
  done: 'ok',
  partial: 'warn',
  missing: 'bad',
};
export type AttState = keyof typeof ATT_NAME;
export type HwState = keyof typeof HW_NAME;

/** Tỉ lệ % kèm màu: ≥ 90 tốt, ≥ 75 lưu ý, dưới là cần chú ý; null là chưa có số. */
export function RateBadge({
  value,
  good = 90,
  ok = 75,
}: {
  value: number | null;
  good?: number;
  ok?: number;
}) {
  if (value === null) return <span className="acc-muted">—</span>;
  return <Badge tone={value >= good ? 'ok' : value >= ok ? 'warn' : 'bad'}>{value}%</Badge>;
}
export function ScoreBadge({ value }: { value: number | null }) {
  if (value === null) return <span className="acc-muted">—</span>;
  return (
    <Badge tone={value >= 8 ? 'ok' : value >= 6.5 ? 'info' : value >= 5 ? 'warn' : 'bad'}>
      {value}
    </Badge>
  );
}

export function Stat({
  label,
  value,
  sub,
  tone,
  testId,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: Tone;
  testId?: string;
}) {
  return (
    <div className={`ops-stat${tone ? ` ops-stat--${tone}` : ''}`} data-testid={testId}>
      <span className="ops-stat__label">{label}</span>
      <b className="ops-stat__value">{value}</b>
      {sub !== undefined && <span className="ops-stat__sub">{sub}</span>}
    </div>
  );
}
export const Stats = ({ children }: { children: ReactNode }) => (
  <div className="ops-stats">{children}</div>
);

export function Progress({ value, max, label }: { value: number; max: number; label?: string }) {
  const p = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <span className="ops-progress" title={label ?? `${value}/${max}`}>
      <span
        className="ops-progress__bar"
        role="progressbar"
        aria-valuenow={p}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span style={{ width: `${p}%` }} />
      </span>
      <span className="ops-progress__text">{label ?? `${value}/${max}`}</span>
    </span>
  );
}

/** Ảnh chữ cái (chưa có ảnh học sinh): hai chữ đầu của tên gọi. */
export function Avatar({
  name,
  size = 32,
  src,
  userId,
}: {
  name: string;
  size?: number;
  /** Ảnh đại diện (data URL); không có thì hai chữ đầu của tên. */
  src?: string | null;
  /** Mã tài khoản người lớn: lấy ảnh đại diện thật (học sinh không có tài khoản nên không truyền). */
  userId?: string | null;
}) {
  const fetched = useAvatarOf(src ? null : userId);
  const shown = src || fetched;
  const parts = name.trim().split(/\s+/);
  const text = (
    parts.length > 1 ? parts.at(-2)![0] + parts.at(-1)![0] : (parts[0] ?? '?').slice(0, 2)
  ).toUpperCase();
  return (
    <span
      className="ops-avatar"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden
    >
      {shown ? <img className="ops-avatar__img" src={shown} alt="" /> : text}
    </span>
  );
}

export interface TabItem {
  id: string;
  label: string;
  count?: number;
  soon?: string;
  /** Tab mờ, không bấm được; `title` nói lý do. */
  disabled?: boolean;
  title?: string;
}
export function Tabs({
  items,
  value,
  onChange,
  label,
}: {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  label?: string;
}) {
  return (
    <div className="ops-tabs" role="tablist" aria-label={label}>
      {items.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          className="ops-tab"
          aria-selected={t.id === value}
          disabled={t.disabled}
          title={t.disabled ? t.title : undefined}
          onClick={() => onChange(t.id)}
        >
          {t.label}
          {t.count !== undefined && <span className="ops-tab__count">{t.count}</span>}
          {t.soon && <span className="ops-tab__soon">{t.soon}</span>}
        </button>
      ))}
    </div>
  );
}

export function Empty({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="ops-empty">
      <b>{title}</b>
      {hint && <span className="acc-muted">{hint}</span>}
      {action}
    </div>
  );
}

/** Ô chức năng thuộc mốc sau: hiện để biết sẽ có, chưa bấm được. */
export function Soon({
  title,
  milestone,
  children,
}: {
  title: string;
  milestone: string;
  children?: ReactNode;
}) {
  return (
    <section className="acc-card ops-soon" aria-disabled="true" data-testid="ops-soon">
      <div className="acc-row acc-row--between">
        <h2 className="acc-h2">{title}</h2>
        <Badge>{milestone}</Badge>
      </div>
      <p className="acc-muted">{children ?? 'Chức năng này làm ở mốc sau, hiện chưa dùng được.'}</p>
    </section>
  );
}

/**
 * S0: mọi việc thuộc mốc sau gom về một mục "Sắp có" ở cuối trang (đóng sẵn), không hiện giữa luồng.
 */
export function SoonList({ items }: { items: [title: string, milestone: string][] }) {
  return (
    <details className="ops-soonlist" data-testid="ops-soon">
      <summary>Sắp có ({items.length})</summary>
      <ul className="ops-list">
        {items.map(([t, m]) => (
          <li key={t}>
            <span>{t}</span>
            <Badge>{m}</Badge>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function Card({
  title,
  actions,
  children,
  testId,
  className,
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  testId?: string;
  className?: string;
}) {
  return (
    <section className={`acc-card${className ? ` ${className}` : ''}`} data-testid={testId}>
      {(title || actions) && (
        <div className="acc-row acc-row--between">
          {title && <h2 className="acc-h2">{title}</h2>}
          {actions && <span className="acc-row">{actions}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

/** Trường nhập có nhãn ở trên, gợi ý và lỗi ngay dưới ô. */
export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <label className="ops-field">
      <span className="ops-field__label">{label}</span>
      {children}
      {error ? (
        <span className="ops-field__err" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span className="ops-field__hint">{hint}</span>
      ) : null}
    </label>
  );
}

/**
 * Thẻ chọn có mô tả (0.12.44; màn 2 chế độ hiển thị, màn 9 quyết định duyệt): mỗi lựa chọn là một thẻ có tên
 * và một dòng mô tả; chọn xong bấm nút xác nhận riêng. Bên trong là radio nên bàn phím và trình đọc màn dùng được.
 */
export function ChoiceCards<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  disabled,
  testId,
}: {
  name: string;
  legend: string;
  options: { value: T; label: string; hint: string; tone?: Tone; current?: boolean }[];
  value: T | '';
  onChange: (v: T) => void;
  disabled?: boolean;
  /** Tiền tố mã kiểm cho từng ô: `${testId}-${value}`. */
  testId?: string;
}) {
  return (
    <fieldset className="ops-choices">
      <legend className="ui-sr">{legend}</legend>
      {options.map((o) => (
        <label
          key={o.value}
          className="ops-choice"
          data-checked={value === o.value || undefined}
          data-tone={o.tone}
          data-disabled={disabled || undefined}
        >
          <input
            type="radio"
            name={name}
            value={o.value}
            checked={value === o.value}
            disabled={disabled}
            onChange={() => onChange(o.value)}
            data-testid={testId ? `${testId}-${o.value}` : undefined}
          />
          <span className="ops-choice__text">
            <b>
              {o.label}
              {o.current && <span className="acc-muted"> · đang dùng</span>}
            </b>
            <span className="acc-muted">{o.hint}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/** Hộp chi tiết ở giữa màn (SPEC §9.2 quy tắc 15). Esc, nút đóng hoặc bấm nền để đóng. */
export function Drawer({
  title,
  onClose,
  children,
  testId,
  wide,
  label,
  footer,
  className,
  head,
}: {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  testId?: string;
  wide?: boolean;
  /** Tên cho trình đọc màn khi `title` không phải chữ thuần. */
  label?: string;
  /** Hàng nút cố định ở chân ngăn (không cuộn theo nội dung). */
  footer?: ReactNode;
  className?: string;
  /** Thanh đầu chung (§11.8) thay hàng tiêu đề và nút "Đóng". */
  head?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Hộp xác nhận hoặc hộp giữa màn khác đang chồng lên thì Esc thuộc về hộp đó.
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (document.querySelector('[role="alertdialog"]') || covered(box.current)) return;
      const all = document.querySelectorAll('.ops-drawer');
      if (all[all.length - 1] !== box.current) return;
      e.preventDefault();
      onClose();
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div
      ref={box}
      className="ops-drawer"
      role="presentation"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <aside
        className={['ops-drawer__panel', wide && 'ops-drawer__panel--wide', className]
          .filter(Boolean)
          .join(' ')}
        role="dialog"
        aria-modal="true"
        aria-label={label ?? (typeof title === 'string' ? title : undefined)}
        data-testid={testId}
      >
        {head ?? (
          <header className="ops-drawer__head">
            <h2 className="acc-h2">{title}</h2>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={onClose}
              aria-label="Đóng"
            >
              Đóng
            </button>
          </header>
        )}
        <div className="ops-drawer__body">{children}</div>
        {footer && <footer className="ops-drawer__foot">{footer}</footer>}
      </aside>
    </div>
  );
}

/**
 * Menu "⋯" gom thao tác phụ để thẻ và hàng không tràn nút. Đóng khi chọn một mục, bấm ra ngoài hoặc Esc.
 */
export function MoreMenu({
  label,
  children,
  text,
  testId = 'more',
  icon = 'more',
}: {
  label: string;
  children: ReactNode;
  /** Có thì là nút chữ (nút chính, ví dụ "+ Tạo mới") thay icon "⋯". */
  text?: ReactNode;
  testId?: string;
  icon?: 'more' | 'menu';
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    addEventListener('mousedown', out);
    addEventListener('keydown', esc);
    return () => {
      removeEventListener('mousedown', out);
      removeEventListener('keydown', esc);
    };
  }, [open]);
  return (
    <span className="ops-more" ref={box}>
      <button
        type="button"
        className={text ? 'ui-btn ui-btn--primary' : 'ui-btn ui-btn--line'}
        aria-label={label}
        title={label}
        aria-haspopup="true"
        aria-expanded={open}
        data-testid={testId}
        onClick={() => setOpen(!open)}
      >
        {text ?? <Icon name={icon} />}
      </button>
      {open && (
        <div
          className="ops-more__list"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('button,a')) setOpen(false);
          }}
        >
          {children}
        </div>
      )}
    </span>
  );
}

/** Đường nhỏ (điểm theo thời gian). */
export function Spark({ values, max = 10 }: { values: number[]; max?: number }) {
  if (values.length < 2) return null;
  const w = 120;
  const h = 32;
  const pts = values
    .map((v, i) => `${(i / (values.length - 1)) * w},${h - 2 - (v / max) * (h - 4)}`)
    .join(' ');
  return (
    <svg className="ops-spark" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export interface Col<T> {
  id: string;
  label: string;
  render: (r: T) => ReactNode;
  /** Có thì cột sắp xếp được. */
  sort?: (r: T) => string | number | null;
  align?: 'right';
  width?: number;
}
export interface Filter<T> {
  id: string;
  label: string;
  options: { value: string; label: string }[];
  test: (r: T, value: string) => boolean;
}

const norm = (s: string) =>
  s.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

/**
 * Bảng dữ liệu: tìm (không dấu), lọc, sắp theo cột, chọn nhiều dòng (thanh thao tác hiện khi có dòng chọn),
 * phân trang. Mọi danh sách hơn 10 dòng có tìm và lọc (quy tắc §2.4).
 */
export function DataTable<T>({
  rows,
  cols,
  rowKey,
  search,
  filters = [],
  bulk,
  onRow,
  pageSize = 25,
  testId,
  rowTestId,
  empty,
  initialSort,
  toolbar,
}: {
  rows: T[];
  cols: Col<T>[];
  rowKey: (r: T) => string;
  search?: (r: T) => string;
  filters?: Filter<T>[];
  bulk?: (keys: string[], clear: () => void) => ReactNode;
  onRow?: (r: T) => void;
  pageSize?: number;
  testId?: string;
  rowTestId?: string;
  empty?: ReactNode;
  initialSort?: { id: string; dir: 1 | -1 };
  toolbar?: ReactNode;
}) {
  const [q, setQ] = useState('');
  const [fv, setFv] = useState<Record<string, string>>({});
  const [sort, setSort] = useState(initialSort ?? null);
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const shown = useMemo(() => {
    const nq = norm(q.trim());
    let out = rows.filter(
      (r) =>
        (!nq || !search || norm(search(r)).includes(nq)) &&
        filters.every((f) => !fv[f.id] || f.test(r, fv[f.id])),
    );
    const col = sort && cols.find((c) => c.id === sort.id);
    if (col?.sort) {
      const key = col.sort;
      out = [...out].sort((a, b) => {
        const x = key(a);
        const y = key(b);
        if (x === y) return 0;
        if (x === null) return 1;
        if (y === null) return -1;
        return (
          (typeof x === 'string' && typeof y === 'string'
            ? x.localeCompare(y, 'vi')
            : x < y
              ? -1
              : 1) * sort!.dir
        );
      });
    }
    return out;
  }, [rows, q, fv, sort, cols, filters, search]);
  const pages = Math.max(1, Math.ceil(shown.length / pageSize));
  const cur = Math.min(page, pages - 1);
  const slice = shown.slice(cur * pageSize, (cur + 1) * pageSize);
  const toggle = (k: string) => {
    const n = new Set(sel);
    if (n.has(k)) n.delete(k);
    else n.add(k);
    setSel(n);
  };
  const allOn = slice.length > 0 && slice.every((r) => sel.has(rowKey(r)));
  return (
    <div className="ops-table" data-testid={testId}>
      {(search || filters.length > 0 || toolbar) && (
        <div className="ops-table__tools">
          {search && (
            <input
              className="ui-input ops-table__search"
              type="search"
              placeholder="Tìm…"
              aria-label="Tìm trong bảng"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
            />
          )}
          {filters.map((f) => (
            <select
              key={f.id}
              className="ui-input ops-table__filter"
              aria-label={f.label}
              value={fv[f.id] ?? ''}
              onChange={(e) => {
                setFv({ ...fv, [f.id]: e.target.value });
                setPage(0);
              }}
            >
              <option value="">{f.label}: tất cả</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ))}
          <span className="acc-muted ops-table__count">
            {shown.length === rows.length
              ? `${rows.length} dòng`
              : `${shown.length} / ${rows.length} dòng`}
          </span>
          {toolbar}
        </div>
      )}
      {bulk && sel.size > 0 && (
        <div className="ops-table__bulk" role="toolbar" aria-label="Thao tác với dòng đã chọn">
          <b>Đã chọn {sel.size}</b>
          {bulk([...sel], () => setSel(new Set()))}
          <button type="button" className="ui-btn ui-btn--line" onClick={() => setSel(new Set())}>
            Bỏ chọn
          </button>
        </div>
      )}
      {shown.length === 0 ? (
        (empty ?? <Empty title={rows.length ? 'Không có dòng khớp' : 'Chưa có dữ liệu'} />)
      ) : (
        <div className="acc-scroll">
          <table className="acc-table ops-table__t">
            <thead>
              <tr>
                {bulk && (
                  <th className="ops-table__check">
                    <input
                      type="checkbox"
                      aria-label="Chọn cả trang"
                      checked={allOn}
                      onChange={() => {
                        const n = new Set(sel);
                        for (const r of slice) {
                          if (allOn) n.delete(rowKey(r));
                          else n.add(rowKey(r));
                        }
                        setSel(n);
                      }}
                    />
                  </th>
                )}
                {cols.map((c) => (
                  <th
                    key={c.id}
                    style={{ width: c.width, textAlign: c.align }}
                    aria-sort={
                      sort?.id === c.id ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined
                    }
                  >
                    {c.sort ? (
                      <button
                        type="button"
                        className="ops-th"
                        onClick={() =>
                          setSort(
                            sort?.id === c.id
                              ? { id: c.id, dir: sort.dir === 1 ? -1 : 1 }
                              : { id: c.id, dir: 1 },
                          )
                        }
                      >
                        {c.label}
                        <span aria-hidden>
                          {sort?.id === c.id ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}
                        </span>
                      </button>
                    ) : (
                      c.label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slice.map((r) => {
                const k = rowKey(r);
                return (
                  <tr
                    key={k}
                    data-testid={rowTestId}
                    data-id={k}
                    className={onRow ? 'ops-row--link' : undefined}
                    onClick={
                      onRow
                        ? (e) => {
                            if ((e.target as HTMLElement).closest('a,button,input,select,label'))
                              return;
                            onRow(r);
                          }
                        : undefined
                    }
                  >
                    {bulk && (
                      <td className="ops-table__check">
                        <input
                          type="checkbox"
                          aria-label="Chọn dòng"
                          checked={sel.has(k)}
                          onChange={() => toggle(k)}
                        />
                      </td>
                    )}
                    {cols.map((c) => (
                      <td key={c.id} style={{ textAlign: c.align }}>
                        {c.render(r)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <div className="ops-table__pager">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={cur === 0}
            onClick={() => setPage(cur - 1)}
          >
            Trước
          </button>
          <span className="acc-muted">
            Trang {cur + 1} / {pages}
          </span>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={cur >= pages - 1}
            onClick={() => setPage(cur + 1)}
          >
            Sau
          </button>
        </div>
      )}
    </div>
  );
}

/** Ngày giờ ngắn theo giờ địa phương của trường (cùng cách tính với lịch, `src/core/schedule.ts`). */
const dm = (t: number) => localDate(t).split('-').reverse().slice(0, 2).join('/');
export const dateText = (t: number | null) => (t === null ? '—' : dm(t));
export const dateTimeText = (t: number | null) => (t === null ? '—' : `${localTime(t)} ${dm(t)}`);
