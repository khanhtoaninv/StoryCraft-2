// Khung nền của khung tương tác (SPEC §11.8 "Vận hành: khung hiển thị"): nội dung đi cùng nhau nằm chung một
// khung, cùng kiểu (nền, viền, bo góc, bóng theo theme) với khung quiz.
import type { CSSProperties } from 'react';
import type { Course } from '../../core/types';
import { typeOf } from '../../core/typeScale';
import { DEFAULT_SCALE, lookVars } from '../card/model';
import { AUDIO_DENSITY } from './audioFrame';
import type { FrameRect } from './types';

export function FramePanels({ course, rects }: { course: Course; rects: FrameRect[] }) {
  // Lấy đúng biến của Quiz Card để hai khung giống nhau ở mọi theme.
  const { vars } = lookVars(
    course.theme,
    course.frame,
    // Hệ số của quiz theo cỡ chữ slide, để bo góc, viền bằng nhau.
    DEFAULT_SCALE,
    undefined,
    'quiz',
    typeOf(course.theme)?.density[AUDIO_DENSITY],
  );
  return (
    <>
      {rects.map((r) => (
        <div
          key={`${r.x}:${r.w}`}
          className="lt-framepanel"
          data-testid="frame-panel"
          aria-hidden="true"
          style={{ ...(vars as CSSProperties), left: r.x, top: r.y, width: r.w, height: r.h }}
        />
      ))}
    </>
  );
}
