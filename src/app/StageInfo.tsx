// Soạn Lesson plan / Take note tại chỗ trên màn thao tác (SPEC §6.12 bản 1.9): phủ kín khung nội
// dung của layer bài học bằng cùng trình soạn với Panel, giao diện theo token theme (lớp `lt-noteed`).
// Lesson plan lưu vào course qua hàm chỉnh sửa trung tâm; Take note lưu ở kho riêng theo tài khoản.
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import type { Course, Layer } from '../core/types';
import { lessonBounds, type LessonInfo } from '../lecture/LessonView';
import { DocLinkHost } from '../lecture/LinkView';
import { noteEdVars, noteStatusText, useTakeNote } from '../lecture/TakeNote';
import { colorOf, fontFamily } from '../lecture/theme';
import { notes } from './ctx';
import { infoEditStore } from './infoEdit';
import { AppDocEditor, PlanDoc, STAGE_SKIN } from './PanelNote';
import { infoTabStore } from './taskOps';

/** Task thông tin đang soạn tại chỗ của layer bài học `lessonId` (null = không soạn). */
export function useInfoEdit(lessonId: string | null | undefined): LessonInfo | null {
  const on = useSyncExternalStore(infoEditStore.subscribe, infoEditStore.get);
  const which = useSyncExternalStore(infoTabStore.subscribe, infoTabStore.get);
  return lessonId && on === lessonId ? which : null;
}

function TakeNoteDoc({ course, lesson, done }: { course: Course; lesson: Layer; done: ReactNode }) {
  const tn = useTakeNote(notes, course.id, lesson.id);
  const { pad } = lessonBounds(course, lesson);
  const bad = tn.status === 'error' || !tn.persistent;
  const status = (
    <>
      <span
        className="lt-noteed__status"
        role="status"
        data-testid="stage-takenote-status"
        data-status={tn.status}
        data-error={bad ? '1' : undefined}
        style={{ color: colorOf(course.theme, bad ? 'danger' : 'muted') }}
      >
        {noteStatusText(tn)}
      </span>
      {done}
    </>
  );
  if (!tn.loaded)
    return (
      <div className="lt-noteed" style={noteEdVars(course, pad)}>
        <div className="lt-noteed__bar">{status}</div>
      </div>
    );
  return (
    <AppDocEditor
      course={course}
      body={tn.body}
      fresh={tn.fresh}
      onSave={tn.save}
      onDraft={tn.draft}
      label="Take note"
      skin={STAGE_SKIN}
      style={noteEdVars(course, pad)}
      barEnd={status}
    />
  );
}

export function StageInfoEditor({
  course,
  lesson,
  which,
}: {
  course: Course;
  lesson: Layer;
  which: LessonInfo;
}) {
  const { box, radius, pad, bg } = lessonBounds(course, lesson);
  // Đồng bộ 10, D4.1: bỏ nút Xong. Nội dung lưu theo từng lần sửa (rời ô thì lưu); thoát bằng Esc hoặc bấm ra
  // ngoài trình soạn. Esc: rời ô đang gõ trước (để lưu) rồi mới đóng.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const box = document.querySelector('[data-testid="stage-info"]');
      const active = document.activeElement as HTMLElement | null;
      if (box && active && box.contains(active)) active.blur();
      requestAnimationFrame(() => infoEditStore.set(null));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const done = null;
  return (
    // `data-chrome`: màn thao tác không coi bấm trong trình soạn là chọn / kéo đối tượng.
    <div
      className="lt-lesson__panel"
      role="region"
      aria-label={`Soạn ${which === 'plan' ? 'Lesson plan' : 'Take note'} tại chỗ`}
      data-chrome
      data-testid="stage-info"
      data-info={which}
      style={{
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        borderRadius: radius,
        background: bg,
        color: colorOf(course.theme, 'ink'),
        fontFamily: fontFamily(course.theme.tokens.font.body),
      }}
    >
      {/* Đồng bộ 10, D4.3c: Ctrl + bấm liên kết khi đang soạn tại chỗ thì mở liên kết. */}
      <DocLinkHost theme={course.theme}>
        {which === 'plan' ? (
          <PlanDoc
            key={lesson.id}
            layer={lesson}
            skin={STAGE_SKIN}
            style={noteEdVars(course, pad)}
            barEnd={done}
          />
        ) : (
          <TakeNoteDoc key={lesson.id} course={course} lesson={lesson} done={done} />
        )}
      </DocLinkHost>
    </div>
  );
}
