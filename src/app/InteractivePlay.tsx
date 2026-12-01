// Phần chung của "Dạy" một tài nguyên tương tác (SPEC §11.7): đọc mục, dựng course tạm, chạy bằng trình dạy.
import { useEffect, useMemo, useState } from 'react';
import type { LibApi } from '../core/serverLib';
import type { Course } from '../core/types';
import type { FrameType } from '../lecture/frame/registry';
import { Teach } from '../player/Teach';
import { go } from './accountRoutes';
import { eventSink, libApi, notes } from './ctx';
import { NeedSchool } from './KhoBai';
import { themed } from './systemTheme';
import './account.css';

export function InteractivePlay({
  id,
  frame,
  name,
  build,
  embedded,
  noBar,
  onExit,
}: {
  id: string;
  frame: FrameType;
  /** Tên loại, để báo trạng thái. */
  name: string;
  /** Dựng course tạm của mục. Phải là hàm cố định. */
  build: (lib: LibApi, id: string) => Promise<Course>;
  /** Nhúng trong màn buổi. */
  embedded?: boolean;
  /** Bỏ thanh công cụ dưới của trình dạy. */
  noBar?: boolean;
  onExit?: () => void;
}) {
  const lib = libApi();
  const [error, setError] = useState<string | null>(null);
  const [storage, setStorage] = useState<{ id: string; load: () => Promise<unknown> } | null>(null);
  useEffect(() => {
    if (!lib) return;
    let stale = false;
    void build(lib, id)
      .then((course) => {
        if (!stale) setStorage({ id, load: () => Promise.resolve(course) });
      })
      .catch((e: Error) => !stale && setError(e.message));
    return () => {
      stale = true;
    };
  }, [lib, id, build]);
  const exit = useMemo(
    () =>
      onExit ??
      (() => {
        if (history.length > 1) history.back();
        else go('#/kho');
      }),
    [onExit],
  );

  if (!lib) return <NeedSchool title={name} />;
  if (error)
    return (
      <div className="loading" role="alert" data-testid={`${frame}-error`}>
        Không mở được: {error}{' '}
        <button type="button" className="ui-btn" onClick={exit}>
          Quay lại
        </button>
      </div>
    );
  if (!storage || storage.id !== id)
    return <div className="loading">Đang mở {name.toLowerCase()}…</div>;
  return (
    <Teach
      id={id}
      storage={storage}
      notes={notes}
      events={eventSink}
      prepare={themed}
      onExit={exit}
      embedded={embedded}
      frame={frame}
      noBar={noBar}
    />
  );
}
