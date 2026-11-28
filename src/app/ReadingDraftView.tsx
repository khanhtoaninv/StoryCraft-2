// Màn 2 của bước 1 (SPEC "Reading: giao diện theo bản phác"): thanh "Cách soạn" và bản đọc chỉ xem, tô câu của tiêu
// chí đang mở và câu có cảnh báo soát; số nguồn cuối câu chỉ hiện ở bản xem trước.
import type { ReactNode } from 'react';
import { COMPOSE_LEVELS, FOCUS_MAX, ISSUE_NAME, wordsShown } from '../core/readingCompose';
import type { CodeCheck, Review } from '../core/readingCompose';
import { targetList } from '../core/readingGrade';
import { sentencesOf, type Block } from '../core/readingKit';
import type { ReadingChoices } from '../core/serverLib';
import { ReadingPop } from './ReadingPop';
import './reading-grade.css';

export interface Plan {
  level?: string;
  genre?: string;
  focus?: string;
  targets?: string[];
}

function Pill({
  name,
  value,
  tid,
  children,
}: {
  name: string;
  value: ReactNode;
  tid: string;
  children: (close: () => void) => ReactNode;
}) {
  return (
    <ReadingPop
      face={
        <>
          <span className="acc-muted">{name}</span> {value} ▾
        </>
      }
      name={name}
      button={{ className: 'rd-pill', 'data-testid': tid }}
    >
      {children}
    </ReadingPop>
  );
}

/** Thanh "Cách soạn": bốn viên bấm để sửa, rồi các nút của màn. */
export function PlanBar({
  plan,
  choices,
  set,
  actions,
}: {
  plan: Plan;
  choices: ReadingChoices;
  set: (v: Plan) => void;
  actions: ReactNode;
}) {
  const rule = choices.levels.find((l) => l.level === plan.level);
  const genre = choices.genres.find((g) => g.id === plan.genre);
  const targets = plan.targets ?? [];
  return (
    <section className="rd-bar" aria-label="Cách soạn" data-testid="reading-plan">
      <Pill
        name="Cấp"
        tid="reading-plan-level"
        value={
          <>
            <b>{plan.level ?? 'chưa chọn'}</b>
            {rule ? ` · ${wordsShown(rule)} từ` : ''}
          </>
        }
      >
        {(close) => (
          <div className="rd-seg rd-pop__wide" role="radiogroup" aria-label="Cấp của bài">
            {COMPOSE_LEVELS.map((l) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={plan.level === l}
                className="rd-seg__item"
                data-testid={`reading-plan-to-${l.replace(' ', '')}`}
                onClick={() => {
                  set({ level: l });
                  close();
                }}
              >
                {l}
              </button>
            ))}
          </div>
        )}
      </Pill>
      <Pill name="Thể loại" tid="reading-plan-genre" value={<b>{genre?.name ?? 'chưa chọn'}</b>}>
        {(close) => (
          <div className="rd-pop__list">
            {choices.genres.map((g) => (
              <button
                key={g.id}
                type="button"
                className="ui-btn"
                aria-pressed={plan.genre === g.id}
                onClick={() => {
                  set({ genre: g.id });
                  close();
                }}
              >
                {g.name}
              </button>
            ))}
          </div>
        )}
      </Pill>
      <Pill name="Trọng tâm" tid="reading-plan-focus" value={plan.focus || 'không'}>
        {() => (
          <input
            className="ui-input rd-pop__wide"
            aria-label="Trọng tâm"
            maxLength={FOCUS_MAX}
            value={plan.focus ?? ''}
            data-own-undo
            onChange={(e) => set({ focus: e.target.value.replace(/[\r\n]+/g, ' ') })}
          />
        )}
      </Pill>
      <Pill name="Cần học" tid="reading-plan-targets" value={<b>{targets.length} mục</b>}>
        {(close) => (
          <TargetsBox
            value={targets}
            done={(v) => {
              set({ targets: v });
              close();
            }}
          />
        )}
      </Pill>
      <span className="aud-grow" />
      {actions}
    </section>
  );
}

function TargetsBox({ value, done }: { value: string[]; done: (v: string[]) => void }) {
  return (
    <form
      className="rd-pop__list rd-pop__wide"
      onSubmit={(e) => {
        e.preventDefault();
        done(targetList(new FormData(e.currentTarget).get('targets')));
      }}
    >
      <label className="rd-field">
        <span className="rd-field__label">Từ / cấu trúc cần học (mỗi dòng một mục)</span>
        <textarea
          name="targets"
          className="ui-input ev-area"
          rows={4}
          defaultValue={value.join('\n')}
          data-own-undo
          data-testid="reading-plan-targets-text"
        />
      </label>
      <button type="submit" className="ui-btn ui-btn--soft" data-testid="reading-plan-targets-ok">
        Xong
      </button>
    </form>
  );
}

/** Bài chỉ đọc ở cột giữa. */
export function ReadingMarked({
  blocks,
  focus,
  code,
  review,
  source,
}: {
  blocks: Block[];
  /** Câu (khóa) của tiêu chí đang mở. */
  focus: Set<string>;
  /** Bản xem trước: kết quả soát. */
  code?: CodeCheck | null;
  review?: Review | null;
  source: string;
}) {
  const list = sentencesOf(blocks);
  return (
    <article className="rd-read" data-testid="reading-current">
      {blocks.map((b, n) => {
        const Tag = b.h === 1 ? 'h1' : b.h === 2 ? 'h2' : b.h === 3 ? 'h3' : 'p';
        return (
          <Tag key={n}>
            {list.map((s, i) => {
              if (s.block !== n) return null;
              const why = [
                ...(code?.unknown
                  .filter((u) => u.sentence === i)
                  .map((u) => `"${u.token}" không có trong tư liệu`) ?? []),
                ...(review?.issues
                  .filter((x) => x.sentence === i)
                  .map((x) => `${ISSUE_NAME[x.kind]}${x.reason ? `: ${x.reason}` : ''}`) ?? []),
              ];
              const from = review?.from[i] ?? [];
              return (
                <span key={i}>
                  <span
                    className="rd-s"
                    data-focus={focus.has(s.key) || undefined}
                    data-warn={why.length ? '' : undefined}
                    title={why.join('; ') || undefined}
                  >
                    {s.text}
                  </span>
                  {from.length > 0 && <sup title="Lấy từ nguồn">[{from.join(', ')}]</sup>}{' '}
                </span>
              );
            })}
          </Tag>
        );
      })}
      {source && <p className="rd-read__source">{source}</p>}
    </article>
  );
}
