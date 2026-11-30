// "Xem khi dạy" của màn sửa Map tour (SPEC §11.7): dựng course tạm từ bản đang sửa (chưa cần Lưu), chạy trình dạy ở
// chế độ xem trước phủ màn. Mở lại thì làm từ đầu.
import { useEffect, useState } from 'react';
import type { Course } from '../core/types';
import { mapTourCourse } from '../lecture/frame/mapTourFrame';
import { DEFAULT_THEME } from '../lecture/theme';
import { Player } from '../player/Player';
import { notes } from './ctx';
import { pinFileUrl } from './imageDraft';
import { mapStyleUrl } from './imageSources';
import { systemTheme } from './systemTheme';
import { tourPreviewData, type TourDraft } from './tourDraft';

export function MapTourPreview({
  id,
  title,
  draft,
  onExit,
}: {
  id: string;
  title: string;
  draft: TourDraft;
  onExit: () => void;
}) {
  const [course, setCourse] = useState<Course | null>(null);
  // Chụp bản đang sửa lúc bấm.
  const [start] = useState({ title, draft });
  useEffect(() => {
    let stale = false;
    void Promise.all([mapStyleUrl(), systemTheme()]).then(([mapUrl, theme]) => {
      if (stale) return;
      setCourse(
        mapTourCourse(
          {
            id,
            title: start.title,
            fileUrl: (f) => pinFileUrl(id, f),
            mapUrl,
            data: tourPreviewData(start.draft),
          },
          theme ?? DEFAULT_THEME,
        ),
      );
    });
    return () => {
      stale = true;
    };
  }, [id, start]);
  if (!course) return <div className="loading">Đang mở map tour…</div>;
  return <Player course={course} mode="preview" frame="maptour" onExit={onExit} notes={notes} />;
}
