// Chế độ Dạy (SPEC §10.1): nạp course từ kho lưu trữ, chạy toàn màn hình, không có công cụ soạn.
import { useCallback, useEffect, useRef, useState } from 'react';
import { localCtx, SessionLog, type EventSink } from '../core/events';
import type { CourseStorage, NoteBox } from '../core/storage';
import type { Course } from '../core/types';
import { validateCourse } from '../core/validate';
import type { FrameType } from '../lecture/frame/registry';
import { Player } from './Player';

export function Teach({
  id,
  prepare,
  storage,
  notes,
  events,
  onExit,
  embedded,
  frame,
  noBar,
  onPage,
  onCtl,
}: {
  id: string;
  /** Nơi đọc course: kho bài, hoặc course tạm của tài nguyên tương tác (SPEC §11.7). */
  storage: { load: (id: string) => Promise<unknown>; prefetch?: CourseStorage['prefetch'] };
  /** Chỉnh bài trước khi vẽ (app áp theme chung của hệ thống, SPEC §7.6). Phải là hàm cố định. */
  prepare?: (course: Course) => Promise<Course>;
  /** Khung tương tác của tài nguyên. */
  frame?: FrameType;
  /** Bỏ thanh công cụ dưới (màn chứa đã có thanh đầu). */
  noBar?: boolean;
  /** Báo trang đang chiếu và nhận lệnh lật trang (màn buổi gắn ghi chú theo trang, mốc 13a). */
  onPage?: (p: { id: string; at: number; count: number; name: string }) => void;
  onCtl?: (c: { step: (dir: 'prev' | 'next') => void } | null) => void;
  notes: NoteBox;
  /** Nơi ghi sự kiện học tập (mốc 8). Không truyền thì buổi dạy không ghi sự kiện. */
  events?: EventSink;
  onExit: () => void;
  /** Nhúng trong màn buổi: nút dưới chỉ bật / tắt toàn màn hình, không kết thúc việc ghi sự kiện. */
  embedded?: boolean;
}) {
  const [course, setCourse] = useState<Course | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [log, setLog] = useState<SessionLog | null>(null);

  useEffect(() => {
    let stale = false;
    void storage.load(id).then(async (loaded) => {
      const data = loaded && prepare ? await prepare(loaded as Course) : loaded;
      if (stale) return;
      const v = data ? validateCourse(data) : null;
      if (v?.ok && events) {
        // Mỗi lần mở Dạy là một buổi: `session.start` trước khi player vào slide đầu.
        const l = new SessionLog(localCtx(v.course), events);
        l.open('local');
        setLog(l);
      }
      // Bài trên máy chủ: tải trước mọi tài nguyên vào bộ nhớ đệm để dạy không vấp (mốc 11 đợt 6).
      if (v?.ok) void storage.prefetch?.(v.course).catch(() => 0);
      if (v?.ok) setCourse(v.course);
      else setError(data ? 'Course bị lỗi dữ liệu.' : 'Không tìm thấy course.');
    });
    return () => {
      stale = true;
    };
  }, [id, storage, events, prepare]);

  // Kết thúc buổi khi đóng tab hoặc khi rời màn Dạy. Đóng trễ một nhịp: React (chế độ phát triển)
  // gỡ rồi gắn lại hiệu ứng ngay, lúc đó không được kết thúc buổi.
  const closer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!log) return;
    if (closer.current) clearTimeout(closer.current);
    const onHide = () => void log.close('close');
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      closer.current = setTimeout(() => void log.close('user'), 0);
    };
  }, [log]);

  const [full, setFull] = useState(() => !!document.fullscreenElement);
  const exit = useCallback(() => {
    if (embedded) {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      else void document.documentElement.requestFullscreen?.().catch(() => undefined);
      onExit();
      return;
    }
    void log?.close('user');
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    onExit();
  }, [onExit, log, embedded]);

  // Rời toàn màn hình (Esc) thì thoát chế độ Dạy.
  useEffect(() => {
    let was = !!document.fullscreenElement;
    const onChange = () => {
      const now = !!document.fullscreenElement;
      setFull(now);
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
  if (!course || (events && !log)) return <div className="loading">Đang mở course…</div>;
  return (
    <Player
      course={course}
      mode="teach"
      onExit={exit}
      exitLabel={embedded ? (full ? 'Thoát toàn màn hình' : 'Toàn màn hình') : undefined}
      notes={notes}
      log={log ?? undefined}
      frame={frame}
      noBar={noBar}
      onPage={onPage}
      onCtl={onCtl}
    />
  );
}
