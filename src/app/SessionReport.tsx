// Trang buổi, phần Báo cáo của tab Hoạt động: A. gửi phụ huynh (nhận xét chung, bài tập về nhà, sao chép thành
// văn bản dán Zalo); B. nội bộ (Vấn đề và Kiến nghị); "Bài đã dạy" (bài đã mở), điểm danh lấy từ phần Điểm danh;
// Lưu nháp / Chốt buổi / Mở buổi. Rời ô là tự lưu (không đổi trạng thái chốt). Chốt buổi: điểm danh đủ mọi học
// sinh và báo cáo không trống; chốt là khóa buổi (0.13.9), bấm "Mở buổi" để sửa.
import { useState } from 'react';
import { api } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { whenText, type SessionView } from './ClassSchedule';
import type { SessionItem } from './journeyTypes';
import { MentionArea, type Person } from './MentionArea';
import { ATT_NAME, ATT_TONE, Badge, SoonList, type AttState } from './OpsKit';
import { classLines, copyText, type BookRow, type Report } from './sessionBook';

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
  canTeach,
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
  /** Sửa được: người dạy và buổi chưa chốt. */
  editable: boolean;
  /** Người dạy (bấm được Chốt buổi / Mở buổi). */
  canTeach: boolean;
  /** Báo cáo vừa ghi (cập nhật bản dùng chung; `closed` đổi thì đọc lại danh sách buổi). */
  onSaved: (next: Report, closed?: boolean) => void;
}) {
  const [draft, setDraft] = useState({
    summary: report.summary,
    homework: report.homework,
    issues: report.issues,
  });
  const titles = (g: string) =>
    items.filter((x) => (x.group ?? 'library') === g).map((x) => x.title);
  const lessons = s.lesson.items
    .filter((m) => m.ref)
    .map((m) => m.title)
    .filter(Boolean)
    .join(', ');
  // Điều kiện Chốt buổi: điểm danh đủ mọi học sinh, báo cáo (nhận xét chung) không trống.
  const missing = [
    ...(rows && rows.some((r) => !r.att)
      ? [`còn ${rows.filter((r) => !r.att).length} học sinh chưa điểm danh`]
      : []),
    ...(!draft.summary.trim() ? ['nhận xét chung còn trống'] : []),
  ];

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
      ...(close ? { close: true } : {}),
    });
    if (!r.ok) return toast(r.message, 'error');
    toast(close ? 'Đã chốt buổi.' : 'Đã lưu nháp.');
    onSaved({ ...report, ...draft, closedAt: close ? Date.now() : null }, close);
  };
  const reopen = async () => {
    const ok = await confirmDialog({
      title: 'Mở buổi để sửa?',
      body: 'Dấu Xong của buổi mất ngay; sửa xong bấm Chốt buổi lại.',
      confirmLabel: 'Mở buổi',
    });
    if (!ok.ok) return;
    const r = await api('PUT', `${base}/summary`, { close: false });
    if (!r.ok) return toast(r.message, 'error');
    toast('Đã mở buổi.');
    onSaved({ ...report, closedAt: null }, true);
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
          {report.closedAt ? (
            <Badge tone="ok">Xong · đã chốt (khóa)</Badge>
          ) : (
            <Badge tone="warn">Chưa chốt</Badge>
          )}
        </span>
        {canTeach && (
          <span className="acc-row">
            {report.closedAt ? (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid="after-reopen"
                onClick={() => void reopen()}
              >
                Mở buổi
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  disabled={!editable}
                  onClick={() => void save(false)}
                >
                  Lưu nháp
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--primary"
                  data-testid="after-close"
                  disabled={!editable || missing.length > 0 || !rows}
                  title={missing.length ? `Chưa chốt được: ${missing.join('; ')}` : undefined}
                  onClick={() => void save(true)}
                >
                  Chốt buổi
                </button>
              </>
            )}
          </span>
        )}
      </div>
      {!report.closedAt && missing.length > 0 && (
        <p className="acc-muted" data-testid="after-missing">
          Chưa chốt được: {missing.join('; ')}.
        </p>
      )}
      {report.closedAt && (
        <p className="acc-muted">Buổi đã chốt nên chỉ đọc. Bấm "Mở buổi" để sửa.</p>
      )}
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
          <span className="acc-muted">Nhận xét riêng từng em gửi ở "⋯" của phần Điểm danh.</span>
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
              ['Giáo trình', titles('curriculum')],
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
