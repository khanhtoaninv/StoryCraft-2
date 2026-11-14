// Mục "Note" của Icon Note trên Panel (SPEC §3): tiêu đề, "Mở ở", trình soạn kiểu blog liền mạch
// (kiểm tay lần 4, F18): mọi khối nằm trong một card như một trang viết; một thanh công cụ chung
// (kiểu khối đang gõ, đậm / nghiêng / gạch chân, chèn ảnh / video / audio tại con trỏ); Enter ngắt
// đoạn, Backspace ở đầu khối gộp với khối trên. Mọi thay đổi đi qua hàm chỉnh sửa trung tâm
// (setConfig / attachAsset).
import { useEffect, useRef, useState } from 'react';
import type { NoteData, Obj } from '../core/types';
import {
  insertAtCaret,
  isList,
  linesToList,
  listToLines,
  mergeBack,
  parseDoc,
  serializeDoc,
  splitBlock,
  type DocBlock,
  type DocCaret,
  type MediaKind,
} from '../lecture/doc';
import { assetSrc } from '../lecture/ObjectView';
import { plainText } from '../lecture/rich';
import { RichText } from '../lecture/RichText';
import { Row, Segmented, TextField } from '../ui/fields';
import { IconButton } from '../ui/IconButton';
import { confirmDialog } from '../ui/overlay';
import { store, useEditor } from './ctx';
import { setConfig } from './interact';
import { assetName, attachAsset, FileButton } from './panelKit';
import { applyInline, caretSplit, contentFromDom } from './richEdit';

/** Màu chữ của Note (theo token theme, như thanh sửa chữ của Text). */
const NOTE_COLORS = ['ink', 'primary', 'secondary', 'accent', 'success', 'danger'];

const KINDS: { value: string; label: string }[] = [
  { value: 'h1', label: 'Tiêu đề 1' },
  { value: 'h2', label: 'Tiêu đề 2' },
  { value: 'h3', label: 'Tiêu đề 3' },
  { value: 'p', label: 'Đoạn' },
  { value: 'ul', label: 'Danh sách •' },
  { value: 'ol', label: 'Danh sách 1.' },
];
const MEDIA_LABEL: Record<MediaKind, string> = { image: 'Ảnh', video: 'Video', audio: 'Audio' };

/** Chữ của khối khi sửa: danh sách là các dòng. */
const blockText = (b: DocBlock) => (b.t === 'fig' ? '' : isList(b) ? listToLines(b.items) : b.html);
/** Đổi kiểu khối, giữ nội dung. */
function retype(b: DocBlock, t: string): DocBlock {
  if (b.t === 'fig') return b;
  const text = blockText(b);
  if (t === 'ul' || t === 'ol')
    return { t, items: linesToList(text).length ? linesToList(text) : [''] };
  return { t: t as 'h1' | 'h2' | 'h3' | 'p', html: text };
}
/** Thêm đoạn trống để gõ khi trang trống hoặc cuối trang là media. */
function withTail(b: DocBlock[]): DocBlock[] {
  return !b.length || b[b.length - 1].t === 'fig' ? [...b, { t: 'p', html: '' }] : b;
}
/** Khối chữ từ chữ đang gõ trong vùng sửa. */
const withText = (b: DocBlock, v: string): DocBlock =>
  b.t === 'fig' ? b : isList(b) ? { t: b.t, items: linesToList(v) } : { t: b.t, html: v };

export function NoteSection({ o }: { o: Obj }) {
  const course = useEditor((s) => s.course)!;
  const theme = course.theme;
  const note = (o.config?.note ?? {}) as NoteData;
  // Trang luôn có chỗ gõ: trang trống có một đoạn trống, cuối trang là media thì có thêm một đoạn
  // trống sau nó (chỉ lưu khi có chữ).
  const blocks = withTail(parseDoc(note.body));
  const docRef = useRef<HTMLOListElement>(null);
  /** Khối đang gõ (cho ô "Kiểu khối") và chỗ con trỏ lần cuối (chèn media tại đó). */
  const [cur, setCur] = useState<number | null>(null);
  const caret = useRef<DocCaret | null>(null);
  /** Sau khi ngắt / gộp: đặt con trỏ vào khối `i` (đầu hoặc cuối). */
  const [focusAt, setFocusAt] = useState<{ i: number; end: boolean } | null>(null);
  const skipBlur = useRef(false);

  /** Nội dung đang lưu (đọc lại từ store để không dùng bản cũ khi nhiều thao tác nối nhau). */
  const fresh = (): DocBlock[] => {
    const x = store.layer.objects.find((y) => y.id === o.id);
    return withTail(parseDoc(((x?.config?.note ?? {}) as NoteData).body));
  };
  const saveNote = (patch: Partial<NoteData>) => {
    const x = store.layer.objects.find((y) => y.id === o.id);
    setConfig(o.id, { note: { ...((x?.config?.note ?? note) as NoteData), ...patch } });
  };
  /** Lưu. `trim`: bỏ các đoạn trống ở cuối trang (khi rời trang; lúc đang gõ thì giữ). */
  const save = (next: DocBlock[], trim = false) => {
    const out = [...next];
    const emptyP = (b: DocBlock | undefined) => !!b && b.t === 'p' && !plainText(b.html).trim();
    if (trim) while (emptyP(out[out.length - 1])) out.pop();
    else if (out.length === 1 && emptyP(out[0])) out.pop();
    const body = serializeDoc(out);
    if (body !== String(note.body ?? '')) saveNote({ body });
  };

  useEffect(() => {
    if (!focusAt) return;
    skipBlur.current = false;
    const el = docRef.current?.querySelector<HTMLElement>(`[data-block="${focusAt.i}"]`);
    if (!el) return;
    el.focus();
    const r = document.createRange();
    r.selectNodeContents(el);
    r.collapse(!focusAt.end);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(r);
  }, [focusAt]);

  const blockEl = (i: number) =>
    docRef.current?.querySelector<HTMLElement>(`[data-block="${i}"]`) ?? null;
  /** Ghi lại chỗ con trỏ trong khối chữ `i` (trước khi tiêu điểm rời trang). */
  const keepCaret = (i: number) => {
    const el = blockEl(i);
    const at = el && caretSplit(el, store.course.theme);
    caret.current = at ? { i, before: at.before, after: at.after } : { i };
  };

  const move = (i: number, d: -1 | 1) => {
    const b = fresh();
    const j = i + d;
    if (j < 0 || j >= b.length) return;
    [b[i], b[j]] = [b[j], b[i]];
    save(b);
  };
  const removeFig = async (i: number) => {
    const b = fresh()[i];
    if (!b || b.t !== 'fig') return;
    const r = await confirmDialog({
      title: `Xóa ${MEDIA_LABEL[b.kind].toLowerCase()} khỏi Note?`,
      body: 'Hoàn tác được bằng Ctrl Z. Tệp vẫn còn trong thư viện của course.',
      confirmLabel: 'Xóa',
      danger: true,
    });
    if (r.ok) save(fresh().filter((_, j) => j !== i));
  };
  /** Tải tệp vào thư viện rồi chèn khối media tại con trỏ (một bước hoàn tác). */
  const addMedia = (f: File, kind: MediaKind) => {
    const at = caret.current;
    attachAsset(f, kind, `Thêm ${MEDIA_LABEL[kind].toLowerCase()} vào Note`, o.id, (d, ref) => {
      const c = (d.config?.note ?? {}) as NoteData;
      const body = serializeDoc(insertAtCaret(parseDoc(c.body), at, { t: 'fig', kind, src: ref }));
      d.config = { ...d.config, note: { ...c, body } };
    });
  };
  const addVideoLink = async () => {
    const at = caret.current;
    const r = await confirmDialog({
      title: 'Thêm video bằng link',
      input: { label: 'Link video', value: '', placeholder: 'https://… (kể cả YouTube)' },
      confirmLabel: 'Thêm',
    });
    const url = r.value.trim();
    if (r.ok && url) save(insertAtCaret(fresh(), at, { t: 'fig', kind: 'video', src: url }));
  };
  /** Nút định dạng: không lấy tiêu điểm của trang (giữ chữ đang bôi). */
  const keepDown = (e: React.MouseEvent) => e.preventDefault();
  /** Nút chèn media: ghi chỗ con trỏ rồi mới mở hộp chọn tệp. */
  const keepForMedia = () => {
    if (cur !== null && blocks[cur]?.t !== 'fig') keepCaret(cur);
  };
  const curBlock = cur !== null ? blocks[cur] : undefined;

  return (
    <div className="pn-note-ed" data-testid="note-editor">
      <Row label="Tiêu đề">
        <TextField
          label="Tiêu đề Note"
          value={String(note.title ?? '')}
          onChange={(v) => saveNote({ title: v })}
        />
      </Row>
      <Row label="Mở ở">
        <Segmented
          label="Mở Note ở"
          value={note.view === 'full' ? 'full' : 'popup'}
          options={[
            { value: 'popup', label: 'Khung 3:4' },
            { value: 'full', label: 'Toàn màn hình' },
          ]}
          onChange={(v) => saveNote({ view: v })}
        />
      </Row>
      <h4 className="pn-subhead">Nội dung</h4>
      <div className="pn-note-doc">
        <div className="pn-note-doc__bar" role="toolbar" aria-label="Định dạng chữ của Note">
          <select
            className="ui-input pn-note-doc__kind"
            aria-label="Kiểu khối"
            title="Kiểu của khối đang gõ"
            disabled={!curBlock || curBlock.t === 'fig'}
            value={curBlock && curBlock.t !== 'fig' ? curBlock.t : 'p'}
            onChange={(e) => {
              if (cur === null) return;
              const b = fresh();
              const el = blockEl(cur);
              const x = b[cur] ?? blocks[cur];
              if (!x || x.t === 'fig') return;
              // Chữ đang gõ (chưa lưu) đi theo khối khi đổi kiểu.
              const typed = el ? withText(x, contentFromDom(el, store.course.theme)) : x;
              skipBlur.current = true;
              const next = [...b];
              next[cur] = retype(typed, e.target.value);
              save(next);
              setFocusAt({ i: cur, end: true });
            }}
          >
            {KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="ui-btn ui-btn--line pn-toggle"
            aria-label="Đậm"
            title="Đậm"
            onMouseDown={keepDown}
            onClick={() => applyInline({ kind: 'bold' })}
          >
            B
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line pn-toggle"
            aria-label="Nghiêng"
            title="Nghiêng"
            onMouseDown={keepDown}
            onClick={() => applyInline({ kind: 'italic' })}
          >
            I
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line pn-toggle"
            aria-label="Gạch chân"
            title="Gạch chân"
            onMouseDown={keepDown}
            onClick={() => applyInline({ kind: 'underline' })}
          >
            U
          </button>
          <span
            className="pn-note-doc__colors"
            role="group"
            aria-label="Màu chữ"
            data-lecture="swatches"
          >
            {NOTE_COLORS.filter((k) => store.course.theme.tokens.color[k]).map((k) => (
              <button
                key={k}
                type="button"
                className="pn-note-doc__sw"
                aria-label={`Màu chữ ${k}`}
                title={`Màu chữ: ${k}`}
                style={{ background: String(store.course.theme.tokens.color[k]) }}
                onMouseDown={keepDown}
                onClick={() =>
                  applyInline({ kind: 'color', value: String(store.course.theme.tokens.color[k]) })
                }
              />
            ))}
          </span>
        </div>
        <div className="pn-note-doc__ins" role="group" aria-label="Chèn vào Note tại con trỏ">
          <FileButton
            label="+ Ảnh"
            accept="image/*"
            testId="note-add-image"
            className="ui-btn ui-btn--line"
            onMouseDown={keepForMedia}
            onFile={(f) => addMedia(f, 'image')}
          />
          <FileButton
            label="+ Video"
            accept="video/*"
            testId="note-add-video"
            className="ui-btn ui-btn--line"
            onMouseDown={keepForMedia}
            onFile={(f) => addMedia(f, 'video')}
          />
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onMouseDown={keepForMedia}
            onClick={() => void addVideoLink()}
          >
            + Link video
          </button>
          <FileButton
            label="+ Audio"
            accept="audio/*"
            testId="note-add-audio"
            className="ui-btn ui-btn--line"
            onMouseDown={keepForMedia}
            onFile={(f) => addMedia(f, 'audio')}
          />
        </div>
        <ol className="pn-note-doc__page" data-testid="note-blocks" ref={docRef}>
          {blocks.map((b, i) =>
            b.t === 'fig' ? (
              <li
                key={`f${i}:${b.src}`}
                className="pn-note-doc__fig"
                data-kind={b.kind}
                data-current={cur === i ? '1' : undefined}
                onMouseDown={() => {
                  setCur(i);
                  caret.current = { i };
                }}
              >
                {b.kind === 'image' && assetSrc(course, b.src) ? (
                  <img src={assetSrc(course, b.src)!} alt="" className="pn-note-doc__img" />
                ) : (
                  <span className="pn-note-doc__chip">{MEDIA_LABEL[b.kind]}</span>
                )}
                <span className="pn-static pn-note-doc__name">{assetName(b.src)}</span>
                <span className="pn-note-doc__tools">
                  <IconButton
                    icon="up"
                    label={`Đưa khối ${i + 1} lên`}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  />
                  <IconButton
                    icon="down"
                    label={`Đưa khối ${i + 1} xuống`}
                    disabled={i === blocks.length - 1}
                    onClick={() => move(i, 1)}
                  />
                  <IconButton
                    icon="close"
                    label={`Xóa khối ${i + 1}`}
                    onClick={() => void removeFig(i)}
                  />
                </span>
              </li>
            ) : (
              <li key={`t${i}:${b.t}:${blockText(b)}`} className="pn-note-doc__row">
                <div
                  className="pn-note-doc__text"
                  data-kind={b.t}
                  data-block={i}
                  data-empty={!plainText(blockText(b)).trim() ? '1' : undefined}
                  data-placeholder={
                    i === blocks.length - 1 && !blockText(b)
                      ? i === 0
                        ? 'Viết nội dung Note…'
                        : 'Viết tiếp…'
                      : undefined
                  }
                  role="textbox"
                  aria-multiline="true"
                  aria-label={`Khối ${i + 1}`}
                  contentEditable
                  suppressContentEditableWarning
                  onFocus={() => setCur(i)}
                  onKeyUp={() => keepCaret(i)}
                  onMouseUp={() => keepCaret(i)}
                  onKeyDown={(e) => {
                    const el = e.currentTarget;
                    if (e.key === 'Enter' && !e.shiftKey && !isList(b)) {
                      // Enter: ngắt khối tại con trỏ, phần sau thành đoạn mới.
                      e.preventDefault();
                      const at = caretSplit(el, store.course.theme);
                      if (!at) return;
                      skipBlur.current = true;
                      save(splitBlock(fresh(), i, at.before, at.after));
                      setFocusAt({ i: i + 1, end: false });
                    } else if (e.key === 'Enter' && isList(b)) {
                      // Danh sách: Enter là mục mới (dòng mới trong khối).
                      e.preventDefault();
                      document.execCommand('insertLineBreak');
                    } else if (e.key === 'Backspace' && i > 0) {
                      const at = caretSplit(el, store.course.theme);
                      if (!at?.atStart) return;
                      const merged = mergeBack(fresh(), i, contentFromDom(el, store.course.theme));
                      if (!merged) return;
                      e.preventDefault();
                      skipBlur.current = true;
                      save(merged);
                      setFocusAt({ i: i - 1, end: true });
                    }
                  }}
                  onBlur={(e) => {
                    keepCaret(i);
                    if (skipBlur.current) return;
                    // Rời trang (không sang khối khác) thì bỏ các đoạn trống ở cuối.
                    const leaving = !docRef.current?.contains(e.relatedTarget as Node | null);
                    const v = contentFromDom(e.currentTarget, store.course.theme);
                    if (v === blockText(b)) {
                      if (leaving) save(fresh(), true);
                      return;
                    }
                    const next = fresh();
                    if (!next[i]) return;
                    next[i] = withText(next[i], v);
                    save(next, leaving);
                  }}
                >
                  <RichText content={blockText(b)} theme={theme} />
                </div>
              </li>
            ),
          )}
        </ol>
      </div>
      <p className="pn-note">
        Enter: đoạn mới. Backspace ở đầu đoạn: nối với đoạn trên. Ảnh / video / audio chèn tại chỗ
        con trỏ.
      </p>
    </div>
  );
}
