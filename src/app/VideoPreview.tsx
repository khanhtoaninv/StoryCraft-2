// "Xem thử" của màn sửa Video (SPEC §11.8): dựng course tạm từ bản đang sửa, chạy trình dạy ở chế độ xem trước
// trong màn trình chiếu (mặc định khi dạy). Câu chưa đủ không hiện. Mở lại thì làm từ đầu.
import { useEffect, useState } from 'react';
import { audioQuestionError } from '../core/audioKit';
import type { Course } from '../core/types';
import { videoCourse } from '../lecture/frame/videoFrame';
import { DEFAULT_THEME } from '../lecture/theme';
import { Player } from '../player/Player';
import { notes } from './ctx';
import type { DraftPreviewProps } from './DraftEdit';
import { ShowScreen } from './ShowScreen';
import { systemTheme } from './systemTheme';
import { draftFileUrl, videoData, type VideoDraft } from './videoDraft';
import { ratioOf } from './VideoPlay';

export function VideoPreview({
  id,
  title,
  draft,
  crumbs,
  start: frameStart,
  onExit,
  bare,
}: DraftPreviewProps<VideoDraft>) {
  const [course, setCourse] = useState<Course | null>(null);
  // Chụp bản đang sửa lúc bấm.
  const [start] = useState({ title, draft });
  useEffect(() => {
    let stale = false;
    const d = start.draft;
    const url = draftFileUrl(id, d.file!.hash);
    const data = videoData(d);
    if (data.quiz) data.quiz = data.quiz.filter((q) => !audioQuestionError(q));
    void Promise.all([ratioOf(url), systemTheme()]).then(([ratio, theme]) => {
      if (stale) return;
      setCourse(
        videoCourse(
          { id, title: start.title, videoUrl: url, coverUrl: d.coverUrl, ratio, data },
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
      frame="video"
      frameStart={frameStart}
      inline
      onExit={onExit}
      notes={notes}
    />
  ) : (
    <div className="loading">Đang mở video…</div>
  );
  if (bare) return body;
  return (
    <ShowScreen crumbs={crumbs} leaf={start.title} label="Đang dạy thử" onExit={onExit}>
      {body}
    </ShowScreen>
  );
}
