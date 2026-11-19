// Ảnh thu nhỏ của Content Card / Quiz Card (SPEC §8.3): vẽ thật theo theme của course rồi thu lại. Dùng ở
// Thư viện mẫu (mốc 10 đợt 3) và lưới mẫu trên Panel.
import { useMemo } from 'react';
import type { Course, Layer, Obj } from '../core/types';
import { CardView } from '../lecture/card/CardView';
import { makeCard } from '../lecture/card/model';
import { makeQuiz } from '../lecture/card/quizModel';
import { QuizView } from '../lecture/card/QuizView';
import { unit } from '../lecture/theme';
import { useEditor } from './ctx';

const NO_LAYER: Layer = { id: '', name: '', base: false, kind: 'normal', objects: [] };

/** Ảnh thu nhỏ của một card / quiz: vẽ thật bằng theme rồi thu lại. */
export function CardThumb({
  course,
  obj,
  width = 168,
}: {
  course: Course;
  obj: Obj;
  width?: number;
}) {
  const k = width / obj.w;
  const env = { obj, ctx: { course, layer: NO_LAYER, play: true }, live: false, sample: true };
  return (
    <div className="cl-thumb" style={{ width, height: Math.round(obj.h * k) }} aria-hidden="true">
      <div
        data-lecture="thumb"
        style={{ width: obj.w, height: obj.h, transform: `scale(${k})`, transformOrigin: '0 0' }}
      >
        {obj.type === 'contentCard' ? <CardView env={env} /> : <QuizView env={env} />}
      </div>
    </div>
  );
}

function thumbObj(
  kind: 'contentCard' | 'quizCard',
  presetId: string,
  size: [number, number],
  u: number,
): Obj {
  return {
    id: `thumb_${presetId}`,
    type: kind,
    name: '',
    x: 0,
    y: 0,
    w: size[0] * u,
    h: size[1] * u,
    ...(kind === 'contentCard'
      ? { card: makeCard(presetId) as never }
      : { quiz: makeQuiz(presetId) as never }),
  };
}

/** Ảnh thu nhỏ của một mẫu có sẵn (dùng ở thư viện và ở lưới mẫu trên Panel). */
export function PresetThumb({
  kind,
  presetId,
  size,
  width,
}: {
  kind: 'contentCard' | 'quizCard';
  presetId: string;
  size: [number, number];
  width?: number;
}) {
  const course = useEditor((s) => s.course)!;
  const u = unit(course.frame);
  const obj = useMemo(() => thumbObj(kind, presetId, size, u), [kind, presetId, size, u]);
  return <CardThumb course={course} obj={obj} width={width} />;
}
