// Bản đang sửa và bản đang dùng của tài nguyên (SPEC §11.8). Hàm thuần dùng chung cho app và máy chủ: loại đã
// chuyển sang cách lưu mới, kiểm bản đang sửa (nhận mục chưa đủ), danh sách tệp của một bản, tệp cũ giữ 24 giờ.
import { checkInteractive, readInteractive, type AudioInteractive, type Checked } from './audioKit';
import { checkStored, readStored, storedFiles, type StoredImage } from './imageSet';
import { readTour, tourFiles } from './mapTourKit';
import { pdfFiles, readPdf } from './pdfKit';
import { readReading, readingFiles } from './readingKit';
import { checkVideo, readVideo, type VideoInteractive } from './videoKit';

/** Loại tài nguyên đã lưu theo bản đang sửa (chuyển từng loại một). */
export const DRAFT_KINDS: ReadonlySet<string> = new Set([
  'audio',
  'video',
  'image',
  'link',
  'storyline',
]);
export const usesDraft = (kind: string) => DRAFT_KINDS.has(kind);
/** Loại bấm thẻ ở Thư viện là vào màn xem chung (có panel Thông tin · Chia sẻ · Nơi dùng). Gồm loại đã lưu theo bản
 *  đang sửa và loại còn lưu cách cũ (Reading, PDF, Map tour, Bài app): màn sửa của chúng không đổi. */
export const VIEW_KINDS: ReadonlySet<string> = new Set([
  ...DRAFT_KINDS,
  'reading',
  'pdf',
  'maptour',
  'course',
]);
export const usesView = (kind: string) => VIEW_KINDS.has(kind);
/** Loại không có tệp chính hay phần tương tác: bản đang sửa chỉ gồm tên, địa chỉ (`url`) và gói tệp (`pack`). */
export const isWebKind = (kind: string) => kind === 'link' || kind === 'storyline';

/** Địa chỉ trang web hợp lệ (Link, HTML nguồn link). */
export const isWebUrl = (u: string) => /^https?:\/\/[^\s]+$/i.test(u.trim());

/** Kiểm bản đang sửa của một loại: đúng dạng, đúng cỡ; mục chưa đủ (câu hỏi thiếu đáp án) vẫn nhận. */
export function checkDraftData(
  kind: string,
  v: unknown,
): Checked<AudioInteractive | VideoInteractive | StoredImage> {
  if (!usesDraft(kind) || isWebKind(kind))
    return { ok: false, error: 'Loại này chưa lưu theo bản đang sửa.' };
  if (kind === 'image') return checkStored(v, { draft: true });
  return kind === 'video' ? checkVideo(v, { draft: true }) : checkInteractive(v, { draft: true });
}

export interface FileRef {
  hash: string;
  mime: string;
}
export interface PrevFile extends FileRef {
  /** Hạn đọc (ms). */
  until: number;
}
export const KEEP_FILE_MS = 24 * 60 * 60_000;

/** Loại mục có tệp chính. */
const MAIN_FILE = ['audio', 'video', 'pdf', 'image'];

const parse = (raw: string | null | undefined): unknown => {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

/** Mọi tệp mà một bản đang trỏ tới: tệp chính và tệp trong phần tương tác. */
export function filesOf(
  kind: string,
  file: string | null | undefined,
  interactive: string | null | undefined,
): FileRef[] {
  const out: FileRef[] = [];
  const add = (f: { hash?: string; mime?: string } | null | undefined) => {
    if (f?.hash && !out.some((x) => x.hash === f.hash))
      out.push({ hash: f.hash, mime: f.mime || 'application/octet-stream' });
  };
  // HTML dạng gói: cột `file` là bảng đường dẫn → tệp.
  if (kind === 'storyline') {
    const map = parse(file);
    if (map && typeof map === 'object')
      Object.values(map as Record<string, { hash?: string; mime?: string }>).forEach(add);
    return out;
  }
  if (MAIN_FILE.includes(kind)) add(parse(file) as FileRef | null);
  if (!interactive) return out;
  if (kind === 'audio') {
    // Bản đang sửa có thể còn câu chưa đủ: đọc bằng phép kiểm của bản đang sửa.
    const draft = checkInteractive(parse(interactive), { draft: true });
    add(draft.ok ? draft.value.image : readInteractive(interactive).image);
  } else if (kind === 'video') {
    const draft = checkVideo(parse(interactive), { draft: true });
    add(draft.ok ? draft.value.cover : readVideo(interactive).cover);
  } else if (kind === 'pdf') pdfFiles(readPdf(interactive)).forEach(add);
  else if (kind === 'image') storedFiles(readStored(interactive)).forEach(add);
  else if (kind === 'maptour') tourFiles(readTour(interactive)).forEach(add);
  else if (kind === 'reading') readingFiles(readReading(interactive)).forEach(add);
  return out;
}

/** Tệp cũ còn hạn. */
export function livePrev(raw: string | null | undefined, now: number): PrevFile[] {
  const v = parse(raw);
  return Array.isArray(v) ? (v as PrevFile[]).filter((f) => !!f?.hash && f.until > now) : [];
}

/** Danh sách tệp cũ sau khi bản đang dùng đổi từ bộ tệp `before` sang `after` (null = không còn tệp nào). */
export function nextPrev(
  raw: string | null | undefined,
  before: FileRef[],
  after: FileRef[],
  now: number,
): string | null {
  const used = new Set(after.map((f) => f.hash));
  const gone = before.filter((f) => !used.has(f.hash));
  const list = [
    ...livePrev(raw, now).filter((f) => !used.has(f.hash) && !gone.some((g) => g.hash === f.hash)),
    ...gone.map((f) => ({ ...f, until: now + KEEP_FILE_MS })),
  ];
  return list.length ? JSON.stringify(list) : null;
}
