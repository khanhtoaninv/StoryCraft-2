// Hộp xác nhận và thông báo ngắn (toast) gọi theo kiểu lệnh: `await confirmDialog({...})`.
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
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
    /** Gợi ý chọn nhanh (danh sách thả của ô nhập). */
    options?: string[];
    /** Còn trống thì chưa bấm xác nhận được. */
    required?: boolean;
  };
  /** Nút phụ thứ ba. */
  extraLabel?: string;
  /** Nút phụ thứ hai làm mất dữ liệu: chữ màu cảnh báo. */
  extraDanger?: boolean;
  /**
   * Nhiều ô nhập (hộp "Điền nội dung" của mẫu): Tab đi tiếp; Enter ở ô một dòng đi sang ô sau, ở ô cuối là
   * xác nhận; Ctrl Enter xác nhận ở mọi ô. Ô `file`: nút chọn tệp, `value` là tên đang dùng.
   */
  fields?: DialogField[];
  /** Danh sách ô tích (ví dụ ô thay app đề xuất khi lưu mẫu). */
  checks?: { label: string; checked: boolean }[];
  /** Tên nhóm ô tích (mặc định "Ô thay"; mốc 10 đợt 8: "Thẻ gợi ý"). */
  checksLabel?: string;
}
export interface DialogField {
  label: string;
  value: string;
  type?: 'text' | 'textarea' | 'file';
  hint?: string;
  accept?: string;
}
export interface ConfirmResult {
  ok: boolean;
  extra?: boolean;
  checked: boolean;
  value: string;
  /** Giá trị của `fields` (ô tệp: chuỗi rỗng). */
  values?: string[];
  /** Tệp đã chọn ở ô `file` (null = giữ nguyên). */
  files?: (File | null)[];
  /** Trạng thái của `checks`. */
  checks?: boolean[];
}

interface Pending extends ConfirmOptions {
  resolve: (r: ConfirmResult) => void;
}
interface Toast {
  id: number;
  text: string;
  kind: 'info' | 'error' | 'warn';
  /** Nút hành động trong thông báo (ví dụ "Hoàn tác"). */
  action?: { label: string; run: () => void };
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

export function toast(text: string, kind: Toast['kind'] = 'info', action?: Toast['action']) {
  const id = ++seq;
  toasts = [...toasts, { id, text, kind, action }];
  emit();
  setTimeout(
    () => {
      toasts = toasts.filter((t) => t.id !== id);
      emit();
    },
    kind === 'info' ? 3500 : 7000,
  );
}

function finish(p: Pending, r: ConfirmResult) {
  pending = null;
  emit();
  p.resolve(r);
}

function Dialog({ p }: { p: Pending }) {
  const [checked, setChecked] = useState(false);
  const [value, setValue] = useState(p.input?.value ?? '');
  const [values, setValues] = useState(() => (p.fields ?? []).map((f) => f.value));
  const [files, setFiles] = useState<(File | null)[]>(() => (p.fields ?? []).map(() => null));
  const [checks, setChecks] = useState(() => (p.checks ?? []).map((c) => c.checked));
  const okRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const fieldsRef = useRef<HTMLDivElement>(null);
  const blocked = !!p.input?.required && !value.trim();
  const done = (ok: boolean, extra = false) =>
    finish(p, {
      ok,
      extra,
      checked: ok && checked,
      value,
      ...(p.fields
        ? { values: p.fields.map((f, i) => (f.type === 'file' ? '' : values[i])), files }
        : {}),
      ...(p.checks ? { checks } : {}),
    });
  const fieldEls = () => [
    ...(fieldsRef.current?.querySelectorAll<HTMLElement>('[data-field]') ?? []),
  ];
  useEffect(() => {
    if (inputRef.current) inputRef.current.select();
    else if (fieldEls()[0]) fieldEls()[0].focus();
    else okRef.current?.focus();
  }, []);
  const onFieldKey = (e: KeyboardEvent, i: number, area: boolean) => {
    if (e.key !== 'Enter' || e.shiftKey) return;
    if (area && !e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    e.stopPropagation();
    const els = fieldEls();
    if (e.ctrlKey || e.metaKey || i >= els.length - 1) done(true);
    else els[i + 1].focus();
  };
  return (
    <div
      className="ui-backdrop"
      onPointerDown={(e) => e.target === e.currentTarget && done(false)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') done(false);
        if (e.key === 'Enter' && p.input && p.input.type !== 'textarea' && !blocked) done(true);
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
                list={p.input.options?.length ? 'ui-dlg-options' : undefined}
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            )}
            {p.input.options && p.input.options.length > 0 && (
              <datalist id="ui-dlg-options">
                {p.input.options.map((o) => (
                  <option key={o} value={o} />
                ))}
              </datalist>
            )}
          </label>
        )}
        {p.fields && (
          <div className="ui-dialog__fields" ref={fieldsRef}>
            {p.fields.map((f, i) => (
              <label key={i} className="ui-dialog__field">
                <span>{f.label}</span>
                {f.type === 'textarea' ? (
                  <textarea
                    data-field
                    className="ui-input ui-dialog__area"
                    rows={4}
                    placeholder={f.hint}
                    value={values[i]}
                    onKeyDown={(e) => onFieldKey(e, i, true)}
                    onChange={(e) =>
                      setValues(values.map((v, j) => (j === i ? e.target.value : v)))
                    }
                  />
                ) : f.type === 'file' ? (
                  <span className="ui-dialog__file">
                    <input
                      data-field
                      type="file"
                      accept={f.accept}
                      className="ui-dialog__file-input"
                      onKeyDown={(e) => onFieldKey(e, i, false)}
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setFiles(files.map((x, j) => (j === i ? file : x)));
                      }}
                    />
                    <small>{files[i] ? files[i]!.name : f.value || 'Chưa có'}</small>
                  </span>
                ) : (
                  <input
                    data-field
                    className="ui-input"
                    type="text"
                    autoComplete="off"
                    placeholder={f.hint}
                    value={values[i]}
                    onKeyDown={(e) => onFieldKey(e, i, false)}
                    onChange={(e) =>
                      setValues(values.map((v, j) => (j === i ? e.target.value : v)))
                    }
                  />
                )}
              </label>
            ))}
          </div>
        )}
        {p.checks && p.checks.length > 0 && (
          <div className="ui-dialog__checks" role="group" aria-label={p.checksLabel ?? 'Ô thay'}>
            {p.checksLabel && <span className="ui-dialog__checks-label">{p.checksLabel}</span>}
            {p.checks.map((c, i) => (
              <label key={i} className="ui-dialog__check">
                <input
                  type="checkbox"
                  checked={checks[i]}
                  onChange={(e) =>
                    setChecks(checks.map((v, j) => (j === i ? e.target.checked : v)))
                  }
                />
                {c.label}
              </label>
            ))}
          </div>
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
          <button type="button" className="ui-btn ui-btn--soft" onClick={() => done(false)}>
            {p.cancelLabel ?? 'Thôi'}
          </button>
          {p.extraLabel && (
            <button
              type="button"
              className={`ui-btn ${p.extraDanger ? 'ui-btn--danger-line' : 'ui-btn--soft'}`}
              onClick={() => done(true, true)}
            >
              {p.extraLabel}
            </button>
          )}
          <button
            ref={okRef}
            type="button"
            className={`ui-btn ${p.danger ? 'ui-btn--danger' : 'ui-btn--primary'}`}
            disabled={blocked}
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
            {t.action && (
              <button
                type="button"
                className="ui-toast__act"
                onClick={() => {
                  t.action!.run();
                  toasts = toasts.filter((x) => x.id !== t.id);
                  emit();
                }}
              >
                {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
