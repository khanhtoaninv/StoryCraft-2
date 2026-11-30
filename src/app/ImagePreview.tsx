// "Xem khi dạy" của màn sửa ảnh (SPEC §11.7): dựng course tạm từ bản đang sửa (chưa cần Lưu), chạy trình dạy ở chế
// độ xem trước phủ màn. Mở lại thì làm từ đầu.
import { useEffect, useState } from 'react';
import type { Course } from '../core/types';
import { imageCourse } from '../lecture/frame/imageFrame';
import { DEFAULT_THEME } from '../lecture/theme';
import { Player } from '../player/Player';
import { notes } from './ctx';
import { pinFileUrl, previewData, type ImageDraft } from './imageDraft';
import { mapStyleUrl, ratioOfImage } from './imageSources';
import { systemTheme } from './systemTheme';

export function ImagePreview({
  id,
  title,
  draft,
  onExit,
}: {
  id: string;
  title: string;
  draft: ImageDraft;
  onExit: () => void;
}) {
  const [course, setCourse] = useState<Course | null>(null);
  // Chụp bản đang sửa lúc bấm.
  const [start] = useState({ title, draft });
  useEffect(() => {
    let stale = false;
    void Promise.all([ratioOfImage(start.draft.url), mapStyleUrl(), systemTheme()]).then(
      ([ratio, mapUrl, theme]) => {
        if (stale) return;
        setCourse(
          imageCourse(
            {
              id,
              title: start.title,
              imageUrl: start.draft.url,
              ratio,
              fileUrl: (f) => pinFileUrl(id, f),
              mapUrl,
              data: previewData(start.draft),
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
  if (!course) return <div className="loading">Đang mở ảnh…</div>;
  return <Player course={course} mode="preview" frame="image" onExit={onExit} notes={notes} />;
}
