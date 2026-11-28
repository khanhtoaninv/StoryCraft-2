// "Viết lại": hai bản đặt cạnh nhau (SPEC §11.7, bản 3.12; màn 3 bản phác). Bảng điểm hai bản theo từng tiêu chí,
// tô chỗ khác nhau; giáo viên chọn "Giữ bản này" hoặc "Dùng bản mới". Không tự thay.
import { useEffect, useRef, useState } from 'react';
import {
  changedSentences,
  scoreText,
  totalText,
  weakRows,
  type GradeView,
} from '../core/readingGrade';
import { bodyText, countWords, sentencesOf, type Block } from '../core/readingKit';
import { GOAL } from '../core/readingRubric';
import './reading-grade.css';

export interface Side {
  blocks: Block[];
  grade: GradeView;
}

function Article({
  blocks,
  other,
  mark,
  side,
}: {
  blocks: Block[];
  other: Block[];
  mark: boolean;
  side: 'old' | 'new';
}) {
  const changed = changedSentences(blocks, other);
  const list = sentencesOf(blocks);
  return (
    <>
      {blocks.map((b, n) => {
        const Tag = b.h === 1 ? 'h2' : b.h ? 'h3' : 'p';
        return (
          <Tag key={n}>
            {list
              .filter((s) => s.block === n)
              .map((s, i) => (
                <span key={i}>
                  {i > 0 && ' '}
                  {mark && changed.has(s.key) ? <mark data-side={side}>{s.text}</mark> : s.text}
                </span>
              ))}
          </Tag>
        );
      })}
    </>
  );
}

export function ReadingCompare({
  old,
  next,
  busy,
  onKeep,
  onUse,
}: {
  old: Side;
  next: Side;
  busy: boolean;
  onKeep: () => void;
  onUse: () => void;
}) {
  const [mark, setMark] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => root.current?.focus(), []);
  const cols = old.grade.rows.filter((r) => r.id !== GOAL);
  const fixed = weakRows(old.grade).map((r) => r.no);
  const of = (side: Side, id: string) => side.grade.rows.find((r) => r.id === id)?.score ?? null;
  const diff = Math.round((next.grade.score - old.grade.score) * 10) / 10;
  const column = (side: Side, name: string, isNew: boolean) => (
    <article className="cmp-text" data-new={isNew || undefined} aria-label={`Bản ${name}`}>
      <div className="cmp-text__head">
        <b>{name}</b>
        <span className="acc-muted">{countWords(bodyText(side.blocks))} từ</span>
        <span className="aud-grow" />
        <button
          type="button"
          className={`ui-btn ui-btn--${isNew ? 'primary' : 'line'}`}
          disabled={busy}
          data-testid={isNew ? 'reading-use-new' : 'reading-keep-old'}
          onClick={isNew ? onUse : onKeep}
        >
          {isNew ? 'Dùng bản mới' : 'Giữ bản này'}
        </button>
      </div>
      <Article
        blocks={side.blocks}
        other={isNew ? old.blocks : next.blocks}
        mark={mark}
        side={isNew ? 'new' : 'old'}
      />
    </article>
  );
  return (
    <div
      ref={root}
      className="cmp"
      role="region"
      aria-label="So hai bản"
      tabIndex={-1}
      data-testid="reading-compare"
    >
      <header className="cmp-head">
        <strong className="rd-title">Chọn bản nào?</strong>
        <span className="acc-muted">
          Bản mới viết theo nhận xét của tiêu chí {fixed.join(', ')}
        </span>
        <span className="aud-grow" />
        <label className="cmp-tick">
          <input type="checkbox" checked={mark} onChange={(e) => setMark(e.target.checked)} />
          Tô chỗ khác nhau
        </label>
      </header>
      <section className="cmp-scores" aria-label="Điểm hai bản">
        <table>
          <thead>
            <tr>
              <th>Bản</th>
              <th>Chung</th>
              {cols.map((r) => (
                <th key={r.id} title={r.name}>
                  {r.no}. {r.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[old, next].map((side, k) => (
              <tr key={k} data-new={k === 1 || undefined}>
                <th scope="row">{k ? 'Bản mới' : 'Đang có'}</th>
                <td>
                  <b className="cmp-total">{totalText(side.grade.score)}</b>
                  {k === 1 && diff !== 0 && (
                    <span className="cmp-diff" data-down={diff < 0 || undefined}>
                      {diff > 0 ? '▲' : '▼'} {scoreText(Math.abs(diff))}
                    </span>
                  )}
                </td>
                {cols.map((r) => {
                  const v = of(side, r.id);
                  const was = of(old, r.id);
                  const move = k === 1 && v !== null && was !== null ? Math.sign(v - was) : 0;
                  return (
                    <td key={r.id}>
                      {move > 0 ? <b>{scoreText(v!)}</b> : v === null ? '–' : scoreText(v)}
                      {move !== 0 && (
                        <span className="cmp-diff" data-down={move < 0 || undefined}>
                          {move > 0 ? '▲' : '▼'}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <div className="cmp-two">
        {column(old, 'Đang có', false)}
        {column(next, 'Bản mới', true)}
      </div>
      <p className="cmp-note">
        Bản không được chọn bị bỏ. Bài đã có âm, từ mới hoặc ảnh thì app hỏi trước khi thay.
      </p>
    </div>
  );
}
