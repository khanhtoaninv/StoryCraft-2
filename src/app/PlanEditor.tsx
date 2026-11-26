// Trình soạn Lesson Plan của buổi: đậm, nghiêng, tiêu đề, danh sách, bôi màu, link, ảnh, audio, video (tải lên
// "Của lớp"), `@học sinh` (kèm avatar). HTML lọc theo danh sách thẻ cho phép khi hiện và khi lưu (`richText`).
// Tự lưu khi rời ô.
import { useEffect, useRef, useState } from 'react';
import { cleanHtml, safeUrl } from '../core/richText';
import { Icon, type IconName } from '../ui/Icon';
import { confirmDialog, toast } from '../ui/overlay';
import { uploadClassFile } from './classUpload';
import { MentionList, type Person } from './MentionArea';

/** Hai chữ cái của avatar trong thẻ nhắc tên. */
const initials = (name: string) => {
  const p = name.replace(/^@/, '').trim().split(/\s+/);
  return (p.length > 1 ? p.at(-2)![0] + p.at(-1)![0] : (p[0] ?? '?').slice(0, 2)).toUpperCase();
};
const dress = (root: HTMLElement) =>
  root
    .querySelectorAll<HTMLElement>('.mention')
    .forEach((m) => m.setAttribute('data-initials', initials(m.textContent ?? '')));

function Tool({
  label,
  icon,
  text,
  act,
}: {
  label: string;
  icon?: IconName;
  text?: string;
  act: () => void;
}) {
  return (
    <button
      type="button"
      className="ui-btn ui-btn--line plan-tool"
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
  roster,
  onSave,
}: {
  sid: string;
  cid: string;
  value: string;
  editable: boolean;
  roster: Person[];
  onSave: (html: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const range = useRef<Range | null>(null);
  const saved = useRef(cleanHtml(value));
  const save = useRef(onSave);
  const file = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    save.current = onSave;
  });
  const flush = (el: HTMLElement) => {
    const html = cleanHtml(el.innerHTML);
    if (html === saved.current) return;
    saved.current = html;
    save.current(html);
  };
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
  const highlight = () => {
    const r = restore();
    if (r.collapsed) return toast('Bôi đen đoạn chữ cần tô màu.', 'warn');
    const mark = document.createElement('mark');
    mark.append(r.extractContents());
    r.insertNode(mark);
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
      insert(el);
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
  const readMention = () => {
    remember();
    const r = range.current;
    const t = r?.startContainer;
    const m =
      t?.nodeType === Node.TEXT_NODE
        ? /@([^@]{0,30})$/.exec((t.textContent ?? '').slice(0, r!.startOffset))
        : null;
    setQuery(m ? m[1] : null);
  };
  const mention = (p: Person) => {
    const r = range.current;
    if (!r || r.startContainer.nodeType !== Node.TEXT_NODE) return;
    const at = (r.startContainer.textContent ?? '').slice(0, r.startOffset).lastIndexOf('@');
    if (at < 0) return;
    const cut = r.cloneRange();
    cut.setStart(r.startContainer, at);
    range.current = cut;
    const chip = document.createElement('span');
    chip.className = 'mention';
    chip.dataset.student = p.id;
    chip.contentEditable = 'false';
    chip.textContent = `@${p.name}`;
    insert(chip);
    insert(document.createTextNode('\u00a0'));
    dress(box.current!);
    setQuery(null);
  };

  return (
    <div className="plan" data-testid="plan">
      <span className="ops-field__label" id="plan-label">
        Lesson Plan
      </span>
      {editable && (
        <div className="plan-tools" role="toolbar" aria-label="Định dạng Lesson Plan">
          <Tool label="Chữ đậm" text="B" act={() => run('bold')} />
          <Tool label="Chữ nghiêng" text="I" act={() => run('italic')} />
          <Tool label="Tiêu đề" text="H" act={() => run('formatBlock', 'h3')} />
          <Tool label="Đoạn thường" text="¶" act={() => run('formatBlock', 'p')} />
          <Tool label="Danh sách chấm" text="•" act={() => run('insertUnorderedList')} />
          <Tool label="Danh sách số" text="1." act={() => run('insertOrderedList')} />
          <Tool label="Bôi màu" text="Bôi màu" act={highlight} />
          <Tool label="Gắn link" icon="link" act={() => void link()} />
          <Tool label="Chèn ảnh" icon="image" act={() => media('image/*')} />
          <Tool label="Chèn audio" icon="audio" act={() => media('audio/*')} />
          <Tool label="Chèn video" icon="video" act={() => media('video/*')} />
          {busy && <span className="acc-muted">Đang tải lên…</span>}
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
        className="ui-input plan-box"
        role="textbox"
        aria-multiline="true"
        aria-labelledby="plan-label"
        aria-readonly={!editable}
        contentEditable={editable}
        suppressContentEditableWarning
        data-testid="plan-box"
        data-placeholder="Soạn các bước dạy; gõ @ để nhắc tên học sinh"
        onInput={readMention}
        onKeyUp={remember}
        onMouseUp={remember}
        onPaste={(e) => {
          e.preventDefault();
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
        }}
        onBlur={(e) => {
          remember();
          setQuery(null);
          if (editable) flush(e.currentTarget);
        }}
      />
      {query !== null && <MentionList roster={roster} query={query} onPick={mention} />}
      <p className="acc-muted">Giáo viên và người dạy thay đọc được; không gửi phụ huynh.</p>
    </div>
  );
}
