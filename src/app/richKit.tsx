// Phần dùng chung của hai ô soạn "Nội dung buổi học" (`ContentEditor`) và Lesson Plan (`PlanEditor`), bản phác
// `docs/ban-phac/mo-13a/soan-thao-toan-khung-anh.html`: menu `@` (học sinh, giáo viên, ngày, bài giảng), thẻ chip,
// nút toàn khung, khung ảnh (vừa ngang, kéo, thu phóng, chỉnh tâm, đổi chiều cao).
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { cleanHtml } from '../core/richText';
import { Icon } from '../ui/Icon';
import { foldName, type Person } from './MentionArea';
import { Avatar } from './OpsKit';

export interface LessonOption {
  key: string;
  code: string;
  name: string;
  curriculum: string;
}

/* ---------- Thẻ chip và menu @ ---------- */

export type AtItem =
  | { kind: 'student' | 'teacher'; key: string; person: Person }
  | { kind: 'date'; key: 'date' }
  | { kind: 'lesson'; key: string; lesson: LessonOption };

export interface AtSource {
  roster?: Person[];
  teachers?: Person[];
  lessons?: LessonOption[];
}

/** Mục của menu `@` khớp chữ đã gõ: ngày trước, rồi học sinh, giáo viên, bài giảng. */
export function atItems(query: string, src: AtSource): AtItem[] {
  const n = foldName(query.trim());
  const out: AtItem[] = [];
  if (!n || 'date'.startsWith(n) || 'ngay'.startsWith(n)) out.push({ kind: 'date', key: 'date' });
  const pick = (list: Person[] | undefined, kind: 'student' | 'teacher') =>
    (list ?? [])
      .filter((p) => !n || foldName(p.name).includes(n))
      .slice(0, 6)
      .forEach((p) => out.push({ kind, key: `${kind}:${p.id}`, person: p }));
  pick(src.roster, 'student');
  pick(src.teachers, 'teacher');
  (src.lessons ?? [])
    .filter((o) => !n || foldName(`${o.code} ${o.name}`).includes(n))
    .slice(0, 8)
    .forEach((o) => out.push({ kind: 'lesson', key: `lesson:${o.key}`, lesson: o }));
  return out;
}

/** Chữ sau dấu `@` ngay trước con trỏ; `null` khi không đang gõ `@`. */
export function readAt(range: Range | null, max = 40): string | null {
  const t = range?.startContainer;
  if (!range || t?.nodeType !== Node.TEXT_NODE) return null;
  const m = new RegExp(`@([^@]{0,${max}})$`).exec((t.textContent ?? '').slice(0, range.startOffset));
  return m ? m[1] : null;
}

/** Đoạn `@…` đang gõ (để cắt đi trước khi chèn); `null` nếu không có. */
export function atRange(range: Range | null): Range | null {
  if (!range || range.startContainer.nodeType !== Node.TEXT_NODE) return null;
  const at = (range.startContainer.textContent ?? '').slice(0, range.startOffset).lastIndexOf('@');
  if (at < 0) return null;
  const cut = range.cloneRange();
  cut.setStart(range.startContainer, at);
  return cut;
}

const two = (n: number) => String(n).padStart(2, '0');
/** Hôm nay theo giờ máy, dạng `YYYY-MM-DD`. */
export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};
/** `YYYY-MM-DD` thành `DD/MM/YYYY`. */
export const dayText = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}/${m}/${y}` : iso;
};

/** Hai chữ cái của avatar trong thẻ. */
const initials = (name: string) => {
  const p = name.replace(/^@/, '').trim().split(/\s+/);
  return (p.length > 1 ? p.at(-2)![0] + p.at(-1)![0] : (p[0] ?? '?').slice(0, 2)).toUpperCase();
};
/** Gắn avatar (chữ cái đầu) cho các thẻ tên trong ô. */
export const dress = (root: HTMLElement) =>
  root
    .querySelectorAll<HTMLElement>('.mention:not(.mention--d)')
    .forEach((m) => m.setAttribute('data-initials', initials(m.textContent ?? '')));

/** Thẻ chip của một mục `@` (không gồm bài giảng). */
export function chipOf(it: AtItem): HTMLElement | null {
  const c = document.createElement('span');
  c.contentEditable = 'false';
  if (it.kind === 'student') {
    c.className = 'mention';
    c.dataset.student = it.person.id;
    c.textContent = it.person.name;
  } else if (it.kind === 'teacher') {
    c.className = 'mention mention--t';
    c.dataset.teacher = it.person.id;
    c.textContent = it.person.name;
  } else if (it.kind === 'date') {
    const iso = todayIso();
    c.className = 'mention mention--d';
    c.dataset.date = iso;
    c.textContent = dayText(iso);
  } else return null;
  return c;
}

/** Đoạn HTML chèn khi chọn một bài giảng: tiêu đề bài rồi phần của ô (Nội dung hoặc Lesson Plan). */
export function lessonFragment(o: LessonOption, html: string | null): DocumentFragment {
  const wrap = document.createElement('div');
  wrap.innerHTML = cleanHtml(
    `<h2>${o.code ? `${o.code} · ` : ''}${o.name.replace(/</g, '&lt;')}</h2>${html ?? ''}`,
  );
  const frag = document.createDocumentFragment();
  frag.append(...wrap.childNodes);
  return frag;
}

export function AtList({ items, onPick }: { items: AtItem[]; onPick: (it: AtItem) => void }) {
  return (
    <ul className="mention-list" data-testid="mention-list">
      {items.map((it) => (
        <li key={it.key}>
          <button
            type="button"
            data-testid={`at-${it.kind}`}
            // Giữ con trỏ trong ô đang gõ.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(it)}
          >
            {it.kind === 'date' ? (
              <>
                <span className="mention-ico" aria-hidden="true" />
                Ngày <span className="acc-muted">mặc định hôm nay, bấm thẻ để đổi</span>
              </>
            ) : it.kind === 'lesson' ? (
              <>
                <span className="gt-node__code">{it.lesson.code}</span>
                {it.lesson.name} <span className="acc-muted">{it.lesson.curriculum}</span>
              </>
            ) : (
              <>
                <Avatar name={it.person.name} size={24} />
                {it.person.name}
                {it.kind === 'teacher' && <span className="acc-muted">giáo viên</span>}
              </>
            )}
          </button>
        </li>
      ))}
      {!items.length && <li className="acc-muted">Không có mục khớp.</li>}
    </ul>
  );
}

/** Đặt ngày cho thẻ ngày. */
function setDay(chip: HTMLElement, iso: string) {
  chip.dataset.date = iso;
  chip.textContent = dayText(iso);
}

/** Ô chọn ngày nổi cạnh thẻ ngày đang bấm; đổi ngày thì cập nhật thẻ. */
export function DatePop({
  chip,
  onDone,
}: {
  chip: HTMLElement;
  onDone: (changed: boolean) => void;
}) {
  const r = chip.getBoundingClientRect();
  return (
    <input
      type="date"
      className="ui-input rich-datepop"
      data-testid="rich-date-input"
      autoFocus
      aria-label="Chọn ngày"
      style={{ top: r.bottom + 4, left: Math.max(8, r.left) }}
      defaultValue={chip.dataset.date}
      onChange={(e) => {
        const v = e.target.value;
        if (!v) return;
        setDay(chip, v);
        onDone(true);
      }}
      onBlur={() => onDone(false)}
      onKeyDown={(e) => {
        if (e.key === 'Escape' || e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          onDone(false);
        }
      }}
    />
  );
}

/* ---------- Toàn khung ---------- */

/** Đặt hay trả vị trí của ô soạn: phủ kín hộp chứa (thân hộp chi tiết) hoặc cả màn khi không có hộp. */
function place(el: HTMLElement, on: boolean) {
  if (!on) {
    el.style.cssText = '';
    return;
  }
  const r = el.closest<HTMLElement>('.ops-drawer__panel')?.getBoundingClientRect();
  el.style.top = `${r ? r.top : 8}px`;
  el.style.left = `${r ? r.left : 8}px`;
  el.style.width = `${r ? r.width : innerWidth - 16}px`;
  el.style.height = `${r ? r.height : innerHeight - 16}px`;
}

/**
 * Nút toàn khung: ô soạn (`root`) phủ kín hộp chứa nó (thân hộp chi tiết, hoặc cả màn khi không có hộp). Esc hoặc
 * bấm lại để thu về.
 */
export function useFull(root: RefObject<HTMLElement | null>) {
  const [full, setFull] = useState(false);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    place(el, full);
  }, [full, root]);
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Esc chỉ thu ô về, không thoát cả trang buổi.
      e.preventDefault();
      e.stopPropagation();
      setFull(false);
    };
    addEventListener('keydown', onKey, true);
    return () => removeEventListener('keydown', onKey, true);
  }, [full]);
  return [full, setFull] as const;
}

export function FullTool({ full, onToggle }: { full: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="rich-tool rich-tool--end"
      aria-label={full ? 'Thu nhỏ' : 'Toàn khung'}
      title={full ? 'Thu nhỏ (Esc)' : 'Toàn khung'}
      aria-pressed={full}
      data-testid="rich-full"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onToggle}
    >
      <Icon name="fullscreen" />
    </button>
  );
}

/* ---------- Khung ảnh ---------- */

export interface Frame {
  h: number;
  z: number;
  x: number;
  y: number;
}
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Khung ảnh của một thẻ `.pimg`. */
export const frameOf = (el: HTMLElement): Frame => ({
  h: Number(el.dataset.h) || 280,
  z: Number(el.dataset.z) || 100,
  x: Number(el.dataset.x ?? 50),
  y: Number(el.dataset.y ?? 50),
});

/** Ghi khung vào thẻ (thuộc tính dữ liệu và biến kiểu); `cleanHtml` dựng lại y hệt khi lưu. */
export function setFrame(el: HTMLElement, f: Frame) {
  const h = clamp(Math.round(f.h), 80, 900);
  const z = clamp(Math.round(f.z), 100, 400);
  const x = clamp(Math.round(f.x), 0, 100);
  const y = clamp(Math.round(f.y), 0, 100);
  el.dataset.h = String(h);
  el.dataset.z = String(z);
  el.dataset.x = String(x);
  el.dataset.y = String(y);
  el.style.height = '';
  el.setAttribute('style', `--h:${h}px;--s:${z / 100};--x:${x}%;--y:${y}%`);
}

/** Dựng thẻ khung chứa ảnh (khung mặc định: vừa ngang, cao 280). */
export function frameOfImage(img: HTMLImageElement): HTMLElement {
  const f = document.createElement('span');
  f.className = 'pimg';
  f.dataset.frame = '1';
  f.contentEditable = 'false';
  setFrame(f, { h: 280, z: 100, x: 50, y: 50 });
  f.append(img);
  return f;
}

/** Ảnh lẻ trong ô (nội dung cũ) thì cho vào khung mặc định. */
export function frameAll(root: HTMLElement) {
  root.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
    if (!img.closest('.pimg')) img.replaceWith(frameOfImage(img));
  });
}

/**
 * Thanh chỉnh khung ảnh hiện dưới khung đang chọn: Vừa ngang, −/+, Giữa, Đặt lại. Kéo ảnh trong khung để dời tâm,
 * kéo góc phải dưới để đổi chiều cao (xử lý ở ô soạn qua `useFrameDrag`).
 */
export function FrameBar({
  frame,
  onChange,
}: {
  frame: HTMLElement;
  onChange: (f: Frame) => void;
}) {
  const f = frameOf(frame);
  const r = frame.getBoundingClientRect();
  const btn = (label: string, act: () => void, on = false) => (
    <button
      type="button"
      className={on ? 'is-on' : undefined}
      onMouseDown={(e) => e.preventDefault()}
      onClick={act}
    >
      {label}
    </button>
  );
  return (
    <div
      className="rich-framebar"
      role="toolbar"
      aria-label="Chỉnh khung ảnh"
      data-testid="rich-framebar"
      style={{ top: Math.max(8, r.bottom - 40), left: r.left + r.width / 2 }}
    >
      {btn('Vừa ngang', () => onChange({ ...f, z: 100 }), f.z === 100)}
      {btn('−', () => onChange({ ...f, z: f.z - 20 }))}
      <span data-testid="rich-frame-zoom">{f.z}%</span>
      {btn('+', () => onChange({ ...f, z: f.z + 20 }))}
      {btn('Giữa', () => onChange({ ...f, x: 50, y: 50 }))}
      {btn('Đặt lại', () => onChange({ h: 280, z: 100, x: 50, y: 50 }))}
    </div>
  );
}

/**
 * Cử chỉ trên khung ảnh trong ô soạn: bấm chọn khung; kéo ảnh dời tâm; thả sau khi kéo góc (CSS `resize`) thì ghi
 * chiều cao mới. Trả `[khung đang chọn, đặt lại, sự kiện cho ô]`.
 */
export function useFrames(box: RefObject<HTMLElement | null>, flush: () => void) {
  const [sel, setSel] = useState<HTMLElement | null>(null);
  const [, bump] = useState(0);
  const drag = useRef<{ el: HTMLElement; x: number; y: number; f: Frame } | null>(null);
  const mark = (el: HTMLElement | null) => {
    box.current?.querySelectorAll('.pimg.is-sel').forEach((n) => n.classList.remove('is-sel'));
    el?.classList.add('is-sel');
    setSel(el);
  };
  // Cuộn hay đổi cỡ thì thanh chỉnh theo khung.
  useEffect(() => {
    if (!sel) return;
    const again = () => bump((n) => n + 1);
    addEventListener('scroll', again, true);
    addEventListener('resize', again);
    return () => {
      removeEventListener('scroll', again, true);
      removeEventListener('resize', again);
    };
  }, [sel]);
  const change = (f: Frame) => {
    if (!sel) return;
    setFrame(sel, f);
    bump((n) => n + 1);
    flush();
  };
  const events = {
    onPointerDown: (e: React.PointerEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('.pimg');
      if (!el || !box.current?.contains(el)) return mark(null);
      mark(el);
      // Góc phải dưới dành cho tay kéo đổi chiều cao.
      const r = el.getBoundingClientRect();
      if (e.clientX > r.right - 18 && e.clientY > r.bottom - 18) return;
      drag.current = { el, x: e.clientX, y: e.clientY, f: frameOf(el) };
      el.setPointerCapture?.(e.pointerId);
      e.preventDefault();
    },
    onPointerMove: (e: React.PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const r = d.el.getBoundingClientRect();
      // Kéo ảnh sang phải thì tâm dời sang trái, đúng chiều tay.
      const k = 100 / Math.max(1, d.f.z / 100);
      setFrame(d.el, {
        ...d.f,
        x: d.f.x - ((e.clientX - d.x) / r.width) * k,
        y: d.f.y - ((e.clientY - d.y) / r.height) * k,
      });
      bump((n) => n + 1);
    },
    onPointerUp: (e: React.PointerEvent) => {
      const d = drag.current;
      drag.current = null;
      const el = d?.el ?? (e.target as HTMLElement).closest<HTMLElement>('.pimg');
      if (!el) return;
      // Kéo góc bằng tay (CSS `resize`) để lại chiều cao trên kiểu của thẻ.
      const px = parseFloat(el.style.height);
      if (px && Math.round(px) !== frameOf(el).h) setFrame(el, { ...frameOf(el), h: px });
      flush();
      bump((n) => n + 1);
    },
  };
  return { sel, mark, change, events };
}
