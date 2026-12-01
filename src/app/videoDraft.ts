// Phần đang soạn của một mục Video ở màn sửa (SPEC §11.7, §11.8) và phần sẽ ghi vào bản đang sửa.
import type { AudioImage } from '../core/audioKit';
import type { VideoDraftView } from '../core/serverLib';
import {
  emptyVideo,
  type VideoInteractive,
  type VideoQuestion,
  type VideoScript,
} from '../core/videoKit';
import type { AudioFile } from './audioDraft';

/** `file`: tệp video của bản đang sửa; null = đã gỡ video. */
export type VideoDraft = Omit<VideoInteractive, 'v' | 'cover' | 'script' | 'cues' | 'quiz'> & {
  file: AudioFile | null;
  cover: AudioImage | null;
  /** Ảnh bìa để xem trước (đường của máy chủ, hoặc ảnh vừa chọn). */
  coverUrl: string | null;
  script: VideoScript | null;
  cues: NonNullable<VideoInteractive['cues']>;
  quiz: VideoQuestion[];
};

export const videoDraft = (v: VideoDraftView): VideoDraft => ({
  file: v.file,
  cover: v.data.cover ?? null,
  coverUrl: v.imageUrl,
  script: v.data.script ?? null,
  quizMode: v.data.quizMode,
  qtype: v.data.qtype,
  cues: v.data.cues ?? [],
  quiz: v.data.quiz ?? [],
});

/** Phần tương tác sẽ ghi (bỏ phần trống). */
export function videoData(d: VideoDraft): VideoInteractive {
  const out: VideoInteractive = { ...emptyVideo(), quizMode: d.quizMode, qtype: d.qtype };
  if (d.cover) out.cover = d.cover;
  if (d.script?.lines.some((l) => l.html.trim())) out.script = d.script;
  if (d.cues.length) out.cues = d.cues;
  if (d.quiz.length) out.quiz = d.quiz;
  return out;
}

/** Đường đọc tệp của bản đang sửa (máy chủ cho người sửa đọc). */
export const draftFileUrl = (id: string, hash: string) =>
  `/api/v1/lib/items/${encodeURIComponent(id)}/file?v=${hash.slice(0, 12)}`;
