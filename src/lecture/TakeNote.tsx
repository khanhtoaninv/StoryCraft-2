// Take note của layer bài học (SPEC §6.12): ghi chú riêng của từng giáo viên, lưu ở kho riêng theo tài
// khoản (ngoài course). Tệp này có phần đọc / ghi dùng chung cho Panel và trình dạy, và trình soạn
// Take note ngay trong khung bài học khi dạy (giao diện lấy từ token theme).
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import type { NoteBox } from '../core/storage';
import type { Course, Layer } from '../core/types';
import { DocEditor } from './DocEditor';
import { docSizes } from './FloatView';
import { HeaderTag } from './LessonHeader';
import { LESSON_BTN, LESSON_MENU_INSET } from './lessonLayout';
import { CONTROL_PX } from './LayerMedia';
import { colorOf, fontFamily, unit } from './theme';

export type NoteStatus = 'idle' | 'saving' | 'saved' | 'error';
export interface TakeNote {
  /** Nội dung đang có. */
  body: string;
  /** Đã đọc xong từ kho. */
  loaded: boolean;
  status: NoteStatus;
  /** false = kho chỉ giữ trong bộ nhớ: ghi chú mất khi tải lại trang. */
  persistent: boolean;
  fresh: () => string;
  save: (body: string) => void;
  /** Ghi tạm bản đang gõ vào kho (không đổi `body`). */
  draft: (body: string) => void;
}

/**
 * Các trình soạn đang mở cùng một ghi chú (Panel và trình soạn tại chỗ trên màn thao tác): bên này
 * lưu thì bên kia nhận nội dung mới, không ghi đè nhau bằng bản cũ.
 */
const noteBus = new Map<string, Set<(body: string, from: object) => void>>();

/** Đọc và ghi Take note của một bài học cho tài khoản hiện hành. */
export function useTakeNote(box: NoteBox, courseId: string, lessonId: string): TakeNote {
  const { storage, account } = box;
  const [state, setState] = useState<{ key: string; body: string; status: NoteStatus } | null>(
    null,
  );
  const id = `${account}|${courseId}|${lessonId}`;
  const cur = state?.key === id ? state : null;
  const latest = useRef({ id, body: '' });
  const seq = useRef(0);
  const me = useRef({});

  useEffect(() => {
    const self = me.current;
    const onOther = (body: string, from: object) => {
      if (from === self) return;
      latest.current = { id, body };
      setState((s) => (s && s.key === id ? { ...s, body } : s));
    };
    const set = noteBus.get(id) ?? new Set();
    noteBus.set(id, set);
    set.add(onOther);
    return () => {
      set.delete(onOther);
      if (!set.size) noteBus.delete(id);
    };
  }, [id]);

  useEffect(() => {
    let stale = false;
    latest.current = { id, body: '' };
    const done = (body: string, status: NoteStatus) => {
      if (stale) return;
      latest.current = { id, body };
      setState({ key: id, body, status });
    };
    storage.load({ account, courseId, lessonId }).then(
      (body) => done(body, 'idle'),
      () => done('', 'error'),
    );
    return () => {
      stale = true;
    };
  }, [storage, account, courseId, lessonId, id]);

  const write = useCallback(
    (body: string, commit: boolean) => {
      const n = ++seq.current;
      const mark = (status: NoteStatus) =>
        setState((s) => (s && s.key === id && seq.current === n ? { ...s, status } : s));
      if (commit) {
        latest.current = { id, body };
        setState({ key: id, body, status: 'saving' });
        noteBus.get(id)?.forEach((fn) => fn(body, me.current));
      } else mark('saving');
      storage.save({ account, courseId, lessonId }, body).then(
        () => mark('saved'),
        () => mark('error'),
      );
    },
    [storage, account, courseId, lessonId, id],
  );

  return {
    body: cur?.body ?? '',
    loaded: !!cur,
    status: cur?.status ?? 'idle',
    persistent: storage.persistent,
    fresh: () => (latest.current.id === id ? latest.current.body : ''),
    save: (body) => write(body, true),
    draft: (body) => write(body, false),
  };
}

/** Dòng báo trạng thái lưu (SPEC §6.12): chặn lưu thì nói rõ ghi chú sẽ mất khi tải lại. */
export function noteStatusText(tn: Pick<TakeNote, 'status' | 'persistent' | 'loaded'>): string {
  if (tn.status === 'error')
    return 'Không lưu được: trình duyệt chặn lưu trên máy. Ghi chú sẽ mất khi tải lại trang.';
  if (!tn.persistent)
    return 'Trình duyệt không cho lưu trên máy: ghi chú sẽ mất khi tải lại trang.';
  if (!tn.loaded) return 'Đang mở ghi chú…';
  if (tn.status === 'saving') return 'Đang lưu…';
  if (tn.status === 'saved') return 'Đã lưu trên máy này.';
  return 'Tự lưu trên máy này.';
}

/**
 * Biến CSS của trình soạn trong khung bài giảng (lớp `lt-noteed`), lấy từ token theme: dùng cho Take
 * note khi dạy và trình soạn tại chỗ trên màn thao tác. `pad` = đệm của khung nội dung (px).
 */
export function noteEdVars(course: Course, pad: number): CSSProperties {
  const theme = course.theme;
  const u = unit(course.frame);
  const sz = docSizes(course);
  return {
    '--ne-p': `${sz.p}px`,
    '--ne-h3': `${sz.h3}px`,
    '--ne-h2': `${sz.h2}px`,
    '--ne-h1': `${sz.h1}px`,
    '--ne-pad': `${pad}px`,
    '--ne-gap': `${theme.tokens.space.sm * u}px`,
    // Ý kiến dùng thử 17/11/2026 (D4.1): thanh soạn cao bằng hai lần khoảng từ mép trên khung tới tâm
    // menu Task (cách mép `menuInset`, cao `CONTROL_PX`), để khung nhỏ chứa menu Task nằm chính giữa
    // chiều cao thanh; nút và icon to lên theo tỉ lệ (nút = 0,73 chiều cao thanh).
    '--ne-bar': `${(LESSON_MENU_INSET + CONTROL_PX / 2) * 2 * u}px`,
    '--ne-ctl': `${(LESSON_MENU_INSET + CONTROL_PX / 2) * 2 * 0.73 * u}px`,
    '--ne-r': `${(theme.tokens.radius.card ?? 0) * u * 0.4}px`,
    '--ne-line': colorOf(theme, 'line'),
    '--ne-muted': colorOf(theme, 'muted'),
    '--ne-danger': colorOf(theme, 'danger'),
    '--ne-bg': colorOf(
      theme,
      (theme.tokens.lesson as { frameBg?: string } | undefined)?.frameBg,
      'card',
    ),
    '--ne-head': fontFamily(theme.tokens.font.heading),
  } as CSSProperties;
}

/** Trình soạn Take note trong khung bài học khi dạy: phủ kín khung nội dung. */
export function TakeNotePane({
  course,
  lesson,
  notes,
  pad,
  head,
}: {
  course: Course;
  lesson: Layer;
  notes: NoteBox;
  /** Đệm của khung nội dung (px, đơn vị logic đã nhân). */
  pad: number;
  /** Đợt 20: course mới, thanh soạn là header chung (hộp [Take note], một hàng, chừa chỗ Focus bên phải). */
  head?: boolean;
}) {
  const theme = course.theme;
  const tn = useTakeNote(notes, course.id, lesson.id);
  const bad = tn.status === 'error' || !tn.persistent;
  const u = unit(course.frame);
  const vars: CSSProperties = head
    ? ({
        ...noteEdVars(course, pad),
        '--ne-headl': `${LESSON_MENU_INSET * u}px`,
        '--ne-headr': `${(LESSON_MENU_INSET + LESSON_BTN + 12) * u}px`,
      } as CSSProperties)
    : noteEdVars(course, pad);
  const tag = head ? <HeaderTag course={course} text="Take note" /> : undefined;
  const status = (
    <span
      className="lt-noteed__status"
      role="status"
      data-testid="takenote-status"
      data-status={tn.status}
      data-error={bad ? '1' : undefined}
      style={{ color: colorOf(theme, bad ? 'danger' : 'muted') }}
    >
      {noteStatusText(tn)}
    </span>
  );
  if (!tn.loaded)
    return (
      <div className="lt-noteed" style={vars} data-head={head ? '1' : undefined}>
        <div className="lt-noteed__bar">
          {tag}
          {status}
        </div>
      </div>
    );
  return (
    <DocEditor
      course={course}
      body={tn.body}
      fresh={tn.fresh}
      onSave={tn.save}
      onDraft={tn.draft}
      prefix="lt-noteed"
      label="Take note"
      placeholder="Viết ghi chú của bạn…"
      testId="takenote-blocks"
      style={vars}
      barEnd={status}
      barStart={tag}
      oneRow={head}
      head={head}
    />
  );
}
