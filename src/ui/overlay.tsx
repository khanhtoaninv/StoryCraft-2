// Hộp xác nhận và thông báo ngắn (toast) gọi theo kiểu lệnh: `await confirmDialog({...})`.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import './ui.css';

export interface ConfirmOptions {
  title: string;
  body?: string;
  /** Danh sách hậu quả (layer sẽ mất, trigger trỏ tới…). */
  items?: string[];
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  /** Ô tick tùy chọn, ví dụ "Không nhắc lại". */
  checkbox?: { label: string; disabled?: boolean };
  /** Ô nhập (dùng cho đổi tên / đặt tên). */
  input?: {
    label: string;
    value: string;
    /** 'textarea': ô nhiều dòng (Enter xuống dòng, không xác nhận). */
    type?: 'text' | 'password' | 'textarea';
    placeholder?: string;
  };
  /** Nút phụ thứ ba. */
  extraLabel?: string;
}
export interface ConfirmResult {
  ok: boolean;
  extra?: boolean;
  checked: boolean;
  value: string;
}

interface Pending extends ConfirmOptions {
  resolve: (r: ConfirmResult) => void;
}
interface Toast {
  id: number;
  text: string;
  kind: 'info' | 'error' | 'warn';
}

let pending: Pending | null = null;
let toasts: Toast[] = [];
let seq = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

export function confirmDialog(opts: ConfirmOptions): Promise<ConfirmResult> {
  return new Promise((resolve) => {
    pending?.resolve({ ok: false, checked: false, value: '' });
    pending = { ...opts, resolve };
    emit();
  });
}

export function toast(text: string, kind: Toast['kind'] = 'info') {
  const id = ++seq;
  toasts = [...toasts, { id, text, kind }];
  emit();
  setTimeout(
    () => {
      toasts = toasts.filter((t) => t.id !== id);
      emit();
    },
    kind === 'info' ? 3500 : 7000,
  );
}

function Dialog({ p }: { p: Pending }) {
  const [checked, setChecked] = useState(false);
  const [value, setValue] = useState(p.input?.value ?? '');
  const okRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const done = (ok: boolean, extra = false) => {
    pending = null;
    emit();
    p.resolve({ ok, extra, checked: ok && checked, value });
  };
  useEffect(() => {
    if (inputRef.current) inputRef.current.select();
    else okRef.current?.focus();
  }, []);
  return (
    <div
      className="ui-backdrop"
      onPointerDown={(e) => e.target === e.currentTarget && done(false)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') done(false);
        if (e.key === 'Enter' && p.input && p.input.type !== 'textarea') done(true);
      }}
    >
      <div
        className="ui-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="ui-dlg-title"
      >
        <h2 id="ui-dlg-title" className="ui-dialog__title">
          {p.title}
        </h2>
        {p.body && <p className="ui-dialog__body">{p.body}</p>}
        {p.items && p.items.length > 0 && (
          <ul className="ui-dialog__list">
            {p.items.map((it, i) => (
              <li key={i}>{it}</li>
            ))}
          </ul>
        )}
        {p.input && (
          <label className="ui-dialog__field">
            <span>{p.input.label}</span>
            {p.input.type === 'textarea' ? (
              <textarea
                ref={inputRef}
                className="ui-input ui-dialog__area"
                rows={8}
                placeholder={p.input.placeholder}
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            ) : (
              <input
                ref={inputRef}
                className="ui-input"
                type={p.input.type ?? 'text'}
                placeholder={p.input.placeholder}
                autoComplete="off"
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            )}
          </label>
        )}
        {p.checkbox && (
          <label className="ui-dialog__check">
            <input
              type="checkbox"
              checked={checked}
              disabled={p.checkbox.disabled}
              onChange={(e) => setChecked(e.target.checked)}
            />
            {p.checkbox.label}
          </label>
        )}
        <div className="ui-dialog__actions">
          <button type="button" className="ui-btn ui-btn--line" onClick={() => done(false)}>
            {p.cancelLabel ?? 'Thôi'}
          </button>
          {p.extraLabel && (
            <button type="button" className="ui-btn ui-btn--line" onClick={() => done(true, true)}>
              {p.extraLabel}
            </button>
          )}
          <button
            ref={okRef}
            type="button"
            className={`ui-btn ${p.danger ? 'ui-btn--danger' : 'ui-btn--primary'}`}
            onClick={() => done(true)}
          >
            {p.confirmLabel ?? 'Đồng ý'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function OverlayHost() {
  const snap = useSyncExternalStore(
    subscribe,
    () => `${pending ? 1 : 0}:${toasts.map((t) => t.id).join(',')}:${pending?.title ?? ''}`,
  );
  return (
    <>
      {pending && <Dialog key={snap} p={pending} />}
      <div className="ui-toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`ui-toast ui-toast--${t.kind}`}>
            {t.text}
          </div>
        ))}
      </div>
    </>
  );
}
