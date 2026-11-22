// Điều khiển dùng chung của Panel (SPEC §8.5): ô số kéo nhãn, công tắc, nhóm nút, mục gập, ô màu.
import {
  createContext,
  Fragment,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { Icon, type IconName } from './Icon';
import { readPref, writePref } from './prefs';
import './ui.css';

export function Row({
  label,
  children,
  mark,
}: {
  label: string;
  children: ReactNode;
  mark?: ReactNode;
}) {
  return (
    <div className="ui-row">
      <span className="ui-row__label">
        {label}
        {mark}
      </span>
      <div className="ui-row__ctl">{children}</div>
    </div>
  );
}

/** Chấm báo "đã chỉnh riêng" kèm nút "về theme" của một ô (SPEC §7.3). */
export function OverrideMark({
  on,
  onReset,
  name,
}: {
  on: boolean;
  onReset: () => void;
  name: string;
}) {
  if (!on) return null;
  return (
    <button
      type="button"
      className="ui-override"
      title={`${name}: đã chỉnh riêng. Bấm để về theme`}
      aria-label={`${name}: về theme`}
      onClick={onReset}
    />
  );
}

interface NumberProps {
  label: string;
  value: number | null;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  readOnly?: boolean;
  /** Đơn vị (px, °, %): hiện sau số, trong ô, màu nhạt. */
  suffix?: string;
  /** Ô bị vô hiệu: vẫn hiện số nhưng không sửa được (ví dụ Viền / Bo góc chưa tích). */
  disabled?: boolean;
}

/**
 * Ô số (đợt dùng thử, Nhóm 0.2): nhãn ngắn (X, Y, W, H) và đơn vị nằm trong ô, màu nhạt; hai tam giác
 * tăng / giảm ở cuối ô (bấm giữ thì lặp); kéo ngang trên nhãn để đổi giá trị; mũi tên bàn phím,
 * Shift = bước lớn. null hiện "—".
 */
export function NumberField({
  label,
  value,
  onChange,
  step = 1,
  min = -1e6,
  max = 1e6,
  readOnly,
  suffix,
  disabled,
}: NumberProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const round = (v: number) => Math.round(v * 100) / 100;
  const clamp = (v: number) => Math.min(max, Math.max(min, round(v)));
  const off = !!readOnly || !!disabled;
  // Giá trị mới nhất cho nút bấm giữ (mỗi nhịp lặp cộng tiếp từ giá trị vừa đặt).
  const live = useRef(value);
  useEffect(() => {
    live.current = value;
  }, [value]);
  const timer = useRef<{ t?: number; i?: number }>({});
  const stopSpin = () => {
    window.clearTimeout(timer.current.t);
    window.clearInterval(timer.current.i);
    timer.current = {};
  };
  useEffect(() => stopSpin, []);
  const bump = (dir: 1 | -1, big: boolean) => {
    if (off || live.current === null) return;
    const next = clamp(live.current + dir * step * (big ? 10 : 1));
    live.current = next;
    onChange(next);
  };
  const startSpin = (dir: 1 | -1) => (e: PointerEvent<HTMLButtonElement>) => {
    if (off || value === null) return;
    e.preventDefault();
    setDraft(null);
    const big = e.shiftKey;
    bump(dir, big);
    stopSpin();
    timer.current.t = window.setTimeout(() => {
      timer.current.i = window.setInterval(() => bump(dir, big), 70);
    }, 400);
  };
  const commit = () => {
    if (draft === null) return;
    const n = Number(draft.replace(',', '.'));
    if (draft.trim() !== '' && Number.isFinite(n)) onChange(clamp(n));
    setDraft(null);
  };
  const scrub = (e: PointerEvent<HTMLSpanElement>) => {
    if (off || value === null) return;
    e.preventDefault();
    const start = value;
    const x0 = e.clientX;
    const move = (ev: globalThis.PointerEvent) =>
      onChange(clamp(start + Math.round(ev.clientX - x0) * step * (ev.shiftKey ? 10 : 1)));
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  const short = label.length <= 2;
  const shownText = draft ?? (value === null ? '—' : String(round(value)));
  return (
    <div
      className="ui-num"
      data-disabled={disabled ? '1' : undefined}
      data-readonly={readOnly ? '1' : undefined}
    >
      {!short && (
        <span
          className="ui-num__label ui-num__label--grip"
          data-scrub={label}
          onPointerDown={scrub}
          title={off ? label : `${label}: kéo ngang để đổi giá trị`}
        />
      )}
      <input
        className="ui-input ui-num__input"
        aria-label={label}
        inputMode="decimal"
        readOnly={readOnly}
        disabled={disabled}
        style={{ width: `${Math.max(2, shownText.length) + 1}ch` }}
        value={shownText}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') {
            setDraft(null);
            e.currentTarget.blur();
          }
          if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !off && value !== null) {
            e.preventDefault();
            setDraft(null);
            onChange(clamp(value + (e.key === 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 10 : 1)));
          }
        }}
      />
      {/* Đơn vị và nhãn ngắn (X, Y, W, H) nằm ngay sau số (đồng bộ 10, Nhóm 0.2); phần trống sau đó kéo ngang được. */}
      {suffix && <span className="ui-num__suffix">{suffix}</span>}
      <span
        className="ui-num__fill"
        data-scrub={short ? label : undefined}
        onPointerDown={scrub}
        title={off ? label : `${label}: kéo ngang để đổi giá trị`}
      >
        {short && <span className="ui-num__label">{label}</span>}
      </span>
      {!readOnly && (
        <span className="ui-num__spin">
          {([1, -1] as const).map((dir) => (
            <button
              key={dir}
              type="button"
              tabIndex={-1}
              className="ui-num__tri"
              aria-label={dir === 1 ? 'Tăng' : 'Giảm'}
              disabled={disabled || value === null}
              data-dir={dir === 1 ? 'up' : 'down'}
              onPointerDown={startSpin(dir)}
              onPointerUp={stopSpin}
              onPointerLeave={stopSpin}
              onPointerCancel={stopSpin}
            >
              <svg viewBox="0 0 8 5" width="8" height="5" aria-hidden="true">
                <path d={dir === 1 ? 'M0 5 4 0l4 5z' : 'M0 0l4 5 4-5z'} fill="currentColor" />
              </svg>
            </button>
          ))}
        </span>
      )}
    </div>
  );
}

/** Ô tích có nhãn (đợt dùng thử, Nhóm 0): dùng cho Khóa, Ẩn lúc đầu, Viền, Bo góc. */
export function CheckField({
  label,
  text,
  checked,
  onChange,
  disabled,
}: {
  /** Tên đọc của ô tích. */
  label: string;
  /** Chữ hiện cạnh ô tích (không có thì chỉ có ô). */
  text?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className={`ui-check${text ? '' : ' ui-check--bare'}`} title={label}>
      <input
        type="checkbox"
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.currentTarget.checked)}
      />
      {text && <span>{text}</span>}
    </label>
  );
}

/**
 * Hàng nút icon trong ô chữ nhật, chia đều và thẳng hai mép (đợt dùng thử, A1: hàng Thứ tự, Thao tác).
 * Mỗi nút có tên đọc và chú thích khi rê chuột.
 */
export function IconRow({
  label,
  items,
}: {
  label: string;
  items: {
    icon: IconName;
    label: string;
    onClick: () => void;
    danger?: boolean;
    disabled?: boolean;
    testId?: string;
  }[];
}) {
  return (
    <div className="ui-iconrow" role="group" aria-label={label}>
      {items.map((it) => (
        <button
          key={it.label}
          type="button"
          className={`ui-iconrow__btn${it.danger ? ' ui-iconrow__btn--danger' : ''}`}
          aria-label={it.label}
          title={it.label}
          disabled={it.disabled}
          data-testid={it.testId}
          onClick={it.onClick}
        >
          <Icon name={it.icon} />
        </button>
      ))}
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? value;
  return (
    <span className="ui-textf">
      <input
        className="ui-input"
        aria-label={label}
        placeholder={placeholder}
        value={shown}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft !== null && draft !== value) onChange(draft);
          setDraft(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') {
            setDraft(null);
            requestAnimationFrame(() => (e.target as HTMLInputElement).blur());
          }
        }}
      />
      {/* Nút x xóa chữ trong ô (đồng bộ 10, Nhóm 0): chỉ xóa nội dung ô, lưu ngay. */}
      {shown !== '' && (
        <button
          type="button"
          className="ui-textf__clear"
          aria-label="Xóa chữ"
          title="Xóa chữ"
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => {
            setDraft(null);
            onChange('');
          }}
        >
          <Icon name="close" />
        </button>
      )}
    </span>
  );
}

export function Switch({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className="ui-switch"
      onClick={() => onChange(!checked)}
    >
      <span className="ui-switch__knob" />
    </button>
  );
}

export interface Option<T extends string> {
  value: T;
  label: string;
  title?: string;
  /** Vẽ icon thay chữ; nhãn vẫn là tên đọc được của nút (aria-label, chú thích). */
  icon?: IconName;
}
/** Nhóm nút (segmented) cho lựa chọn ít. value = null khi nhiều đối tượng có giá trị khác nhau. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | null;
  options: Option<T>[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="ui-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          title={o.title ?? o.label}
          aria-label={o.icon ? o.label : undefined}
          className={`ui-seg__btn${o.icon ? ' ui-seg__btn--icon' : ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.icon ? <Icon name={o.icon} /> : o.label}
        </button>
      ))}
    </div>
  );
}

/** Mục gập của Panel; nhớ trạng thái gập theo tên mục (SPEC §1.1.5). */
const revealers = new Set<(title: string) => void>();
/** Mở mục Panel có tiêu đề `title` (đang gập thì mở ra), ví dụ sau khi quick menu thêm trigger. */
export function revealSection(title: string) {
  revealers.forEach((f) => f(title));
}

/**
 * Nhóm mục của một loại Panel (SPEC §8.5.1): mục trong nhóm nhớ trạng thái gập riêng (không lẫn với
 * mục cùng tên của loại đối tượng khác) và các mục trong `closed` gập sẵn.
 */
const SectionScope = createContext<{ id: string; closed: readonly string[] } | null>(null);
export function SectionGroup({
  id,
  closed,
  children,
}: {
  id: string;
  closed: readonly string[];
  children: ReactNode;
}) {
  const value = useMemo(() => ({ id, closed }), [id, closed]);
  return <SectionScope.Provider value={value}>{children}</SectionScope.Provider>;
}

export function Section({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const scope = useContext(SectionScope);
  const key = scope ? `sec.${scope.id}.${title}` : `sec.${title}`;
  const [open, setOpen] = useState(() =>
    readPref(key, scope?.closed.includes(title) ? false : defaultOpen),
  );
  useEffect(() => {
    const f = (t: string) => {
      if (t !== title) return;
      setOpen(true);
      writePref(key, true);
    };
    revealers.add(f);
    return () => void revealers.delete(f);
  }, [title, key]);
  return (
    <section className="ui-section">
      <button
        type="button"
        className="ui-section__head"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          writePref(key, !open);
        }}
      >
        <Icon name={open ? 'chevronDown' : 'chevronRight'} />
        {title}
      </button>
      {open && <div className="ui-section__body">{children}</div>}
    </section>
  );
}

export interface Swatch {
  ref: string;
  color: string;
  name: string;
}
/** Ô màu có dãy màu theme. Màu theme là nội dung bài giảng nên đánh dấu data-lecture. */
export function ColorField({
  label,
  value,
  shown,
  swatches,
  onChange,
  allowNone,
  noneLabel = 'Không màu',
  noneOn,
  onNone,
  auto,
  theme,
  extra,
  compact,
}: {
  /** Ô màu gọn (chỉ ô màu hiện tại và mũi tên), dùng khi nằm cùng hàng với điều khiển khác. */
  compact?: boolean;
  label: string;
  value: string | null;
  shown: string | null;
  swatches: Swatch[];
  onChange: (ref: string) => void;
  /** Có ô "không màu" (ô trắng gạch chéo đỏ) ở đầu bảng màu. */
  allowNone?: boolean;
  noneLabel?: string;
  /** Đang "không màu" (khi trạng thái này không nằm trong `value`). */
  noneOn?: boolean;
  /** Chọn ô "không màu" (mặc định: `onChange('none')`). */
  onNone?: () => void;
  /** Có lựa chọn Auto (tự chỉnh theo màu nền); `on` = đang dùng Auto. */
  auto?: { on: boolean; onPick: () => void };
  /** Có nút "Theo theme" (bỏ chỉnh riêng, về màu mặc định của theme); `on` = đang theo theme. */
  theme?: { on: boolean; onPick: () => void };
  /** Phần thêm ở cuối bảng màu (ví dụ tải ảnh nền). */
  extra?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [open]);
  const isNone = noneOn ?? value === 'none';
  const text =
    value === null
      ? '—'
      : isNone
        ? noneLabel
        : shown
          ? `${auto?.on ? 'Auto · ' : ''}${auto?.on ? shown.toUpperCase() : swatchName(value, swatches)}`
          : 'Không';
  return (
    <div className={`ui-color${compact ? ' ui-color--compact' : ''}`} ref={ref}>
      <button
        type="button"
        className="ui-color__btn"
        aria-label={label}
        title={compact ? `${label}: ${text}` : undefined}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span
          className="ui-color__chip"
          data-lecture="swatch"
          style={{ background: !isNone && shown ? shown : 'transparent' }}
          data-none={!isNone && shown ? undefined : '1'}
        />
        {compact ? (
          <Icon name="chevronDown" />
        ) : (
          <span className="ui-color__text" data-lecture="swatch-text">
            {text}
          </span>
        )}
      </button>
      {open && (
        <div className="ui-pop ui-color__pop">
          <div className="ui-color__grid" data-lecture="swatches">
            {allowNone && (
              <button
                type="button"
                className="ui-color__sw ui-color__sw--none"
                title={noneLabel}
                aria-label={noneLabel}
                aria-pressed={isNone}
                onClick={() => {
                  if (onNone) onNone();
                  else onChange('none');
                  setOpen(false);
                }}
              />
            )}
            {swatches.map((s) => (
              <button
                key={s.name}
                type="button"
                className="ui-color__sw"
                title={swatchLabel(s)}
                aria-label={`Màu theme ${s.name}`}
                aria-pressed={
                  !isNone &&
                  !auto?.on &&
                  !theme?.on &&
                  (value === s.ref || value === `token:color.${s.name}`)
                }
                style={{ background: s.color }}
                onClick={() => {
                  onChange(s.ref);
                  setOpen(false);
                }}
              />
            ))}
          </div>
          <div className="ui-color__custom">
            <label>
              Màu riêng
              <input
                type="color"
                aria-label={`${label}: màu riêng`}
                value={shown && /^#[0-9a-f]{6}$/i.test(shown) ? shown : (swatches[0]?.color ?? '')}
                onChange={(e) => onChange(e.target.value.toUpperCase())}
              />
            </label>
            {auto && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                aria-pressed={auto.on}
                title="Tự chọn màu dễ đọc trên màu nền"
                onClick={() => {
                  auto.onPick();
                  setOpen(false);
                }}
              >
                Auto
              </button>
            )}
            {theme && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                aria-pressed={theme.on}
                title="Dùng màu mặc định của theme"
                onClick={() => {
                  theme.onPick();
                  setOpen(false);
                }}
              >
                Theo theme
              </button>
            )}
          </div>
          {extra && <div className="ui-color__extra">{extra}</div>}
        </div>
      )}
    </div>
  );
}
/** Chữ của ô màu: màu theme hiện "tên · mã" (tên vai trò trong theme kèm mã màu), màu riêng hiện mã. */
function swatchName(value: string, swatches: Swatch[]) {
  const s = swatches.find((x) => x.ref === value || `token:color.${x.name}` === value);
  return s ? swatchLabel(s) : value.toUpperCase();
}
const swatchLabel = (s: Swatch) => `${s.name} · ${s.color.toUpperCase()}`;

export interface MenuItem {
  id: string;
  label: string;
  disabled?: boolean;
  hint?: string;
  danger?: boolean;
  /** Tiêu đề nhóm: hiện một dòng tiêu đề trước mục đầu tiên của mỗi nhóm. */
  group?: string;
  /** Tên đọc cho trình đọc màn hình khi nhãn ngắn cần ngữ cảnh nhóm. */
  ariaLabel?: string;
  /** Các ô màu nhỏ hiện sau nhãn (ví dụ 3 màu gốc của một bộ màu), để nhìn thấy màu ngay. */
  swatches?: string[];
}
/** Danh sách thả xuống đơn giản; dùng cho nút tách và menu course. */
export function Menu({
  items,
  onPick,
  onClose,
}: {
  items: MenuItem[];
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // onClose giữ trong ref để đăng ký phím một lần (xem BlockPicker).
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const close = (e: Event) => !ref.current?.contains(e.target as Node) && closeRef.current();
    const key = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', key);
    };
  }, []);
  return (
    <div className="ui-pop ui-menu" role="menu" ref={ref}>
      {items.map((it, i) => (
        <Fragment key={it.id}>
          {it.group && it.group !== items[i - 1]?.group && (
            <div className="ui-menu__group" role="presentation">
              {it.group}
            </div>
          )}
          {!it.group && items[i - 1]?.group && <div className="ui-menu__sep" role="presentation" />}
          <button
            type="button"
            role="menuitem"
            className={`ui-menu__item${it.danger ? ' ui-menu__item--danger' : ''}${it.group ? ' ui-menu__item--in' : ''}`}
            disabled={it.disabled}
            title={it.hint}
            aria-label={it.ariaLabel}
            onClick={() => {
              onClose();
              onPick(it.id);
            }}
          >
            {it.label}
            {it.swatches && (
              <span className="ui-menu__swatches" aria-hidden="true">
                {it.swatches.map((c, k) => (
                  <i key={k} style={{ background: c }} />
                ))}
              </span>
            )}
          </button>
        </Fragment>
      ))}
    </div>
  );
}
