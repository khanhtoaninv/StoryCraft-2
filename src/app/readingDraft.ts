// Bản nháp của màn sửa Reading (SPEC §11.7) và phần dùng chung giữa các bước: dữ liệu sẽ ghi, tải tệp, đường nghe /
// xem tệp chưa lưu.
import {
  checkReading,
  vocabFilled,
  vocabMarks,
  type FileRef,
  type ReadingData,
  type ReadingQuestion,
} from '../core/readingKit';
import { readingFileUrl, type LibApi, type ReadingView } from '../core/serverLib';
import { uploadBlob } from './libUpload';
import type { useService } from './partsEdit';

/** Câu đang soạn: `draft` = câu AI tạo chưa lưu. */
export type DraftReadingQuestion = ReadingQuestion & { draft?: boolean };
export type ReadingDraft = Omit<ReadingData, 'quiz'> & { quiz: DraftReadingQuestion[] };

export const readingDraft = (v: ReadingView): ReadingDraft => ({
  ...v.data,
  quiz: v.data.quiz ?? [],
});

/** Phần tương tác sẽ ghi (bỏ cờ nháp, đoạn trống, dòng từ mới trống không còn trong bài). */
export function readingData(d: ReadingDraft): ReadingData {
  const used = new Set(vocabMarks(d.blocks).map((m) => m.mark));
  const raw: ReadingData = {
    ...d,
    vocab: d.vocab.filter((v) => used.has(v.mark) || vocabFilled(v)),
    qtype: d.quiz.length ? (d.qtype ?? 'one') : undefined,
    quiz: d.quiz.length
      ? d.quiz.map((q) => {
          const x: DraftReadingQuestion = { ...q };
          delete x.draft;
          return x;
        })
      : undefined,
  };
  // Chuẩn hóa như máy chủ; còn lỗi (câu hỏi chưa đủ) thì giữ nguyên, nút "Lưu" đang mờ.
  const checked = checkReading(raw);
  return checked.ok ? checked.value : raw;
}

export type ReadingJob =
  'source' | 'level' | 'compose' | 'picture' | 'audio' | 'times' | 'vocab' | 'quiz' | 'file';

/** Những gì các bước của màn sửa dùng chung. */
export interface ReadingStep {
  lib: LibApi;
  id: string;
  draft: ReadingDraft;
  setDraft: (f: (d: ReadingDraft) => ReadingDraft) => void;
  service: ReturnType<typeof useService<ReadingJob>>;
  /** Admin đã nhập khóa dịch vụ. */
  ready: boolean;
  /** Đang lưu: khóa phần nhập. */
  locked: boolean;
  /** Lần đổi sau mở một bước Hoàn tác mới (không gộp với lần trước). */
  seal: () => void;
  /** Đường nghe / xem một tệp của bài, kể cả tệp chưa lưu. */
  fileUrl: (f: FileRef) => string;
  /** Tải tệp lên kho (chưa gắn vào mục). */
  put: (f: File) => Promise<FileRef>;
  voice: string;
  setVoice: (v: string) => void;
}

/** Tải tệp lên và nhớ đường xem trước của tệp. */
export const putFile =
  (lib: LibApi, urls: Map<string, string>) =>
  async (f: File): Promise<FileRef> => {
    const ref = await uploadBlob(lib, f);
    urls.set(ref.hash, URL.createObjectURL(f));
    return ref;
  };
export const urlOf = (id: string, urls: Map<string, string>) => (f: FileRef) =>
  urls.get(f.hash) ?? readingFileUrl(id, f.hash);
