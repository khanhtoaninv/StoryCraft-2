// Mục "Script" của tệp âm trên Panel (SPEC §12.4): khóa OpenAI, Tạo script (có script rồi thì nút
// thành Xóa script), nhập / dán tay, sửa chữ từng dòng (đậm / nghiêng / gạch chân như trình soạn blog,
// không chèn media), ngắt dòng (Enter hoặc nút Ngắt dòng), gộp dòng (Backspace ở đầu dòng), xóa dòng.
// Các dòng nằm trong một card viền mờ.
// Mọi thay đổi đi qua hàm chỉnh sửa trung tâm (editScript / store.edit).
import { useEffect, useRef, useState } from 'react';
import { maskKey } from '../core/stt';
import type { ScriptLine } from '../core/types';
import { plainText } from '../lecture/rich';
import { RichText } from '../lecture/RichText';
import { isTimed, mergeLines, splitLine } from '../lecture/script';
import { IconButton } from '../ui/IconButton';
import { readPref, writePref } from '../ui/prefs';
import { confirmDialog } from '../ui/overlay';
import { store, useEditor } from './ctx';
import { applyInline, caretSplit, contentFromDom } from '../lecture/richEdit';
import {
  cancelScript,
  clearScript,
  editScript,
  fmtTime,
  generateScript,
  pasteScript,
  setupSttKey,
  useScriptRunning,
  useSttConfig,
} from './scriptOps';

const splitAtCaret = (root: HTMLElement) => caretSplit(root, store.course.theme);

/** `src` là tham chiếu "asset:<id>" của tệp âm; link hoặc giọng máy thì không có script. */
export function ScriptSection({ src, title = 'Script' }: { src: unknown; title?: string }) {
  useEditor((s) => s.course);
  const assetId = typeof src === 'string' && src.startsWith('asset:') ? src.slice(6) : '';
  const running = useScriptRunning(assetId);
  const cfg = useSttConfig();
  const listRef = useRef<HTMLOListElement>(null);
  /** Đang ngắt / gộp: bỏ qua lần rời ô (nội dung đã ghi theo DOM lúc ngắt). */
  const skipBlur = useRef(false);
  /** Dòng cần đưa con trỏ vào sau khi ngắt / gộp / thêm. */
  const [focusAt, setFocusAt] = useState<{ i: number; end: boolean } | null>(null);
  /** Card soạn script thu gọn (chỉ còn thanh định dạng); nhớ theo app, không vào course. */
  const [folded, setFolded] = useState(() => readPref('script.folded', false));
  const fold = (v: boolean) => {
    setFolded(v);
    writePref('script.folded', v);
  };
  useEffect(() => {
    if (!focusAt) return;
    skipBlur.current = false;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-line="${focusAt.i}"]`);
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (sel) {
      const r = document.createRange();
      r.selectNodeContents(el);
      r.collapse(!focusAt.end);
      sel.removeAllRanges();
      sel.addRange(r);
    }
  }, [focusAt]);

  const asset = assetId ? store.course.library[assetId] : undefined;
  if (!asset || asset.type !== 'audio') return null;
  const lines = asset.script?.lines ?? [];
  const theme = store.course.theme;

  const lineAt = (i: number) =>
    listRef.current?.querySelector<HTMLElement>(`[data-line="${i}"]`) ?? null;
  /** Ngắt dòng `i` tại con trỏ thành hai dòng. */
  const split = (i: number) => {
    const el = lineAt(i);
    const at = el && splitAtCaret(el);
    if (!at) return;
    skipBlur.current = true;
    editScript(assetId, 'Ngắt dòng script', (ls) => {
      const [a, b] = splitLine({ ...ls[i] }, at.before, at.after, asset.script?.words);
      return [...ls.slice(0, i), a, b, ...ls.slice(i + 1)];
    });
    setFocusAt({ i: i + 1, end: false });
  };
  /** Gộp dòng `i` với dòng ngay sau; chữ đang sửa ở dòng `i` (nếu có) được giữ. */
  const merge = (i: number, focusEnd = true) => {
    if (i < 0 || i >= lines.length - 1) return;
    const a = lineAt(i);
    const b = lineAt(i + 1);
    const ha = a ? contentFromDom(a, theme) : lines[i].html;
    const hb = b ? contentFromDom(b, theme) : lines[i + 1].html;
    skipBlur.current = true;
    editScript(assetId, 'Gộp dòng script', (ls) => [
      ...ls.slice(0, i),
      mergeLines({ ...ls[i], html: ha }, { ...ls[i + 1], html: hb }),
      ...ls.slice(i + 2),
    ]);
    setFocusAt({ i, end: focusEnd });
  };
  const removeLine = async (i: number) => {
    if (plainText(lines[i].html).trim()) {
      const r = await confirmDialog({
        title: 'Xóa dòng script này?',
        body: 'Hoàn tác được bằng Ctrl Z.',
        confirmLabel: 'Xóa',
        danger: true,
      });
      if (!r.ok) return;
    }
    editScript(assetId, 'Xóa dòng script', (ls) => ls.filter((_, j) => j !== i));
  };
  const addLine = () => {
    editScript(assetId, 'Thêm dòng script', (ls) => [...ls, { t0: 0, t1: 0, html: '' }]);
    setFocusAt({ i: lines.length, end: false });
  };
  /** Dòng đang có con trỏ (cho nút Ngắt dòng ở thanh định dạng). */
  const focusedLine = () => {
    const el = document.activeElement as HTMLElement | null;
    const v = el?.dataset.line;
    return v !== undefined && listRef.current?.contains(el) ? Number(v) : -1;
  };
  /** Nút ở thanh định dạng giữ tiêu điểm ở vùng chữ đang sửa. */
  const keep = (e: React.MouseEvent) => e.preventDefault();
  const time = (l: ScriptLine) => (isTimed(l) ? `${fmtTime(l.t0)}–${fmtTime(l.t1)}` : '—');

  return (
    <div className="pn-script" data-testid="script-section" data-asset={assetId}>
      <h4 className="pn-subhead">{title}</h4>
      <p className="pn-note" data-testid="stt-key">
        {cfg ? `Khóa OpenAI: ${maskKey(cfg.key)}` : 'Chưa có khóa OpenAI.'}{' '}
        <button type="button" className="pn-link" onClick={() => void setupSttKey()}>
          {cfg ? 'Đổi khóa…' : 'Nhập khóa…'}
        </button>
      </p>
      {running ? (
        <div className="pn-script__busy" role="status" data-testid="script-busy">
          <span>Đang tạo script…</span>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => cancelScript(assetId)}
          >
            Hủy
          </button>
        </div>
      ) : lines.length ? (
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="script-clear"
          onClick={() => void clearScript(assetId)}
        >
          Xóa script
        </button>
      ) : (
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="script-generate"
          onClick={() => void generateScript(assetId)}
        >
          Tạo script
        </button>
      )}
      <button
        type="button"
        className="ui-btn ui-btn--line pn-wide"
        data-testid="script-paste"
        onClick={() => void pasteScript(assetId)}
      >
        Nhập / dán script…
      </button>
      {lines.length > 0 && (
        <div className="pn-script__card" data-testid="script-card">
          <div className="pn-doc__fmt" role="toolbar" aria-label="Định dạng chữ của script">
            {(
              [
                ['bold', 'Đậm', 'B'],
                ['italic', 'Nghiêng', 'I'],
                ['underline', 'Gạch chân', 'U'],
              ] as const
            ).map(([kind, label, ch]) => (
              <button
                key={kind}
                type="button"
                className="ui-btn ui-btn--line pn-toggle"
                aria-label={label}
                title={label}
                onMouseDown={keep}
                onClick={() => applyInline({ kind })}
              >
                {ch}
              </button>
            ))}
            <button
              type="button"
              className="ui-btn ui-btn--line"
              title="Ngắt dòng tại con trỏ (Enter)"
              onMouseDown={keep}
              onClick={() => {
                const i = focusedLine();
                if (i >= 0) split(i);
              }}
            >
              Ngắt dòng
            </button>
            <IconButton
              icon={folded ? 'chevronDown' : 'chevronUp'}
              label={folded ? 'Mở rộng script' : 'Thu gọn script'}
              className="pn-script__fold"
              data-testid="script-fold"
              aria-expanded={!folded}
              onClick={() => fold(!folded)}
            />
          </div>
          {folded ? (
            <p className="pn-note" data-testid="script-folded">
              {lines.length} dòng (đang thu gọn)
            </p>
          ) : (
            <>
              <ol className="pn-script__lines" ref={listRef} data-testid="script-lines">
                {lines.map((l, i) => (
                  <li key={i}>
                    <div className="pn-script__row">
                      <span className="pn-script__time">{time(l)}</span>
                      <IconButton
                        icon="close"
                        label={`Xóa dòng ${i + 1}`}
                        onClick={() => void removeLine(i)}
                      />
                    </div>
                    <div
                      key={`${i}:${l.html}`}
                      className="pn-doc__text"
                      data-line={i}
                      role="textbox"
                      aria-label={`Dòng ${i + 1}`}
                      contentEditable
                      suppressContentEditableWarning
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          split(i);
                        } else if (e.key === 'Backspace' && i > 0) {
                          const at = splitAtCaret(e.currentTarget);
                          if (at?.atStart) {
                            e.preventDefault();
                            merge(i - 1);
                          }
                        }
                      }}
                      onBlur={(e) => {
                        if (skipBlur.current) return;
                        const v = contentFromDom(e.currentTarget, store.course.theme);
                        if (v === l.html) return;
                        editScript(assetId, 'Sửa script', (ls) =>
                          ls.map((x, j) => (j === i ? { ...x, html: v } : x)),
                        );
                      }}
                    >
                      <RichText content={l.html} theme={theme} />
                    </div>
                  </li>
                ))}
              </ol>
              <div className="pn-script__actions">
                <button type="button" className="ui-btn ui-btn--line" onClick={addLine}>
                  + Dòng
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
