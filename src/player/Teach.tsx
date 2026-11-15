// Chế độ Dạy (SPEC §10.1): nạp course từ kho lưu trữ, chạy toàn màn hình, không có công cụ soạn.
import { useCallback, useEffect, useState } from 'react';
import type { CourseStorage, NoteBox } from '../core/storage';
import type { Course } from '../core/types';
import { validateCourse } from '../core/validate';
import { Player } from './Player';

export function Teach({
  id,
  storage,
  notes,
  onExit,
}: {
  id: string;
  storage: CourseStorage;
  notes: NoteBox;
  onExit: () => void;
}) {
  const [course, setCourse] = useState<Course | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stale = false;
    void storage.load(id).then((data) => {
      if (stale) return;
      const v = data ? validateCourse(data) : null;
      if (v?.ok) setCourse(v.course);
      else setError(data ? 'Course bị lỗi dữ liệu.' : 'Không tìm thấy course.');
    });
    return () => {
      stale = true;
    };
  }, [id, storage]);

  const exit = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    onExit();
  }, [onExit]);

  // Rời toàn màn hình (Esc) thì thoát chế độ Dạy.
  useEffect(() => {
    let was = !!document.fullscreenElement;
    const onChange = () => {
      const now = !!document.fullscreenElement;
      if (was && !now) onExit();
      was = now;
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, [onExit]);

  if (error) {
    return (
      <div className="loading" data-testid="teach-error">
        {error}{' '}
        <button type="button" className="ui-btn" onClick={exit}>
          Về danh sách
        </button>
      </div>
    );
  }
  if (!course) return <div className="loading">Đang mở course…</div>;
  return <Player course={course} mode="teach" onExit={exit} notes={notes} />;
}
