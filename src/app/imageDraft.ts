// Bản nháp của màn sửa ảnh tương tác (SPEC §11.7 "Ảnh: màn sửa") và phần dữ liệu sẽ ghi. Không đụng DOM.
import { questionError, type QuestionType } from '../core/audioKit';
import {
  checkImage,
  emptyImage,
  type ImageInteractive,
  type ImagePin,
  type ImageQuestion,
  type PinFile,
} from '../core/imageKit';
import { readingFileUrl, type ImageView } from '../core/serverLib';

/** Câu đang soạn: `draft` = câu AI gợi ý chưa lưu. */
export type DraftImageQuestion = ImageQuestion & { draft?: boolean };

export interface ImageDraft {
  /** Ảnh mới đã tải lên, chưa gắn vào mục. */
  file: PinFile | null;
  /** Ảnh đang hiện (đường của máy chủ, hoặc ảnh vừa chọn). */
  url: string;
  qtype: QuestionType;
  pins: ImagePin[];
  quiz: DraftImageQuestion[];
}

export const imageDraft = (v: ImageView): ImageDraft => {
  const data = v.data as ImageInteractive;
  return {
    file: null,
    url: v.image.url,
    qtype: data.qtype ?? 'one',
    pins: data.pins,
    quiz: data.quiz ?? [],
  };
};

/** Tệp vừa tải lên chưa gắn vào mục: xem tạm bằng địa chỉ trong trình duyệt. */
const local = new Map<string, string>();
export const keepLocal = (hash: string, file: Blob) => {
  if (!local.has(hash)) local.set(hash, URL.createObjectURL(file));
  return local.get(hash)!;
};
export const pinFileUrl = (item: string, file: PinFile) =>
  local.get(file.hash) ?? readingFileUrl(item, file.hash);

/** Phần tương tác sẽ ghi (bỏ cờ nháp, bỏ phần trống). */
export function imageData(d: ImageDraft): ImageInteractive {
  const out = emptyImage();
  out.pins = d.pins.map((p) => {
    if (!p.info) return p;
    const { media, audio, ...info } = p.info;
    const keep = media && !(media.type === 'youtube' && !media.url.trim());
    return { ...p, info: { ...info, ...(keep ? { media } : {}), ...(audio ? { audio } : {}) } };
  });
  if (d.quiz.length) {
    out.qtype = d.qtype;
    out.quiz = d.quiz.map((q) => {
      const x: DraftImageQuestion = { ...q };
      delete x.draft;
      return x;
    });
  }
  return out;
}

/** Lý do chưa lưu được (null = lưu được). */
export function imageProblem(d: ImageDraft): string | null {
  if (d.quiz.some((q) => questionError(q))) return 'Có câu hỏi chưa đủ nội dung.';
  const checked = checkImage(imageData(d));
  return checked.ok ? null : checked.error;
}

/** Nội dung cho "Xem khi dạy": theo bản đang sửa, bỏ câu nháp, câu dở và link chưa đúng. */
export function previewData(d: ImageDraft): ImageInteractive {
  const data = imageData({
    ...d,
    quiz: d.quiz.filter((q) => !q.draft && !questionError(q)),
  });
  const pins = data.pins.map((p) => {
    if (checkImage({ v: 1, pins: [p] }).ok) return p;
    return p.info ? { ...p, info: { ...p.info, media: undefined, audio: undefined } } : p;
  });
  return { ...data, pins };
}
