// "Bài trình duyệt" của Kiểm duyệt dạng bảng (SPEC §11.3 bản 3.12; màn 4 bản phác): thêm cột "Cấp · Thể loại",
// "Đánh giá"; bấm ô đánh giá mở khung bên phải có "Cần xem trước", điểm từng tiêu chí và nút quyết định.
import type { ReactNode } from 'react';
import { LABEL_NAME, scoreText, totalText, type GradeView } from '../core/readingGrade';
import { GOAL } from '../core/readingRubric';
import { KIND_NAME, type MyItem } from '../core/serverLib';
import { Icon } from '../ui/Icon';
import { libDay } from './LibCards';
import { GradeChip } from './ReadingEval';
import './reading-grade.css';

export function ReviewTable({
  list,
  open,
  onGrade,
  onRun,
  actions,
  busy,
}: {
  list: MyItem[];
  /** Mục đang mở khung đánh giá. */
  open: string | null;
  onGrade: (id: string) => void;
  /** "Chấm bài" cho mục chưa chấm. */
  onRun: (x: MyItem) => void;
  actions: (x: MyItem) => ReactNode;
  busy: boolean;
}) {
  return (
    <div className="kd-table">
      <table>
        <thead>
          <tr>
            <th>Bài</th>
            <th>Người gửi</th>
            <th>Cấp · Thể loại</th>
            <th>Đánh giá</th>
            <th aria-label="Thao tác" />
          </tr>
        </thead>
        <tbody>
          {list.map((x) => (
            <tr
              key={x.id}
              data-testid="review-item"
              data-id={x.id}
              data-open={open === x.id || undefined}
            >
              <td>
                <b>{x.title}</b>
                <span className="acc-muted">
                  {KIND_NAME[x.kind]} · gửi {libDay(x.submittedAt ?? x.updatedAt)}
                  {x.allChildren ? ` · ${x.allChildren} mục con` : ''}
                </span>
              </td>
              <td>{x.ownerName}</td>
              <td>
                {x.reading
                  ? [x.reading.level, x.reading.genre].filter(Boolean).join(' · ') || '–'
                  : '–'}
              </td>
              <td>
                {!x.reading ? (
                  '–'
                ) : (
                  <span className="kd-grade">
                    <GradeChip
                      grade={x.reading.grade}
                      open={open === x.id}
                      onOpen={x.reading.grade ? () => onGrade(x.id) : undefined}
                    />
                    {!x.reading.grade && (
                      <button
                        type="button"
                        className="ui-btn kd-run"
                        disabled={busy}
                        data-testid="review-grade"
                        onClick={() => onRun(x)}
                      >
                        Chấm bài
                      </button>
                    )}
                  </span>
                )}
              </td>
              <td>
                <span className="kd-acts">{actions(x)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ReviewGradeSide({
  title,
  grade,
  onClose,
  onRead,
  onBack,
  onApprove,
  rerun,
}: {
  title: string;
  grade: GradeView;
  onClose: () => void;
  onRead: () => void;
  onBack: () => void;
  onApprove: () => void;
  rerun: () => void;
}) {
  const old = grade.oldText ? 'Điểm cũ' : grade.oldCriteria ? 'Chấm theo tiêu chí cũ' : '';
  const quote = grade.rows.find((r) => r.quote && r.score !== null && r.score < 8)?.quote;
  return (
    <aside className="kd-side" aria-label="Kết quả đánh giá" data-testid="review-grade-side">
      <div className="kd-side__top">
        <span className="ev-score">{totalText(grade.score)}</span>
        <div>
          <b>{title}</b>
          <div className="kd-label" data-label={grade.label}>
            {{ pass: '✓', review: '!', fail: '✕' }[grade.label]} {LABEL_NAME[grade.label]}
          </div>
        </div>
        <button type="button" className="ui-btn ui-btn--soft" aria-label="Đóng" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      {old && (
        <p className="acc-row">
          <span className="ev-old">{old}</span>
          <button type="button" className="ui-btn ui-btn--line" onClick={rerun}>
            Chấm lại
          </button>
        </p>
      )}
      {grade.look && (
        <p className="kd-look" data-testid="review-look">
          <b>Cần xem trước:</b> {grade.look}
        </p>
      )}
      {grade.noSources && <p className="acc-muted">Chưa đối chiếu tư liệu</p>}
      <dl className="kd-scores">
        {grade.rows
          .filter((r) => r.id !== GOAL)
          .map((r) => (
            <div key={r.id} data-na={r.score === null || undefined}>
              <dt>
                {r.no}. {r.name}
                {r.score === null ? ' (không áp dụng)' : ''}
                {r.note && <span className="acc-muted"> {r.note}</span>}
              </dt>
              <dd data-low={(r.score !== null && r.score < 8) || undefined}>
                {r.score === null ? '–' : scoreText(r.score)}
              </dd>
            </div>
          ))}
      </dl>
      {quote && <span className="ev-quote">“{quote}”</span>}
      {!!grade.flags.length && <p className="acc-muted">Cần kiểm tra: {grade.flags.join('; ')}</p>}
      <button
        type="button"
        className="ui-btn ui-btn--line kd-read"
        data-testid="review-grade-read"
        onClick={onRead}
      >
        Mở bài đọc và nhận xét
      </button>
      <div className="kd-side__foot">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="review-side-back"
          onClick={onBack}
        >
          Trả lại…
        </button>
        <span className="aud-grow" />
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          data-testid="review-side-approve"
          onClick={onApprove}
        >
          Duyệt
        </button>
      </div>
    </aside>
  );
}
