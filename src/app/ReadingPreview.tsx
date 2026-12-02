// "Xem thử" của màn sửa Reading (SPEC §11.8): dựng course tạm từ bản đang sửa, chạy trình dạy ở chế độ xem trước
// trong màn trình chiếu. Câu hỏi chưa đủ không hiện. Mở lại thì làm từ đầu.
import { useEffect, useState } from 'react';
import { audioQuestionError } from '../core/audioKit';
import type { Course } from '../core/types';
import { readingCourse } from '../lecture/frame/readingFrame';
import { DEFAULT_THEME } from '../lecture/theme';
import { Player } from '../player/Player';
import { notes } from './ctx';
import { readingData, urlOf, type ReadingDraft } from './readingDraft';
import type { Crumb } from './ScreenHead';
import { ShowScreen } from './ShowScreen';
import { systemTheme } from './systemTheme';

export function ReadingPreview({
  id,
  title,
  draft,
  urls,
  crumbs,
  onExit,
}: {
  id: string;
  title: string;
  draft: ReadingDraft;
  /** Đường xem trước của tệp vừa tải lên (chưa lưu). */
  urls: Map<string, string>;
  /** Đường dẫn của màn sửa (bấm là rời màn sửa như "Thoát"). */
  crumbs: Crumb[];
  onExit: () => void;
}) {
  const [course, setCourse] = useState<Course | null>(null);
  // Chụp bản đang sửa lúc bấm.
  const [start] = useState({ title, draft });
  useEffect(() => {
    let stale = false;
    const data = readingData(start.draft);
    if (data.quiz) data.quiz = data.quiz.filter((q) => !audioQuestionError(q));
    void systemTheme().then((theme) => {
      if (stale) return;
      setCourse(
        readingCourse(
          { id, title: start.title, data, fileUrl: urlOf(id, urls) },
          theme ?? DEFAULT_THEME,
        ),
      );
    });
    return () => {
      stale = true;
    };
  }, [id, start, urls]);
  return (
    <ShowScreen crumbs={crumbs} leaf={start.title} label="Đang xem thử" onExit={onExit}>
      {course ? (
        <Player
          course={course}
          mode="preview"
          frame="reading"
          inline
          onExit={onExit}
          notes={notes}
        />
      ) : (
        <div className="loading">Đang mở bài đọc…</div>
      )}
    </ShowScreen>
  );
}
