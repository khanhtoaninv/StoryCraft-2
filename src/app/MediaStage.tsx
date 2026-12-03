// Bản đang dùng của một mục Audio, Video, vẽ bằng khung dạy, không có thanh công cụ và không ghi sự kiện học tập
// (SPEC §11.8): giữa màn xem và ở "Toàn màn hình".
import { openAbove } from '../ui/covered';
import { useEffect, useState } from 'react';
import type { LibApi } from '../core/serverLib';
import type { Course } from '../core/types';
import { Player } from '../player/Player';
import { buildAudio } from './AudioPlay';
import { notes } from './ctx';
import { buildImage } from './ImagePlay';
import { buildMapTour } from './MapTourPlay';
import { buildReading } from './ReadingPlay';
import { buildVideo } from './VideoPlay';

/** Loại phát bằng khung dạy. */
export type MediaKind = 'audio' | 'video' | 'image' | 'reading' | 'maptour';
const BUILD = {
  audio: buildAudio,
  video: buildVideo,
  image: buildImage,
  reading: buildReading,
  maptour: buildMapTour,
};
const WAIT: Record<MediaKind, string> = {
  audio: 'audio',
  video: 'video',
  image: 'ảnh',
  reading: 'bài đọc',
  maptour: 'map tour',
};

export function MediaStage({
  lib,
  id,
  kind,
  onEscape,
}: {
  lib: LibApi;
  id: string;
  kind: MediaKind;
  /** Esc khi trong khung không còn lớp nào đang mở. */
  onEscape: () => void;
}) {
  const [got, setGot] = useState<Course | string | null>(null);
  useEffect(() => {
    let off = false;
    void BUILD[kind](lib, id).then(
      (c) => !off && setGot(c),
      (e: Error) => !off && setGot(e.message),
    );
    return () => {
      off = true;
    };
  }, [lib, id, kind]);
  if (typeof got === 'string')
    return (
      <p className="acc-warn" role="alert" data-testid={`${kind}-error`}>
        Không mở được: {got}
      </p>
    );
  if (!got) return <p className="acc-muted rview__wait">Đang mở {WAIT[kind]}…</p>;
  const exit = () => {
    // Hộp hoặc menu đang mở trên màn: Esc là của chúng.
    if (!openAbove('[aria-modal="true"], [role="alertdialog"], .ops-more__list')) onEscape();
  };
  return <Player course={got} mode="preview" frame={kind} inline onExit={exit} notes={notes} />;
}
