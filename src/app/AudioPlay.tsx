// Khung tương tác của một mục Audio (SPEC §11.7): "Dạy", xem trước, mở từ buổi và Giáo trình đều vào đây
// (`#/au/<mục>`). App dựng course tạm trong bộ nhớ (không lưu) rồi chạy bằng trình dạy.
import { useEffect, useMemo, useState } from 'react';
import { audioCourse } from '../lecture/frame/audioFrame';
import { DEFAULT_THEME } from '../lecture/theme';
import { Teach } from '../player/Teach';
import { themed } from './systemTheme';
import { go } from './accountRoutes';
import { eventSink, libApi, notes } from './ctx';
import { systemTheme } from './systemTheme';
import { NeedSchool } from './KhoBai';
import './account.css';

/** Tỉ lệ rộng / cao của ảnh; không đọc được thì bỏ qua (khung dùng 4:3). */
const ratioOf = (src: string) =>
  new Promise<number | undefined>((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve(img.naturalHeight ? img.naturalWidth / img.naturalHeight : undefined);
    img.onerror = () => resolve(undefined);
    img.src = src;
  });

export function AudioPlay({
  id,
  embedded,
  onExit,
}: {
  id: string;
  /** Nhúng trong màn buổi. */
  embedded?: boolean;
  onExit?: () => void;
}) {
  const lib = libApi();
  const [error, setError] = useState<string | null>(null);
  const [storage, setStorage] = useState<{ id: string; load: () => Promise<unknown> } | null>(null);
  useEffect(() => {
    if (!lib) return;
    let stale = false;
    void lib
      .audio(id)
      .then(async (v) => {
        const imageRatio = v.imageUrl ? await ratioOf(v.imageUrl) : undefined;
        const course = audioCourse(
          {
            id: v.id,
            title: v.title,
            audioUrl: v.audio.url,
            imageUrl: v.imageUrl,
            imageRatio,
            data: v.data,
          },
          (await systemTheme()) ?? DEFAULT_THEME,
        );
        if (!stale) setStorage({ id: v.id, load: () => Promise.resolve(course) });
      })
      .catch((e: Error) => !stale && setError(e.message));
    return () => {
      stale = true;
    };
  }, [lib, id]);
  const exit = useMemo(
    () =>
      onExit ??
      (() => {
        if (history.length > 1) history.back();
        else go('#/kho');
      }),
    [onExit],
  );

  if (!lib) return <NeedSchool title="Audio" />;
  if (error)
    return (
      <div className="loading" role="alert" data-testid="audio-error">
        Không mở được: {error}{' '}
        <button type="button" className="ui-btn" onClick={exit}>
          Quay lại
        </button>
      </div>
    );
  if (!storage || storage.id !== id) return <div className="loading">Đang mở bài nghe…</div>;
  return (
    <Teach
      id={id}
      storage={storage}
      notes={notes}
      events={eventSink}
      prepare={themed}
      onExit={exit}
      embedded={embedded}
      frame="audio"
    />
  );
}
