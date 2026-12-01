// Phần đang soạn của một mục Audio ở màn sửa (SPEC §11.7, §11.8) và phần sẽ ghi vào bản đang sửa.
import {
  emptyInteractive,
  imageFraming,
  type AudioImage,
  type AudioInteractive,
  type AudioQuestion,
  type QuestionType,
} from '../core/audioKit';
import type { AudioView } from '../core/serverLib';
import type { AudioScript } from '../core/types';

/** Câu đang soạn: `draft` = câu AI vừa gợi ý ở lần mở này. */
export type DraftQuestion = AudioQuestion & { draft?: boolean };
export type AudioFile = { hash: string; size: number; name: string; mime: string };
/** Phần đang soạn. `file`: tệp âm của bản đang sửa. */
export interface AudioDraft {
  file: AudioFile | null;
  image: AudioImage | null;
  /** Ảnh để xem trước (đường của máy chủ, hoặc ảnh vừa chọn). */
  imageUrl: string | null;
  script: AudioScript | null;
  /** Dạng câu chung của cả quiz. */
  qtype: QuestionType;
  quiz: DraftQuestion[];
}

export const audioDraft = (v: AudioView): AudioDraft => ({
  file: null,
  image: v.data.image ?? null,
  imageUrl: v.imageUrl,
  script: v.data.script ?? null,
  qtype: v.data.qtype ?? 'one',
  quiz: v.data.quiz ?? [],
});

/** Phần tương tác sẽ ghi (bỏ cờ nháp, bỏ phần trống). */
export function draftData(d: AudioDraft): AudioInteractive {
  const out = emptyInteractive();
  if (d.image) {
    const { hash, name, mime, size, fit, crop } = d.image;
    // Chuẩn hóa như máy chủ: ảnh chưa dời, chưa phóng thì không ghi khung cắt.
    out.image = { hash, name, mime, size, ...imageFraming(fit, crop) };
  }
  if (d.script?.lines.some((l) => l.html.trim())) out.script = d.script;
  if (d.quiz.length) {
    out.qtype = d.qtype;
    out.quiz = d.quiz.map((q) => {
      const x: DraftQuestion = { ...q };
      delete x.draft;
      return x;
    });
  }
  return out;
}
