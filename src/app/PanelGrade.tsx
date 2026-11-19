// Ô chấm có biến thể (mốc 10 đợt 5; kế hoạch mốc 10 mục 7): phần bỏ qua, từ khóa theo nhóm biến thể,
// gợi ý biến thể phổ biến dạng ô tích (chỉ thêm khi người soạn tích). Dùng cho câu Viết, ô Điền của Quiz
// Card, Text Entry, ô trống của FreeQuiz.
import { ignoreOf, suggestVariants, type Grade } from '../core/gradeText';
import { CheckField, NumberField, Row, Segmented } from '../ui/fields';

/** Bỏ các khóa rỗng; không còn gì thì trả undefined (vắng mặt = hành vi cũ). */
export function cleanGrade(g: Grade): Grade | undefined {
  const out: Grade = {};
  if (g.accept?.length) out.accept = g.accept;
  const kws = (g.keywords ?? []).map((k) => k.filter(Boolean)).filter((k) => k.length);
  if (kws.length) out.keywords = kws;
  if (kws.length && typeof g.need === 'number' && g.need < kws.length) out.need = g.need;
  if (g.ignore && Object.keys(g.ignore).length) out.ignore = g.ignore;
  return Object.keys(out).length ? out : undefined;
}

/** Từ khóa dạng chữ: mỗi dòng một nhóm, biến thể cách "|". */
export const keywordsText = (g: Grade | undefined) =>
  (g?.keywords ?? []).map((k) => k.join(' | ')).join('\n');
export const parseKeywords = (v: string): string[][] =>
  v
    .split('\n')
    .map((line) =>
      line
        .split('|')
        .map((x) => x.trim())
        .filter(Boolean),
    )
    .filter((k) => k.length);

export function AnswerCheck({
  grade,
  caseSensitive,
  onChange,
  keywords = false,
  answers,
  onAddAnswer,
}: {
  grade: Grade | undefined;
  /** `caseSensitive` của dữ liệu cũ (hoa / thường có ô riêng ở Panel). */
  caseSensitive?: boolean;
  onChange: (g: Grade | undefined) => void;
  /** Có ô từ khóa (câu Viết, Text Entry); ô Điền chỉ có phần bỏ qua. */
  keywords?: boolean;
  /** Đáp án hiện có, để gợi ý biến thể. */
  answers?: string[];
  onAddAnswer?: (v: string) => void;
}) {
  const ig = ignoreOf(grade, caseSensitive);
  const set = (patch: Partial<Grade>) => onChange(cleanGrade({ ...(grade ?? {}), ...patch }));
  const setIgnore = (k: 'space' | 'punct' | 'quotes', v: boolean) =>
    set({ ignore: { ...(grade?.ignore ?? {}), [k]: v } });
  const kws = grade?.keywords ?? [];
  const have = new Set((answers ?? []).map((a) => a.trim()));
  const tips = [...new Set((answers ?? []).flatMap(suggestVariants))].filter((v) => !have.has(v));
  return (
    <div role="group" aria-label="Chấm">
      <Row label="Bỏ qua">
        <div className="pg-checks">
          <CheckField
            label="Bỏ qua khoảng trắng thừa"
            text="Khoảng trắng thừa"
            checked={ig.space}
            onChange={(v) => setIgnore('space', v)}
          />
          <CheckField
            label="Bỏ qua dấu câu"
            text="Dấu câu"
            checked={ig.punct}
            onChange={(v) => setIgnore('punct', v)}
          />
          <CheckField
            label="Nháy thẳng bằng nháy cong"
            text="Nháy thẳng = nháy cong"
            checked={ig.quotes}
            onChange={(v) => setIgnore('quotes', v)}
          />
        </div>
      </Row>
      {keywords && (
        <>
          <textarea
            key={keywordsText(grade)}
            className="ui-input pn-text"
            aria-label="Từ khóa (mỗi dòng một nhóm, biến thể cách |)"
            placeholder={'Từ khóa, mỗi dòng một nhóm\nví dụ: cave | caves'}
            rows={2}
            defaultValue={keywordsText(grade)}
            onBlur={(e) =>
              e.currentTarget.value !== keywordsText(grade) &&
              set({ keywords: parseKeywords(e.currentTarget.value) })
            }
          />
          {kws.length > 1 && (
            <Row label="Cần">
              <Segmented<'all' | 'some'>
                label="Số từ khóa cần có"
                value={typeof grade?.need === 'number' ? 'some' : 'all'}
                options={[
                  { value: 'all', label: 'Đủ tất cả' },
                  { value: 'some', label: 'Ít nhất' },
                ]}
                onChange={(v) => set({ need: v === 'all' ? undefined : kws.length - 1 })}
              />
              {typeof grade?.need === 'number' && (
                <NumberField
                  label="Số nhóm từ khóa ít nhất"
                  value={grade.need}
                  min={1}
                  max={kws.length}
                  onChange={(n) => set({ need: n })}
                />
              )}
            </Row>
          )}
          {kws.length > 0 && (
            <p className="empty">Câu trả lời đúng khi trùng một đáp án, hoặc có đủ từ khóa.</p>
          )}
        </>
      )}
      {onAddAnswer && tips.length > 0 && (
        <div role="group" aria-label="Gợi ý biến thể" className="pg-tips">
          <span className="pg-tips__title">Gợi ý biến thể (tích để thêm)</span>
          {tips.map((v) => (
            <CheckField
              key={v}
              label={`Thêm biến thể ${v}`}
              text={v}
              checked={false}
              onChange={(on) => on && onAddAnswer(v)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
