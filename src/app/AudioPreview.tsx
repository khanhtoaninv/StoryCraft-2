// "Xem thử" của màn sửa Audio (SPEC §11.8): dựng course tạm từ bản đang sửa, chạy trình dạy ở chế độ xem trước
// trong màn trình chiếu (mặc định khi dạy). Câu chưa đủ không hiện. Mở lại thì làm từ đầu.
import { useEffect, useState } from 'react';
import { audioQuestionError } from '../core/audioKit';
import type { Course } from '../core/types';
import { audioCourse } from '../lecture/frame/audioFrame';
import { DEFAULT_THEME } from '../lecture/theme';
import { Player } from '../player/Player';
import { draftData, type AudioDraft } from './audioDraft';
import { notes } from './ctx';
import type { Crumb } from './ScreenHead';
import { ShowScreen } from './ShowScreen';
import { systemTheme } from './systemTheme';

export function AudioPreview({
  id,
  title,
  draft,
  crumbs,
  start: frameStart,
  onExit,
  bare,
}: {
  bare?: boolean;
  /** Phần mở sẵn theo thẻ đang sửa. */
  start?: object;
  id: string;
  title: string;
  draft: AudioDraft;
  /** Đường dẫn của màn sửa (bấm là rời màn sửa như "Thoát"). */
  crumbs: Crumb[];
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
    if (data.quiz) data.quiz = data.quiz.filter((q) => !audioQuestionError(q));
    void systemTheme().then((theme) => {
      if (stale) return;
      setCourse(
        audioCourse(
          {
            id,
            title: start.title,
            audioUrl: `${base}/file?v=${d.file!.hash.slice(0, 12)}`,
            imageUrl: d.imageUrl,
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
  const body = course ? (
    <Player
      course={course}
      mode="preview"
      frame="audio"
      frameStart={frameStart}
      inline
      onExit={onExit}
      notes={notes}
    />
  ) : (
    <div className="loading">Đang mở audio…</div>
  );
  if (bare) return body;
  return (
    <ShowScreen crumbs={crumbs} leaf={start.title} label="Đang dạy thử" onExit={onExit}>
      {body}
    </ShowScreen>
  );
}
