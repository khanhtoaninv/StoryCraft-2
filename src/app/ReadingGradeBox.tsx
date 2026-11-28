// Kết quả chấm của một bài đã lưu (trang mục trong Thư viện, ngăn của Kiểm duyệt; SPEC §11.7): xem bảng điểm,
// "Chấm bài" / "Chấm lại" trên bản đã lưu.
import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_CRITERIA } from '../core/readingCompose';
import type { GradeView } from '../core/readingGrade';
import type { LibApi, ReadingChoices } from '../core/serverLib';
import { useAccount } from './accountState';
import { Running, useService } from './partsEdit';
import { EvalPanel, GradeChip, GradeDialog, useChoices, type GradeChoice } from './ReadingEval';

const DEFAULTS: ReadingChoices = {
  genres: DEFAULT_CRITERIA.genres,
  levels: DEFAULT_CRITERIA.levels,
  score: DEFAULT_CRITERIA.score,
};

/** Chấm bản đã lưu: hộp chọn cấp, thể loại rồi gọi máy chủ. */
export function useSavedGrade(lib: LibApi, onDone: (id: string, g: GradeView) => void) {
  const account = useAccount();
  const user = account.status === 'in' ? account.me.user.id : '';
  const { busy, call, cancel } = useService<'grade'>(user);
  const choices = useChoices(lib, DEFAULTS);
  const [asking, setAsking] = useState<{ id: string; initial: Partial<GradeChoice> } | null>(null);
  const run = (how: GradeChoice) => {
    const target = asking;
    setAsking(null);
    if (!target) return;
    call(
      'grade',
      (signal) => lib.readingGrade(target.id, how, signal),
      (r) => onDone(target.id, r.grade),
    );
  };
  return {
    busy: busy !== null,
    ask: (id: string, initial: Partial<GradeChoice>) => setAsking({ id, initial }),
    ui: (
      <>
        {busy && (
          <p className="acc-row">
            <Running tid="reading" text="Đang chấm bài…" onCancel={cancel} />
          </p>
        )}
        {asking && (
          <GradeDialog
            choices={choices}
            initial={asking.initial}
            onClose={() => setAsking(null)}
            onRun={run}
          />
        )}
      </>
    ),
  };
}

/** Ô đánh giá; bấm mở bảng điểm. */
export function ReadingGradeBox({
  lib,
  id,
  canRun,
  startOpen,
}: {
  lib: LibApi;
  id: string;
  /** Chủ mục, Học vụ, Admin. */
  canRun: boolean;
  startOpen?: boolean;
}) {
  const [data, setData] = useState<Awaited<ReturnType<LibApi['readingGrades']>> | null>(null);
  const [open, setOpen] = useState(!!startOpen);
  const load = useCallback(() => {
    void lib.readingGrades(id).then(setData, () => undefined);
  }, [lib, id]);
  useEffect(load, [load]);
  const grading = useSavedGrade(lib, load);
  if (!data) return <p className="acc-muted">Đang tải…</p>;
  const grade = data.current;
  const run =
    canRun && (!grade || grade.oldText || grade.oldCriteria)
      ? {
          label: grade ? 'Chấm lại' : 'Chấm bài',
          disabled: grading.busy,
          go: () => grading.ask(id, data.plan),
        }
      : undefined;
  return (
    <div className="ev-box" data-testid="reading-grade-box">
      {/* Mở sẵn (ngăn Kiểm duyệt) thì bảng điểm đã có nhãn, không lặp ô đánh giá. */}
      <p className="acc-row" hidden={!!startOpen && !!grade}>
        <GradeChip
          grade={grade}
          open={open}
          onOpen={grade ? () => setOpen((v) => !v) : undefined}
        />
        {!grade && run && (
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={run.disabled}
            data-testid="reading-grade-btn"
            onClick={run.go}
          >
            {run.label}
          </button>
        )}
      </p>
      {grading.ui}
      {grade && open && <EvalPanel lib={lib} grade={grade} run={run} />}
    </div>
  );
}
