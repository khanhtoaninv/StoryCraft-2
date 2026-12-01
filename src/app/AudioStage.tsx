// Bản đang dùng của một mục Audio, vẽ bằng khung dạy, không có thanh công cụ và không ghi sự kiện học tập
// (SPEC §11.8): giữa màn xem và ở "Toàn màn hình".
import { useEffect, useState } from 'react';
import type { LibApi } from '../core/serverLib';
import type { Course } from '../core/types';
import { Player } from '../player/Player';
import { buildAudio } from './AudioPlay';
import { notes } from './ctx';

export function AudioStage({
  lib,
  id,
  onEscape,
}: {
  lib: LibApi;
  id: string;
  /** Esc khi trong khung không còn lớp nào đang mở. */
  onEscape: () => void;
}) {
  const [got, setGot] = useState<Course | string | null>(null);
  useEffect(() => {
    let off = false;
    void buildAudio(lib, id).then(
      (c) => !off && setGot(c),
      (e: Error) => !off && setGot(e.message),
    );
    return () => {
      off = true;
    };
  }, [lib, id]);
  if (typeof got === 'string')
    return (
      <p className="acc-warn" role="alert" data-testid="audio-error">
        Không mở được: {got}
      </p>
    );
  if (!got) return <p className="acc-muted rview__wait">Đang mở audio…</p>;
  const exit = () => {
    // Hộp hoặc menu đang mở trên màn: Esc là của chúng.
    if (!document.querySelector('[aria-modal="true"], [role="alertdialog"], .ops-more__list'))
      onEscape();
  };
  return <Player course={got} mode="preview" frame="audio" inline onExit={exit} notes={notes} />;
}
