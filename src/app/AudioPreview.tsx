// "Xem thử" của màn sửa Audio (SPEC §11.8): dựng course tạm từ bản đang sửa, chạy trình dạy ở chế độ xem trước
// phủ màn. Câu chưa đủ không hiện. Mở lại thì làm từ đầu.
import { useEffect, useState } from 'react';
import { questionError } from '../core/audioKit';
import type { Course } from '../core/types';
import { audioCourse } from '../lecture/frame/audioFrame';
import { DEFAULT_THEME } from '../lecture/theme';
import { Player } from '../player/Player';
import { draftData, type AudioDraft } from './AudioEditor';
import { ratioOf } from './AudioPlay';
import { notes } from './ctx';
import { systemTheme } from './systemTheme';

export function AudioPreview({
  id,
  title,
  draft,
  onExit,
}: {
  id: string;
  title: string;
  draft: AudioDraft;
  onExit: () => void;
}) {
  const [course, setCourse] = useState<Course | null>(null);
  // Chụp bản đang sửa lúc bấm.
  const [start] = useState({ title, draft });
  useEffect(() => {
    let stale = false;
    const d = start.draft;
    const base = `/api/v1/lib/items/${encodeURIComponent(id)}`;
    const data = draftData(d);
    if (data.quiz) data.quiz = data.quiz.filter((q) => !questionError(q));
    void Promise.all([
      d.imageUrl ? ratioOf(d.imageUrl) : Promise.resolve(undefined),
      systemTheme(),
    ]).then(([imageRatio, theme]) => {
      if (stale) return;
      setCourse(
        audioCourse(
          {
            id,
            title: start.title,
            audioUrl: `${base}/file?v=${d.file!.hash.slice(0, 12)}`,
            imageUrl: d.imageUrl,
            imageRatio,
            data,
          },
          theme ?? DEFAULT_THEME,
        ),
      );
    });
    return () => {
      stale = true;
    };
  }, [id, start]);
  if (!course) return <div className="loading">Đang mở audio…</div>;
  return <Player course={course} mode="preview" frame="audio" onExit={onExit} notes={notes} />;
}
