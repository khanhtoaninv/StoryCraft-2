// Thư viện Content Card / Quiz Card (SPEC §8.3): chọn dạng rồi chọn mẫu; ảnh thu nhỏ vẽ theo theme của course.
// Khung thư viện là UI của app (token --ui-*); chỉ phần ảnh thu nhỏ dùng theme bài giảng.
import { useEffect, useMemo, useState } from 'react';
import type { Course, Layer, Obj, Template } from '../core/types';
import { CardView } from '../lecture/card/CardView';
import { CARD_FORMS, makeCard, presetsOf, type CardForm } from '../lecture/card/model';
import type { QuizForm } from '../lecture/card/quiz';
import { makeQuiz, QUIZ_FORMS, quizPresetsOf } from '../lecture/card/quizModel';
import { QuizView } from '../lecture/card/QuizView';
import { unit } from '../lecture/theme';
import { IconButton } from '../ui/IconButton';
import { allTemplates, deleteTemplate, insertCard, insertQuiz, insertTemplate } from './commands';
import { useTemplateLib } from './templateLib';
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

export function CardLibrary({
  kind,
  onClose,
}: {
  kind: 'contentCard' | 'quizCard';
  onClose: () => void;
}) {
  const course = useEditor((s) => s.course)!;
  const forms: { id: string; label: string }[] = kind === 'contentCard' ? CARD_FORMS : QUIZ_FORMS;
  const [tab, setTab] = useState<string>(forms[0].id);
  const [, bump] = useState(0);
  useTemplateLib();
  const mine: Template[] = allTemplates(kind);
  const presets =
    tab === 'mine'
      ? []
      : kind === 'contentCard'
        ? presetsOf(tab as CardForm)
        : quizPresetsOf(tab as QuizForm);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  const title = kind === 'contentCard' ? 'Thư viện Content Card' : 'Thư viện Quiz Card';
  return (
    <div className="ui-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="ui-dialog cl"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-testid="card-library"
      >
        <div className="cl-head">
          <h2 className="ui-dialog__title">{title}</h2>
          <IconButton icon="close" label="Đóng thư viện" onClick={onClose} />
        </div>
        <div className="cl-tabs" role="tablist" aria-label="Dạng">
          {[...forms, { id: 'mine', label: `Mẫu của tôi (${mine.length})` }].map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={tab === f.id}
              className="cl-tab"
              onClick={() => setTab(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="cl-grid" role="tabpanel">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              className="cl-item"
              data-preset={p.id}
              onClick={() => {
                if (kind === 'contentCard') insertCard(p.id);
                else insertQuiz(p.id);
                onClose();
              }}
            >
              <PresetThumb kind={kind} presetId={p.id} size={p.size} />
              <span className="cl-item__name">{p.name}</span>
            </button>
          ))}
          {tab === 'mine' && mine.length === 0 && (
            <p className="empty">
              Chưa có mẫu. Chọn một card rồi bấm "Lưu vào Mẫu của tôi" ở Panel.
            </p>
          )}
          {tab === 'mine' &&
            mine.map((t) => (
              <div key={t.id} className="cl-mine">
                <button
                  type="button"
                  className="cl-item"
                  data-template={t.id}
                  onClick={() => {
                    insertTemplate(t.id);
                    onClose();
                  }}
                >
                  {t.objects?.[0] && <CardThumb course={course} obj={t.objects[0]} />}
                  <span className="cl-item__name">{t.name}</span>
                </button>
                <IconButton
                  icon="trash"
                  label={`Xóa mẫu ${t.name}`}
                  onClick={() => void deleteTemplate(t.id).then(() => bump((n) => n + 1))}
                />
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
