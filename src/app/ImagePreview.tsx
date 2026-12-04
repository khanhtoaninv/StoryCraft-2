// "Xem thử" của màn sửa Hình ảnh (SPEC §11.8): dựng course tạm từ bản đang sửa, chạy trình dạy ở chế độ xem trước
// trong màn trình chiếu. Câu chưa đủ không hiện. Mở lại thì làm từ đầu.
import { useEffect, useState } from 'react';
import type { ImageSet } from '../core/imageSet';
import type { Course } from '../core/types';
import { imageCourse } from '../lecture/frame/imageFrame';
import { DEFAULT_THEME } from '../lecture/theme';
import { Player } from '../player/Player';
import { notes } from './ctx';
import type { DraftPreviewProps } from './DraftEdit';
import { mapStyleUrl, ratioOfImage } from './imageSources';
import { pinFileUrl } from './localFiles';
import { ShowScreen } from './ShowScreen';
import { systemTheme } from './systemTheme';

export function ImagePreview({
  id,
  title,
  draft,
  crumbs,
  start: frameStart,
  onExit,
  bare,
}: DraftPreviewProps<ImageSet>) {
  const [course, setCourse] = useState<Course | null>(null);
  // Chụp bản đang sửa lúc bấm.
  const [start] = useState({ title, draft });
  useEffect(() => {
    let stale = false;
    const main = start.draft.images[0].file!;
    const url = pinFileUrl(id, main);
    void Promise.all([ratioOfImage(url), mapStyleUrl(), systemTheme()]).then(
      ([ratio, mapUrl, theme]) => {
        if (stale) return;
        setCourse(
          imageCourse(
            {
              id,
              title: start.title,
              imageUrl: url,
              ratio,
              fileUrl: (f) => pinFileUrl(id, f),
              mapUrl,
              data: start.draft,
            },
            theme ?? DEFAULT_THEME,
          ),
        );
      },
    );
    return () => {
      stale = true;
    };
  }, [id, start]);
  const body = course ? (
    <Player
      course={course}
      mode="preview"
      frame="image"
      frameStart={frameStart}
      inline
      onExit={onExit}
      notes={notes}
    />
  ) : (
    <div className="loading">Đang mở ảnh…</div>
  );
  if (bare) return body;
  return (
    <ShowScreen crumbs={crumbs} leaf={start.title} label="Đang dạy thử" onExit={onExit}>
      {body}
    </ShowScreen>
  );
}
