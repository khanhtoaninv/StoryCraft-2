// Cấp chọn của Content Card / Quiz Card (SPEC §8.5.1): Card › Phần; Quiz Card › Phần hoặc
// Quiz Card › Câu n › Đáp án k. Suy ra từ `part` của trình soạn, không thêm trạng thái mới.
import { CARD_SOUND, isQuestionPart, QUIZ_Q_PARTS } from '../core/cardParts';
import type { Obj } from '../core/types';
import { diagramTexts, FORM_PARTS, type CardData } from '../lecture/card/model';
import type { QuizData } from '../lecture/card/quiz';
import { QUIZ_PARTS } from '../lecture/card/quizModel';

export type CardLevel =
  | { level: 'card' }
  /** Một phần của card (kể cả cột của So sánh, ô của Sơ đồ, mặt của Flashcard). */
  | { level: 'part'; part: string; label: string; switchable: boolean }
  /** Câu đang hiện của Quiz Card; `focus` = mục cần mở (q, img, aud, opts, hint, expl). */
  | { level: 'question'; at: number; focus: string | null }
  | { level: 'option'; at: number; index: number; id: string };

const CARD: CardLevel = { level: 'card' };

/** Câu đang hiện của Quiz Card (chỉ số hợp lệ). */
export function questionAt(o: Obj, shown: Record<string, number>): number {
  const n = (o.quiz as unknown as QuizData | undefined)?.questions?.length ?? 0;
  return Math.min(Math.max(0, n - 1), Math.max(0, shown[o.id] ?? 0));
}

/** Chữ cái của đáp án thứ `i` (A, B, C…). */
export const optionLetter = (i: number) => String.fromCharCode(65 + (i % 26));

export function cardLevel(
  o: Obj | null | undefined,
  part: string | null,
  shown: Record<string, number> = {},
): CardLevel {
  if (!o || !part) return CARD;
  // Cấp Âm thanh của card: bấm nút loa trên màn thao tác hoặc mục Âm thanh ở Panel card đều tới đây.
  if (part === CARD_SOUND && (o.type === 'contentCard' || o.type === 'quizCard'))
    return { level: 'part', part, label: 'Âm thanh', switchable: false };
  if (o.type === 'contentCard') {
    const card = o.card as unknown as CardData | undefined;
    if (!card) return CARD;
    const def = FORM_PARTS[card.form]?.find((d) => d.key === part);
    if (def) return { level: 'part', part, label: def.label, switchable: true };
    const [kind, index] = part.split(':');
    const i = Number(index);
    if (kind === 'col' && card.compare?.cols[i])
      return { level: 'part', part, label: `Cột ${i + 1}`, switchable: false };
    if (kind === 'node' && card.diagram && i >= 0 && i < diagramTexts(card.diagram).length)
      return { level: 'part', part, label: `Ô ${i + 1}`, switchable: false };
    if ((part === 'front' || part === 'back') && card.flash)
      return {
        level: 'part',
        part,
        label: part === 'front' ? 'Mặt trước' : 'Mặt sau',
        switchable: false,
      };
    return CARD;
  }
  if (o.type === 'quizCard') {
    const quiz = o.quiz as unknown as QuizData | undefined;
    if (!quiz) return CARD;
    if (isQuestionPart(part)) {
      const at = questionAt(o, shown);
      if (part.startsWith('opt:')) {
        const id = part.slice(4);
        const index = (quiz.questions[at]?.options ?? []).findIndex((x) => x.id === id);
        if (index >= 0) return { level: 'option', at, index, id };
        return { level: 'question', at, focus: 'opts' };
      }
      return { level: 'question', at, focus: QUIZ_Q_PARTS.includes(part) ? part : null };
    }
    const def = QUIZ_PARTS.find((d) => d.key === part);
    if (def) return { level: 'part', part, label: def.label, switchable: true };
  }
  return CARD;
}
