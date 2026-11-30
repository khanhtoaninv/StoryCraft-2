// Mục "Script" của Audio trên phiếu PDF (SPEC §12.4, §11.7 "PDF"): cùng việc với Script của tệp âm trên Panel
// bài giảng: Tạo script tự động (đăng nhập), Nhập / dán script, Xóa script, sửa chữ từng dòng (đậm / nghiêng /
// gạch chân), ngắt dòng, gộp dòng, thêm / xóa dòng. Script lưu trong ô media của trang (không qua course).
import { useEffect, useRef, useState } from 'react';
import { transcribe } from '../core/stt';
import { readingFileUrl } from '../core/serverLib';
import type { PdfMedia } from '../core/pdfKit';
import type { AudioScript, ScriptLine } from '../core/types';
import { plainText } from '../lecture/rich';
import { applyInline, caretSplit, contentFromDom } from '../lecture/richEdit';
import { RichText } from '../lecture/RichText';
import { isTimed, linesFromText, mergeLines, splitLine } from '../lecture/script';
import { IconButton } from '../ui/IconButton';
import { confirmDialog, toast } from '../ui/overlay';
import { AiLoginNote, useAiAvailable } from './aiUse';
import { DEFAULT_THEME } from '../lecture/theme';
import { mapItem, type EditCtx } from './pdfEditCtx';
import { consent, fmtTime } from './scriptOps';
import './panel.css';

/** Thời lượng (giây) của một tệp âm tại `src`; 0 nếu không đọc được. */
export const durationOf = (src: string) =>
  new Promise<number>((resolve) => {
    const a = document.createElement('audio');
    const done = (n: number) => {
      a.removeAttribute('src');
      resolve(n);
    };
    a.preload = 'metadata';
    a.onloadedmetadata = () => done(Number.isFinite(a.duration) ? a.duration : 0);
    a.onerror = () => done(0);
    setTimeout(() => done(0), 8000);
    a.src = src;
  });

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Chia đều thời gian các dòng chưa có thời gian theo độ dài tệp âm. */
function spread(lines: ScriptLine[], dur: number): ScriptLine[] {
  if (!lines.length || dur <= 0) return lines;
  const each = dur / lines.length;
  return lines.map((l, i) => ({
    ...l,
    t0: +(i * each).toFixed(2),
    t1: +((i + 1) * each).toFixed(2),
  }));
}

/** Script từ chữ thuần (mỗi dòng một dòng), thời gian chia đều theo độ dài tệp âm tại `src`. */
export async function scriptFromText(text: string, src: string): Promise<AudioScript> {
  const ls = linesFromText(text).map((l) => ({ ...l, html: esc(plainText(l.html)) }));
  const dur = (await durationOf(src)) || ls.length * 4;
  return { lines: spread(ls, dur) };
}

export function PdfAudioScript({ ctx, media }: { ctx: EditCtx; media: PdfMedia }) {
  const ai = useAiAvailable();
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  /** Đang ngắt / gộp: bỏ qua lần rời ô (nội dung đã ghi theo DOM lúc ngắt). */
  const skipBlur = useRef(false);
  const [focusAt, setFocusAt] = useState<{ i: number; end: boolean } | null>(null);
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
  const theme = DEFAULT_THEME;
  const lines = media.script?.lines ?? [];
  const file = media.file;
  if (!file) return null;

  const setScript = (next: AudioScript | undefined) =>
    ctx.upPage((p) => mapItem(p, media.id, (x) => ({ ...x, script: next }) as typeof x));
  const editLines = (fn: (ls: ScriptLine[]) => ScriptLine[]) => {
    const ls = fn(lines.map((l) => ({ ...l })));
    setScript(
      ls.length
        ? media.script?.words
          ? { lines: ls, words: media.script.words }
          : { lines: ls }
        : undefined,
    );
  };

  const generate = async () => {
    if (busy) return;
    if (
      !(await consent(
        ['stt'],
        'Gửi âm thanh tới OpenAI?',
        `Tệp "${file.name}" sẽ được gửi tới dịch vụ của OpenAI để chuyển thành chữ.`,
        'Đồng ý, tạo script',
      ))
    )
      return;
    const blob = await fetch(readingFileUrl(ctx.itemId, file.hash)).then(
      (r) => (r.ok ? r.blob() : null),
      () => null,
    );
    if (!blob) return toast('Không đọc được tệp âm.', 'error');
    const ctrl = new AbortController();
    abort.current = ctrl;
    setBusy(true);
    try {
      const script = await transcribe(blob, file.name, ctrl.signal);
      if (!script.lines.length)
        return toast('Dịch vụ không nghe được lời nào trong tệp này.', 'warn');
      setScript(script);
      toast(`Đã tạo script: ${script.lines.length} dòng. Bấm Lưu để ghi vào phiếu.`);
    } catch (e) {
      const err = e as { code?: string; message?: string };
      if (err.code === 'aborted') toast('Đã hủy tạo script.');
      else toast(`Không tạo được script: ${err.message ?? String(e)}`, 'error');
    } finally {
      abort.current = null;
      setBusy(false);
    }
  };
  const paste = async () => {
    const r = await confirmDialog({
      title: 'Nhập / dán script',
      body:
        'Mỗi dòng là một dòng script; thời gian chia đều theo độ dài tệp âm.' +
        (lines.length ? ' Script hiện có sẽ bị thay (bấm Hoàn tác để lấy lại).' : ''),
      input: {
        label: 'Nội dung script',
        value: '',
        type: 'textarea',
        placeholder: 'Dán lời của bài nghe…',
      },
      confirmLabel: lines.length ? 'Thay script' : 'Lưu script',
    });
    if (!r.ok) return;
    if (!linesFromText(r.value).length) return toast('Chưa có chữ nào.', 'warn');
    setScript(await scriptFromText(r.value, readingFileUrl(ctx.itemId, file.hash)));
  };
  const clear = async () => {
    const r = await confirmDialog({
      title: 'Xóa script?',
      body: 'Script của Audio này sẽ bị xóa. Bấm Hoàn tác để lấy lại.',
      confirmLabel: 'Xóa',
      danger: true,
    });
    if (r.ok) setScript(undefined);
  };

  const lineAt = (i: number) =>
    listRef.current?.querySelector<HTMLElement>(`[data-line="${i}"]`) ?? null;
  const split = (i: number) => {
    const el = lineAt(i);
    const at = el && caretSplit(el, theme);
    if (!at) return;
    skipBlur.current = true;
    editLines((ls) => {
      const [a, b] = splitLine({ ...ls[i] }, at.before, at.after, media.script?.words);
      return [...ls.slice(0, i), a, b, ...ls.slice(i + 1)];
    });
    setFocusAt({ i: i + 1, end: false });
  };
  const merge = (i: number) => {
    if (i < 0 || i >= lines.length - 1) return;
    const a = lineAt(i);
    const b = lineAt(i + 1);
    const ha = a ? contentFromDom(a, theme) : lines[i].html;
    const hb = b ? contentFromDom(b, theme) : lines[i + 1].html;
    skipBlur.current = true;
    editLines((ls) => [
      ...ls.slice(0, i),
      mergeLines({ ...ls[i], html: ha }, { ...ls[i + 1], html: hb }),
      ...ls.slice(i + 2),
    ]);
    setFocusAt({ i, end: true });
  };
  const removeLine = async (i: number) => {
    if (plainText(lines[i].html).trim()) {
      const r = await confirmDialog({
        title: 'Xóa dòng script này?',
        body: 'Bấm Hoàn tác để lấy lại.',
        confirmLabel: 'Xóa',
        danger: true,
      });
      if (!r.ok) return;
    }
    editLines((ls) => ls.filter((_, j) => j !== i));
  };
  const addLine = () => {
    editLines((ls) => [...ls, { t0: 0, t1: 0, html: '' }]);
    setFocusAt({ i: lines.length, end: false });
  };
  const focusedLine = () => {
    const el = document.activeElement as HTMLElement | null;
    const v = el?.dataset.line;
    return v !== undefined && listRef.current?.contains(el) ? Number(v) : -1;
  };
  const keep = (e: React.MouseEvent) => e.preventDefault();
  const time = (l: ScriptLine) => (isTimed(l) ? `${fmtTime(l.t0)}–${fmtTime(l.t1)}` : '—');

  return (
    <div className="pn-script" data-testid="script-section">
      <h4 className="pn-subhead">Script</h4>
      {busy ? (
        <div className="pn-script__busy" role="status" data-testid="script-busy">
          <span>Đang tạo script…</span>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => abort.current?.abort()}
          >
            Hủy
          </button>
        </div>
      ) : lines.length ? (
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="script-clear"
          onClick={() => void clear()}
        >
          Xóa script
        </button>
      ) : ai ? (
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="script-generate"
          onClick={() => void generate()}
        >
          Tạo script
        </button>
      ) : (
        <AiLoginNote what="tạo script tự động" />
      )}
      <button
        type="button"
        className="ui-btn ui-btn--line pn-wide"
        data-testid="script-paste"
        onClick={() => void paste()}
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
          </div>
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
                      const at = caretSplit(e.currentTarget, theme);
                      if (at?.atStart) {
                        e.preventDefault();
                        merge(i - 1);
                      }
                    }
                  }}
                  onBlur={(e) => {
                    if (skipBlur.current) return;
                    const v = contentFromDom(e.currentTarget, theme);
                    if (v === l.html) return;
                    editLines((ls) => ls.map((x, j) => (j === i ? { ...x, html: v } : x)));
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
        </div>
      )}
    </div>
  );
}
