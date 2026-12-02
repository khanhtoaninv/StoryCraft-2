// Nhận ảnh từ ngoài vào mọi ô chọn tệp (thả tệp từ máy, hoặc Ctrl V ảnh trong bảng tạm).
// Không sửa từng ô: tìm ô `<input type="file">` gần nhất quanh chỗ thả / chỗ con trỏ đang rê / ô đang chọn, gán tệp
// vào ô rồi phát sự kiện `change`, nên mọi ô giữ đúng logic gắn tệp của mình. Ô không muốn nhận: đặt `data-intake="off"`.
// Ô đã tự xử lý thả (Stage, Reading, Map Tour, hộp thêm HTML) gọi preventDefault trước nên không bị can thiệp.
import { toast } from '../ui/overlay';
import { cancelPendingPaste } from './shortcuts';

/** Số tầng cha tối đa khi tìm ô tệp quanh một điểm (đủ cho nhóm ô + nhãn, không vươn ra cả trang). */
const DEPTH = 5;

/** Tệp có khớp thuộc tính `accept` (`image/*`, `.png`, `audio/mpeg`) không. */
export function matchAccept(f: { name: string; type: string }, accept: string): boolean {
  const toks = accept
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (!toks.length) return true;
  const name = f.name.toLowerCase();
  const type = (f.type || '').toLowerCase();
  return toks.some((t) =>
    t.startsWith('.')
      ? name.endsWith(t)
      : t.endsWith('/*')
        ? type.startsWith(t.slice(0, -1))
        : type === t,
  );
}

export interface Zone {
  box: HTMLElement;
  input: HTMLInputElement;
}

/** Ô nhận tệp quanh một phần tử: leo tối đa DEPTH tầng, lấy tầng đầu có đúng một ô hợp lệ. */
export function zoneOf(from: Element | null, files: { name: string; type: string }[]): Zone | null {
  if (from?.closest('[data-intake="off"]')) return null;
  let box = from instanceof HTMLElement ? from : (from?.parentElement ?? null);
  for (let i = 0; box && i < DEPTH && box !== document.body; i++, box = box.parentElement) {
    // Khối khai báo ô đích (`data-intake-to="<bộ chọn>"`) khi ô tệp nằm xa khối hiển thị (ví dụ ảnh bìa Audio).
    const to = box.dataset.intakeTo
      ? document.querySelector<HTMLInputElement>(box.dataset.intakeTo)
      : null;
    const found = [
      ...(to ? [to] : []),
      ...box.querySelectorAll<HTMLInputElement>('input[type="file"]'),
    ].filter(
      (el) =>
        !el.disabled &&
        el.dataset.intake !== 'off' &&
        files.length > 0 &&
        files.some((f) => matchAccept(f, el.accept)),
    );
    if (found.length === 1) return { box, input: found[0] };
    if (found.length > 1) return null; // mơ hồ: không đoán
  }
  return null;
}

/** Đưa tệp vào ô (nhiều tệp chỉ khi ô có `multiple`) rồi báo cho ô như người dùng vừa chọn. */
export function giveFiles(input: HTMLInputElement, files: File[]): void {
  const ok = files.filter((f) => matchAccept(f, input.accept));
  if (!ok.length) return;
  const dt = new DataTransfer();
  (input.multiple ? ok : ok.slice(0, 1)).forEach((f) => dt.items.add(f));
  input.files = dt.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

const hasFiles = (dt: DataTransfer | null) => !!dt && [...dt.types].includes('Files');
/** Tệp thả: `items` cho biết loại trước khi thả, `files` chỉ có lúc thả. */
const dragFiles = (dt: DataTransfer): { name: string; type: string }[] =>
  dt.files.length
    ? [...dt.files]
    : [...dt.items].filter((i) => i.kind === 'file').map((i) => ({ name: '', type: i.type }));

let lit: HTMLElement | null = null;
function light(box: HTMLElement | null) {
  if (lit === box) return;
  lit?.removeAttribute('data-intake-over');
  lit = box;
  lit?.setAttribute('data-intake-over', '');
}

function onDragOver(e: DragEvent) {
  if (e.defaultPrevented || !e.dataTransfer || !hasFiles(e.dataTransfer)) return light(null);
  const z = zoneOf(e.target as Element, dragFiles(e.dataTransfer));
  if (!z) return light(null);
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
  light(z.box);
}

function onLeave(e: DragEvent) {
  if (!e.relatedTarget) light(null);
}

function onDrop(e: DragEvent) {
  light(null);
  if (e.defaultPrevented || !e.dataTransfer || !hasFiles(e.dataTransfer)) return;
  const files = [...e.dataTransfer.files];
  const z = zoneOf(e.target as Element, files);
  if (!z) return;
  e.preventDefault();
  giveFiles(z.input, files);
}

/** Phần tử đang được trỏ tới (sâu nhất), rồi tới ô đang chọn. */
function aimed(): Element[] {
  const hov = [...document.querySelectorAll(':hover')].pop();
  const out: Element[] = [];
  if (hov) out.push(hov);
  const act = document.activeElement;
  if (act && act !== document.body && act !== hov) out.push(act);
  return out;
}

function onPaste(e: ClipboardEvent) {
  const t = e.target as HTMLElement | null;
  // Đang gõ chữ trong ô nhập: để ô đó tự dán (Reading, ghi chú có xử lý riêng).
  if (t?.isContentEditable || (t && ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return;
  if (e.defaultPrevented || t?.closest?.('[data-intake="off"]')) return;
  const files = [...(e.clipboardData?.files ?? [])];
  if (!files.length) return;
  for (const el of aimed()) {
    const z = zoneOf(el, files);
    if (!z) continue;
    e.preventDefault();
    e.stopImmediatePropagation();
    cancelPendingPaste();
    giveFiles(z.input, files);
    return;
  }
  // Có ảnh dán nhưng ô trỏ tới không nhận loại này: báo thay vì im lặng, khi con trỏ đang nằm trên ô tệp.
  const near = aimed().some((el) => zoneOf(el, [{ name: 'x.png', type: 'image/png' }]));
  if (near) toast('Ô này không nhận loại tệp đó.', 'error');
}

/** Gắn lắng nghe thả / dán ảnh cho cả app (gọi một lần ở gốc). */
export function installImageIntake(): () => void {
  window.addEventListener('dragover', onDragOver);
  window.addEventListener('dragleave', onLeave);
  window.addEventListener('drop', onDrop);
  window.addEventListener('paste', onPaste, true); // chặn trước dán toàn cục của màn thao tác
  return () => {
    window.removeEventListener('dragover', onDragOver);
    window.removeEventListener('dragleave', onLeave);
    window.removeEventListener('drop', onDrop);
    window.removeEventListener('paste', onPaste, true);
    light(null);
  };
}
