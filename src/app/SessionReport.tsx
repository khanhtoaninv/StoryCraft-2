// Trang buổi, tab Báo cáo: A. gửi phụ huynh (nhận xét chung, bài tập về nhà, sao chép thành văn bản dán Zalo);
// B. nội bộ (Vấn đề và Kiến nghị); "Bài đã dạy", ô "Đã dạy xong lesson", điểm danh tự lấy từ tab Hoạt động;
// Lưu nháp / Chốt buổi. Rời ô là tự lưu (không đổi trạng thái chốt).
import { useCallback, useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { toast } from '../ui/overlay';
import { whenText, type SessionView } from './ClassSchedule';
import type { SessionItem } from './journeyTypes';
import { MentionArea, type Person } from './MentionArea';
import { ATT_NAME, ATT_TONE, Badge, SoonList, type AttState } from './OpsKit';
import { classLines, copyText, type BookRow, type Report } from './sessionBook';

interface Mark {
  branch: string;
  ref: string;
  role: string;
  done: boolean;
}
type Field = 'summary' | 'homework' | 'issues';
const BODY_KEY: Record<Field, string> = { summary: 'text', homework: 'homework', issues: 'issues' };

export function SessionReport({
  base,
  className,
  s,
  items,
  roster,
  rows,
  report,
  editable,
  onSaved,
}: {
  /** Đường API của buổi. */
  base: string;
  className: string;
  s: SessionView;
  items: SessionItem[];
  roster: Person[];
  rows: BookRow[] | null;
  report: Report;
  editable: boolean;
  /** Báo cáo vừa ghi (cập nhật bản dùng chung; `closed` đổi thì đọc lại danh sách buổi). */
  onSaved: (next: Report, closed?: boolean) => void;
}) {
  const [draft, setDraft] = useState({
    summary: report.summary,
    homework: report.homework,
    issues: report.issues,
  });
  const [marks, setMarks] = useState<Mark[]>([]);
  const load = useCallback(
    () => void api<Mark[]>('GET', `${base}/lessons`).then((r) => r.ok && setMarks(r.data)),
    [base],
  );
  useEffect(load, [load]);
  const mains = s.lesson.items.filter((m) => m.ref);
  const doneOf = (ref: string) => !!marks.find((x) => x.ref === ref)?.done;
  const titles = (g: string) =>
    items.filter((x) => (x.group ?? 'library') === g).map((x) => x.title);
  const lessons = mains
    .map((m) => m.title)
    .filter(Boolean)
    .join(', ');

  const blur = async (field: Field) => {
    if (draft[field].trim() === report[field].trim()) return;
    // Cập nhật bản dùng chung trước: đổi tab ngay sau khi rời ô vẫn thấy chữ mới.
    onSaved({ ...report, ...draft });
    const r = await api('PUT', `${base}/summary`, { [BODY_KEY[field]]: draft[field] });
    if (!r.ok) {
      toast(r.message, 'error');
      onSaved(report);
    }
  };
  const save = async (close: boolean) => {
    const r = await api('PUT', `${base}/summary`, {
      text: draft.summary,
      homework: draft.homework,
      issues: draft.issues,
      close,
    });
    if (!r.ok) return toast(r.message, 'error');
    toast(close ? 'Đã chốt buổi.' : 'Đã lưu nháp.');
    onSaved({ ...report, ...draft, closedAt: close ? Date.now() : null }, true);
  };
  /** "Đã dạy xong lesson" của từng lesson (GT-20); không tích là dạy dở. */
  const setDone = async (ref: string, v: boolean) => {
    const list = [
      ...mains.map((m) => ({
        branch: m.branch,
        ref: m.ref!,
        role: 'main',
        done: m.ref === ref ? v : doneOf(m.ref!),
      })),
      ...marks.filter((x) => x.role !== 'main' && !mains.some((m) => m.ref === x.ref)),
    ];
    setMarks(list);
    const r = await api('PUT', `${base}/lessons`, { items: list });
    if (!r.ok) toast(r.message, 'error');
    load();
  };
  const copy = async () => {
    const out = [
      `Lớp ${className} · ${whenText(s.scheduledAt)}`,
      ...classLines(draft, lessons, roster).map((l) => `${l.label}: ${l.text}`),
    ];
    if (await copyText(out.join('\n'))) toast('Đã sao chép, dán vào Zalo.');
    else toast('Không sao chép được trên trình duyệt này.', 'warn');
  };
  const area = (field: Field, label: string, testId: string) => (
    <label className="ops-field">
      <span className="ops-field__label">{label}</span>
      <textarea
        className="ui-input ops-note-input"
        value={draft[field]}
        disabled={!editable}
        maxLength={4000}
        data-testid={testId}
        onChange={(e) => setDraft((d) => ({ ...d, [field]: e.target.value }))}
        onBlur={() => void blur(field)}
      />
    </label>
  );
  return (
    <div className="sb-tab" data-testid="tab-report">
      <div className="session-actions after-bar" data-testid="after-bar">
        <span className="acc-row">
          {s.late && <Badge>Đã dạy (ghi bù)</Badge>}
          {report.closedAt ? <Badge tone="ok">Đã chốt</Badge> : <Badge tone="warn">Nháp</Badge>}
        </span>
        {editable && (
          <span className="acc-row">
            <button type="button" className="ui-btn ui-btn--line" onClick={() => void save(false)}>
              Lưu nháp
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              data-testid="after-close"
              onClick={() => void save(true)}
            >
              Chốt buổi
            </button>
          </span>
        )}
      </div>
      <section className="acc-card" data-testid="report-parents">
        <h3 className="acc-h3">A. Gửi phụ huynh</h3>
        <MentionArea
          label="Nhận xét chung"
          value={draft.summary}
          disabled={!editable}
          roster={roster}
          testId="after-summary"
          onChange={(v) => setDraft((d) => ({ ...d, summary: v }))}
          onBlur={() => void blur('summary')}
        />
        {area('homework', 'Bài tập về nhà', 'after-homework')}
        <span className="acc-row">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="after-copy-all"
            onClick={() => void copy()}
          >
            Sao chép gửi Zalo
          </button>
          <span className="acc-muted">Nhận xét riêng từng em gửi ở "⋯" của tab Hoạt động.</span>
        </span>
      </section>
      <section className="acc-card" data-testid="report-internal">
        <h3 className="acc-h3">B. Nội bộ</h3>
        {area('issues', 'Vấn đề và Kiến nghị', 'report-issues')}
      </section>
      <section className="acc-card" data-testid="session-after">
        <h3 className="acc-h3">Bài đã dạy</h3>
        <div className="after-taught" data-testid="after-taught">
          {(
            [
              ['Giáo trình', [...mains.map((m) => m.title ?? ''), ...titles('curriculum')]],
              ['Thư viện', titles('library')],
            ] as [string, string[]][]
          ).map(([name, list]) => (
            <section key={name} className="after-taught__group">
              <b>{name}</b>
              <span>{list.join(', ') || 'không có'}</span>
            </section>
          ))}
          <section className="after-taught__group">
            <b>Học sinh</b>
            <span>{report.taught.student} sản phẩm</span>
          </section>
        </div>
        {mains.map((m) => (
          <label key={`${m.branch}~${m.ref}`} className="ui-check acc-check">
            <input
              type="checkbox"
              data-testid="after-main-done"
              checked={doneOf(m.ref!)}
              disabled={!editable}
              onChange={(e) => void setDone(m.ref!, e.target.checked)}
            />
            <span>Đã dạy xong lesson ({m.title ?? 'Lesson không còn'})</span>
          </label>
        ))}
        {rows && (
          <span className="acc-row" data-testid="report-att">
            {(Object.keys(ATT_NAME) as AttState[]).map((k) => (
              <Badge key={k} tone={ATT_TONE[k]}>
                {ATT_NAME[k]} {rows.filter((r) => r.att === k).length}
              </Badge>
            ))}
          </span>
        )}
      </section>
      <SoonList
        items={[
          ['Kết quả hoạt động (quiz) trong báo cáo', 'Mốc 14'],
          ['Báo cáo buổi tự điền, gửi phụ huynh theo mẫu, ảnh / PDF cả lớp', 'Mốc 15'],
        ]}
      />
    </div>
  );
}
