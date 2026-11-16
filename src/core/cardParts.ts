// Cấp chọn bên trong Quiz Card (SPEC §8.5.1): giá trị `part` nào thuộc cấp Câu / Đáp án.
// Không phụ thuộc lớp bài giảng để kho trạng thái dùng được.

/** `part` của cấp Âm thanh của card (đợt dùng thử C1-03): mọi thứ về âm của card nằm ở một cấp riêng. */
export const CARD_SOUND = 'sound';
/** `part` của cấp Câu khi không trỏ vào mục nào của câu. */
export const QUESTION_LEVEL = 'ques';
/** Phần của Quiz Card thuộc về câu đang hiện (bấm → cấp Câu, mở đúng mục). */
export const QUIZ_Q_PARTS = ['q', 'img', 'aud', 'opts', 'hint', 'expl'];

/** `part` đang ở cấp Câu hoặc cấp Đáp án của Quiz Card. */
export function isQuestionPart(part: string | null | undefined): boolean {
  if (!part) return false;
  return part === QUESTION_LEVEL || QUIZ_Q_PARTS.includes(part) || part.startsWith('opt:');
}
