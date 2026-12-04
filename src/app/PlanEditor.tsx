// Trình soạn Lesson Plan (của buổi, hoặc của lesson trong cây Giáo trình): cùng thanh công cụ vuông với ô Nội dung
// buổi học (B, I, U, H1–H3, ¶, chữ màu) cộng danh sách, link, ảnh, audio, video (tải lên "Của lớp"; chỉ ở buổi) và
// nút toàn khung ở cuối. Ảnh nằm trong khung (vừa ngang, kéo, thu phóng, chỉnh tâm, đổi chiều cao). Gõ `@` chọn
// học sinh, giáo viên, ngày (thẻ chip) hoặc lesson (chèn Lesson Plan của lesson). Bản phác
// `docs/ban-phac/mo-13a/soan-thao-toan-khung-anh.html`. HTML lọc theo danh sách thẻ cho phép khi hiện và khi lưu
// (`richText`). Tự lưu khi rời ô.
import { useEffect, useRef, useState } from 'react';
import { cleanHtml, safeUrl } from '../core/richText';
import { Icon, type IconName } from '../ui/Icon';
import { confirmDialog, toast } from '../ui/overlay';
import { uploadClassFile } from './classUpload';
import type { Person } from './MentionArea';
import {
  AtList,
  atItems,
  atRange,
  chipOf,
  DatePop,
  dress,
  FrameBar,
  frameOfImage,
  FullTool,
  lessonFragment,
  readAt,
  useFrames,
  useFull,
  type AtItem,
  type LessonOption,
} from './richKit';

/** Năm màu chữ (`data-c` 1–5), xem `ops.css` `.rich-box [data-c]`. */
const COLORS = [
  ['1', 'Xanh'],
  ['2', 'Đỏ'],
  ['3', 'Xanh lá'],
  ['4', 'Cam'],
  ['5', 'Tím'],
] as const;

function Tool({
  label,
  icon,
  text,
  act,
}: {
  label: string;
  icon?: IconName;
  text?: React.ReactNode;
  act: () => void;
}) {
  return (
    <button
      type="button"
      className="rich-tool"
      aria-label={label}
      title={label}
      // Giữ vùng chữ đang bôi đen trong ô soạn.
      onMouseDown={(e) => e.preventDefault()}
      onClick={act}
    >
      {icon ? <Icon name={icon} /> : text}
    </button>
  );
}

export function PlanEditor({
  sid,
  cid,
  value,
  editable,
  roster = [],
  teachers = [],
  options = [],
  fetchPlan,
  onSave,
}: {
  /** Thiếu `sid` hoặc `cid` (lesson trong cây Giáo trình): không có ảnh, audio, video tải lên. */
  sid?: string;
  cid?: string;
  value: string;
  editable: boolean;
  /** Học sinh, giáo viên của lớp, lesson của giáo trình lớp, để gõ `@` chọn (trống: không có loại đó). */
  roster?: Person[];
  teachers?: Person[];
  options?: LessonOption[];
  /** Lấy Lesson Plan (HTML) của lesson đã chọn; `null` khi không lấy được. */
  fetchPlan?: (o: LessonOption) => Promise<string | null>;
  onSave: (html: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [full, setFull] = useFull(root);
  const [dateChip, setDateChip] = useState<HTMLElement | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const range = useRef<Range | null>(null);
  const saved = useRef(cleanHtml(value));
  const save = useRef(onSave);
  const file = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [palette, setPalette] = useState(false);
  const canMedia = !!sid && !!cid;
  useEffect(() => {
    save.current = onSave;
  });
  const flush = (el: HTMLElement) => {
    const html = cleanHtml(el.innerHTML);
    if (html === saved.current) return;
    saved.current = html;
    save.current(html);
  };
  const frames = useFrames(box, () => box.current && flush(box.current));
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.innerHTML = saved.current;
    dress(el);
    // Đóng ngăn hay đổi tab khi con trỏ còn trong ô: vẫn lưu.
    return () => {
      if (editable) flush(el);
    };
    // Nội dung chỉ đặt một lần; sau đó ô tự giữ.
  }, [editable]);

  const remember = () => {
    const s = getSelection();
    if (s?.rangeCount && box.current?.contains(s.anchorNode)) range.current = s.getRangeAt(0);
  };
  const restore = () => {
    const el = box.current!;
    el.focus();
    const s = getSelection()!;
    s.removeAllRanges();
    if (range.current && el.contains(range.current.startContainer)) s.addRange(range.current);
    else {
      const r = document.createRange();
      r.selectNodeContents(el);
      r.collapse(false);
      s.addRange(r);
    }
    return s.getRangeAt(0);
  };
  const run = (command: string, arg?: string) => {
    restore();
    document.execCommand(command, false, arg);
    remember();
  };
  const paint = (c: string | null) => {
    const r = restore();
    setPalette(false);
    const el = box.current!;
    if (c === null) {
      // Bỏ màu: gỡ thẻ màu bao quanh con trỏ / vùng chọn.
      const from = r.commonAncestorContainer;
      const node = from.nodeType === Node.TEXT_NODE ? from.parentElement : (from as HTMLElement);
      const span = node?.closest<HTMLElement>('[data-c]');
      if (span && el.contains(span)) span.replaceWith(...span.childNodes);
    } else if (r.collapsed) return toast('Bôi đen đoạn chữ cần tô màu.', 'warn');
    else {
      const span = document.createElement('span');
      span.dataset.c = c;
      span.append(r.extractContents());
      r.insertNode(span);
    }
    flush(el);
  };
  const link = async () => {
    remember();
    const keep = range.current?.cloneRange() ?? null;
    const d = await confirmDialog({
      title: 'Gắn link',
      body: 'Bôi đen chữ trước khi bấm để gắn link vào chữ đó.',
      input: { label: 'Địa chỉ (https://…)', value: '' },
      confirmLabel: 'Gắn link',
    });
    if (!d.ok) return;
    const url = safeUrl(d.value ?? '');
    if (!url) return toast('Link phải bắt đầu bằng http:// hoặc https://', 'warn');
    range.current = keep;
    const r = restore();
    if (r.collapsed) {
      const a = document.createElement('a');
      a.href = url;
      a.textContent = url;
      r.insertNode(a);
      r.setStartAfter(a);
    } else document.execCommand('createLink', false, url);
    flush(box.current!);
  };
  const insert = (node: Node) => {
    const r = restore();
    r.deleteContents();
    r.insertNode(node);
    r.setStartAfter(node);
    r.collapse(true);
    const s = getSelection()!;
    s.removeAllRanges();
    s.addRange(r);
    remember();
  };
  const upload = async (f: File) => {
    setBusy(true);
    try {
      if (!sid || !cid) return;
      const made = await uploadClassFile(sid, cid, f);
      const tag = f.type.startsWith('image/')
        ? 'img'
        : f.type.startsWith('audio/')
          ? 'audio'
          : f.type.startsWith('video/')
            ? 'video'
            : null;
      if (!tag) return toast('Chỉ chèn ảnh, audio, video.', 'warn');
      const el = document.createElement(tag);
      el.setAttribute('src', `/api/v1/schools/${sid}/classes/${cid}/files/${made.id}/raw`);
      if (tag === 'img') el.setAttribute('alt', f.name);
      else el.setAttribute('controls', '');
      // Ảnh vào khung mặc định (vừa ngang), chỉnh được ngay.
      insert(tag === 'img' ? frameOfImage(el as HTMLImageElement) : el);
      flush(box.current!);
    } catch (e) {
      toast(`Không chèn được: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(false);
    }
  };
  const media = (accept: string) => {
    remember();
    if (!file.current) return;
    file.current.accept = accept;
    file.current.click();
  };
  const onInput = () => {
    remember();
    setQuery(readAt(range.current));
  };
  const pick = async (it: AtItem) => {
    const cut = atRange(range.current);
    setQuery(null);
    if (!cut) return;
    if (it.kind !== 'lesson') {
      range.current = cut;
      const chip = chipOf(it);
      if (!chip) return;
      insert(chip);
      insert(document.createTextNode('\u00a0'));
      dress(box.current!);
      flush(box.current!);
      return;
    }
    const html = fetchPlan ? await fetchPlan(it.lesson) : null;
    if (!box.current) return;
    // Cắt đoạn "@tên" đã gõ rồi chèn tiêu đề lesson và Lesson Plan của nó (gõ lại thì chèn thêm một bộ).
    cut.deleteContents();
    cut.insertNode(lessonFragment(it.lesson, html));
    dress(box.current);
    flush(box.current);
  };
  /** Bấm thẻ ngày thì mở ô chọn ngày. */
  const onClick = (e: React.MouseEvent) => {
    const d = (e.target as HTMLElement).closest<HTMLElement>('.mention--d');
    if (d && editable && box.current?.contains(d)) setDateChip(d);
  };
  const items = atItems(query ?? '', { roster, teachers, lessons: options });

  return (
    <div className="plan" data-testid="plan">
      <span className="ops-field__label" id="plan-label">
        Lesson Plan
      </span>
      <div ref={root} className={full ? 'rich rich--full' : 'rich'}>
        {editable && (
          <div className="rich-tools" role="toolbar" aria-label="Định dạng Lesson Plan">
            <Tool label="Chữ đậm" act={() => run('bold')} text={<b>B</b>} />
            <Tool label="Chữ nghiêng" act={() => run('italic')} text={<i>I</i>} />
            <Tool label="Gạch chân" act={() => run('underline')} text={<u>U</u>} />
            <span className="rich-sep" aria-hidden="true" />
            <Tool label="Tiêu đề 1" text="H1" act={() => run('formatBlock', 'h1')} />
            <Tool label="Tiêu đề 2" text="H2" act={() => run('formatBlock', 'h2')} />
            <Tool label="Tiêu đề 3" text="H3" act={() => run('formatBlock', 'h3')} />
            <Tool label="Đoạn thường" text="¶" act={() => run('formatBlock', 'p')} />
            <span className="rich-sep" aria-hidden="true" />
            <span className="rich-colors">
              <Tool
                label="Màu chữ"
                act={() => setPalette((v) => !v)}
                text={<span className="rich-dot" data-c="1" />}
              />
              {palette && (
                <span className="rich-palette" role="menu">
                  {COLORS.map(([c, name]) => (
                    <button
                      key={c}
                      type="button"
                      role="menuitem"
                      className="rich-tool"
                      aria-label={name}
                      title={name}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => paint(c)}
                    >
                      <span className="rich-dot" data-c={c} />
                    </button>
                  ))}
                  <button
                    type="button"
                    role="menuitem"
                    className="rich-tool"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => paint(null)}
                  >
                    Bỏ màu
                  </button>
                </span>
              )}
            </span>
            <span className="rich-sep" aria-hidden="true" />
            <Tool label="Danh sách chấm" text="•" act={() => run('insertUnorderedList')} />
            <Tool label="Danh sách số" text="1." act={() => run('insertOrderedList')} />
            <span className="rich-sep" aria-hidden="true" />
            <Tool label="Gắn link" icon="link" act={() => void link()} />
            {canMedia && (
              <>
                <Tool label="Chèn ảnh" icon="image" act={() => media('image/*')} />
                <Tool label="Chèn audio" icon="audio" act={() => media('audio/*')} />
                <Tool label="Chèn video" icon="video" act={() => media('video/*')} />
              </>
            )}
            {busy && <span className="acc-muted">Đang tải lên…</span>}
            <FullTool full={full} onToggle={() => setFull((v) => !v)} />
            <input
              ref={file}
              type="file"
              hidden
              data-testid="plan-file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void upload(f);
                e.target.value = '';
              }}
            />
          </div>
        )}
        <div
          ref={box}
          className="rich-box plan-box"
          role="textbox"
          aria-multiline="true"
          aria-labelledby="plan-label"
          aria-readonly={!editable}
          contentEditable={editable}
          suppressContentEditableWarning
          data-testid="plan-box"
          data-placeholder="Soạn các bước dạy; gõ @ để chèn học sinh, giáo viên, ngày hoặc Lesson Plan của bài"
          onInput={onInput}
          onClick={onClick}
          onKeyUp={remember}
          onMouseUp={remember}
          {...frames.events}
          onPaste={(e) => {
            e.preventDefault();
            document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
          }}
          onBlur={(e) => {
            remember();
            setPalette(false);
            setQuery(null);
            if (editable) flush(e.currentTarget);
          }}
        />
      </div>
      {query !== null && <AtList items={items} onPick={(it) => void pick(it)} />}
      {frames.sel && editable && <FrameBar frame={frames.sel} onChange={frames.change} />}
      {dateChip && (
        <DatePop
          chip={dateChip}
          onDone={(changed) => {
            if (changed && box.current) flush(box.current);
            else setDateChip(null);
          }}
        />
      )}
      <p className="acc-muted">Giáo viên và người dạy thay đọc được; không gửi phụ huynh.</p>
    </div>
  );
}
