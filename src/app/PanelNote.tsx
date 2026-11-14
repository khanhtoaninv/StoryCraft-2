// Mục "Note" của Icon Note trên Panel (SPEC §3): tiêu đề, "Mở ở", trình soạn kiểu blog
// (tiêu đề H1–H3, đoạn, danh sách, đậm / nghiêng / gạch chân, chèn ảnh / video / audio).
// Mọi thay đổi đi qua hàm chỉnh sửa trung tâm (setConfig / attachAsset).
import type { NoteData, Obj } from '../core/types';
import {
  isList,
  linesToList,
  listToLines,
  parseDoc,
  serializeDoc,
  type DocBlock,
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
import { applyInline, contentFromDom } from './richEdit';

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
/** Khối có nội dung (xóa thì hỏi). */
const hasContent = (b: DocBlock) => b.t === 'fig' || plainText(blockText(b)).trim() !== '';

export function NoteSection({ o }: { o: Obj }) {
  const course = useEditor((s) => s.course)!;
  const theme = course.theme;
  const note = (o.config?.note ?? {}) as NoteData;
  const blocks = parseDoc(note.body);
  const saveNote = (patch: Partial<NoteData>) => setConfig(o.id, { note: { ...note, ...patch } });
  const save = (next: DocBlock[]) => saveNote({ body: serializeDoc(next) });
  const replace = (i: number, b: DocBlock) => save(blocks.map((x, j) => (j === i ? b : x)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    [next[i], next[j]] = [next[j], next[i]];
    save(next);
  };
  const remove = async (i: number) => {
    const b = blocks[i];
    if (hasContent(b)) {
      const r = await confirmDialog({
        title:
          b.t === 'fig' ? `Xóa ${MEDIA_LABEL[b.kind].toLowerCase()} khỏi Note?` : 'Xóa khối này?',
        body: 'Hoàn tác được bằng Ctrl Z. Tệp vẫn còn trong thư viện của course.',
        confirmLabel: 'Xóa',
        danger: true,
      });
      if (!r.ok) return;
    }
    save(blocks.filter((_, j) => j !== i));
  };
  const add = (b: DocBlock) => save([...blocks, b]);
  /** Tải tệp vào thư viện rồi thêm khối media vào cuối Note (một bước hoàn tác). */
  const addMedia = (f: File, kind: MediaKind) =>
    attachAsset(f, kind, `Thêm ${MEDIA_LABEL[kind].toLowerCase()} vào Note`, o.id, (d, ref) => {
      const cur = (d.config?.note ?? {}) as NoteData;
      const body = serializeDoc([...parseDoc(cur.body), { t: 'fig', kind, src: ref }]);
      d.config = { ...d.config, note: { ...cur, body } };
    });
  const addVideoLink = async () => {
    const r = await confirmDialog({
      title: 'Thêm video bằng link',
      input: { label: 'Link video', value: '', placeholder: 'https://… (kể cả YouTube)' },
      confirmLabel: 'Thêm',
    });
    const url = r.value.trim();
    if (r.ok && url) add({ t: 'fig', kind: 'video', src: url });
  };
  /** Định dạng chữ đang bôi trong khối đang sửa; giữ tiêu điểm ở vùng chữ. */
  const fmt = (kind: 'bold' | 'italic' | 'underline') => ({
    onMouseDown: (e: React.MouseEvent) => e.preventDefault(),
    onClick: () => applyInline({ kind }),
  });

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
      <div className="pn-doc__fmt" role="toolbar" aria-label="Định dạng chữ của Note">
        <button
          type="button"
          className="ui-btn ui-btn--line pn-toggle"
          aria-label="Đậm"
          title="Đậm"
          {...fmt('bold')}
        >
          B
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line pn-toggle"
          aria-label="Nghiêng"
          title="Nghiêng"
          {...fmt('italic')}
        >
          I
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line pn-toggle"
          aria-label="Gạch chân"
          title="Gạch chân"
          {...fmt('underline')}
        >
          U
        </button>
      </div>
      <ol className="pn-doc" data-testid="note-blocks">
        {blocks.map((b, i) => (
          <li key={i} className="pn-doc__block" data-kind={b.t}>
            <div className="pn-doc__bar">
              {b.t === 'fig' ? (
                <span className="pn-static">{MEDIA_LABEL[b.kind]}</span>
              ) : (
                <select
                  className="ui-input pn-doc__kind"
                  aria-label={`Kiểu khối ${i + 1}`}
                  value={b.t}
                  onChange={(e) => replace(i, retype(b, e.target.value))}
                >
                  {KINDS.map((k) => (
                    <option key={k.value} value={k.value}>
                      {k.label}
                    </option>
                  ))}
                </select>
              )}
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
              <IconButton icon="close" label={`Xóa khối ${i + 1}`} onClick={() => void remove(i)} />
            </div>
            {b.t === 'fig' ? (
              <div className="pn-doc__media">
                {b.kind === 'image' && assetSrc(course, b.src) && (
                  <img src={assetSrc(course, b.src)!} alt="" className="pn-doc__thumb" />
                )}
                <span className="pn-static">{assetName(b.src)}</span>
              </div>
            ) : (
              <div
                key={`${i}:${b.t}:${blockText(b)}`}
                className="pn-doc__text"
                data-kind={b.t}
                role="textbox"
                aria-multiline="true"
                aria-label={`Khối ${i + 1}`}
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) => {
                  const v = contentFromDom(e.currentTarget, store.course.theme);
                  if (v === blockText(b)) return;
                  replace(i, isList(b) ? { t: b.t, items: linesToList(v) } : { t: b.t, html: v });
                }}
              >
                <RichText content={blockText(b)} theme={theme} />
              </div>
            )}
          </li>
        ))}
      </ol>
      {!blocks.length && <p className="pn-note">Chưa có nội dung. Thêm khối bên dưới.</p>}
      <div className="pn-doc__add" aria-label="Thêm khối vào Note">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          onClick={() => add({ t: 'p', html: '' })}
        >
          + Đoạn
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          onClick={() => add({ t: 'h2', html: '' })}
        >
          + Tiêu đề
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          onClick={() => add({ t: 'ul', items: [''] })}
        >
          + Danh sách
        </button>
      </div>
      <FileButton
        label="+ Ảnh"
        accept="image/*"
        testId="note-add-image"
        onFile={(f) => addMedia(f, 'image')}
      />
      <FileButton
        label="+ Video"
        accept="video/*"
        testId="note-add-video"
        onFile={(f) => addMedia(f, 'video')}
      />
      <button
        type="button"
        className="ui-btn ui-btn--line pn-wide"
        onClick={() => void addVideoLink()}
      >
        + Video bằng link…
      </button>
      <FileButton
        label="+ Audio"
        accept="audio/*"
        testId="note-add-audio"
        onFile={(f) => addMedia(f, 'audio')}
      />
    </div>
  );
}
