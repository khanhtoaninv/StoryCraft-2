// Trang buổi, tab Hoạt động, hai phần đầu (phần Báo cáo ở `SessionReport`): Điểm danh: mỗi em một hàng với điểm
// danh (ba biểu tượng), bài về nhà giao ở buổi trước (đã làm / chưa làm và điểm thang 10), nhận xét riêng (chỉ vào
// báo cáo của em đó), "⋯" sao chép / chia sẻ ảnh / ghi chú hồ sơ; Gamify: điểm trên lớp, điểm kiểm tra (buổi kiểm
// tra), sản phẩm học sinh (dán "tên em – link"). Cùng dữ liệu với tab Điểm danh và Gamify của ngăn Quản lớp.
import { api } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { AttIcons, AttLegend, Seg } from './attKit';
import { whenText } from './ClassSchedule';
import {
  ATT_NAME,
  ATT_TONE,
  Avatar,
  Badge,
  HW_NAME,
  HW_TONE,
  MoreMenu,
  type AttState,
  type HwState,
} from './OpsKit';
import { copyText, studentLines, type BookRow } from './sessionBook';
import { drawShareCard, shareOrDownload } from './shareCard';
import { StudentWorks } from './StudentWorks';

type ScoreKey = 'classScore' | 'homeworkScore' | 'score';

export function SessionActivity({
  sid,
  base,
  className,
  scheduledAt,
  live,
  isExam,
  editable,
  rows,
  setRows,
  reload,
  shared,
  previousHomework,
}: {
  sid: string;
  /** Đường API của buổi. */
  base: string;
  className: string;
  scheduledAt: number | null;
  live: boolean;
  isExam: boolean;
  editable: boolean;
  rows: BookRow[] | null;
  setRows: (f: (list: BookRow[]) => BookRow[]) => void;
  reload: () => void;
  /** Phần chung gửi phụ huynh (lấy từ tab Báo cáo). */
  shared: { label: string; text: string }[];
  /** Bài tập về nhà giao ở buổi trước. */
  previousHomework: string | null;
}) {
  if (!rows) return <p className="acc-muted">Đang tải…</p>;
  /** Ghi một ô sổ; hiện ngay, lỗi thì đọc lại. */
  const record = async (body: Record<string, unknown>, ids: string[], patch: Partial<BookRow>) => {
    setRows((list) => list.map((r) => (ids.includes(r.studentId) ? { ...r, ...patch } : r)));
    const r = await api('PUT', `${base}/records`, body);
    if (!r.ok) {
      toast(r.message, 'error');
      reload();
    }
  };
  const setAtt = (r: BookRow, v: AttState | null) =>
    void record({ attendance: [{ studentId: r.studentId, state: v }] }, [r.studentId], { att: v });
  const setHw = (r: BookRow, v: HwState | null) =>
    void record({ homework: [{ studentId: r.studentId, state: v }] }, [r.studentId], {
      hw: v ? { state: v, score: null, note: null } : null,
    });
  const setScore = (r: BookRow, key: ScoreKey, input: HTMLInputElement) => {
    const old = key === 'score' ? (r.score?.score ?? null) : r[key];
    const v = input.value.trim() === '' ? null : Number(input.value.trim().replace(',', '.'));
    if (v === old) return;
    if (v !== null && (!Number.isFinite(v) || v < 0 || v > 10)) {
      input.value = String(old ?? '');
      return toast('Điểm phải là số từ 0 tới 10.', 'warn');
    }
    if (key === 'score')
      void record({ scores: [{ studentId: r.studentId, score: v, max: 10 }] }, [r.studentId], {
        score: v === null ? null : { score: v, max: 10 },
      });
    else
      void record({ marks: [{ studentId: r.studentId, [key]: v }] }, [r.studentId], { [key]: v });
  };
  const setComment = (r: BookRow, value: string) => {
    const v = value.trim();
    if (v === (r.comment ?? '')) return;
    void record({ comments: [{ studentId: r.studentId, text: v }] }, [r.studentId], {
      comment: v || null,
    });
  };
  const unmarked = rows.filter((r) => !r.att);
  const allPresent = () =>
    void record(
      { attendance: unmarked.map((x) => ({ studentId: x.studentId, state: 'present' })) },
      unmarked.map((x) => x.studentId),
      { att: 'present' },
    );
  const note = async (r: BookRow) => {
    const d = await confirmDialog({
      title: `Ghi chú cho ${r.name}`,
      body: 'Ghi chú chỉ thêm, không sửa, không xóa; hiện ở hồ sơ học sinh kèm tên bạn và giờ ghi.',
      input: { label: 'Nội dung', value: '', type: 'textarea' },
      confirmLabel: 'Thêm ghi chú',
    });
    if (!d.ok || !d.value?.trim()) return;
    const res = await api('POST', `/schools/${sid}/students/${r.studentId}/notes`, {
      text: d.value,
    });
    if (!res.ok) return toast(res.message, 'error');
    toast('Đã thêm ghi chú.');
  };
  const copy = async (r: BookRow) => {
    const out = [
      `${r.name} · lớp ${className}`,
      ...studentLines(r, shared).map((l) => `${l.label}: ${l.text}`),
    ];
    if (await copyText(out.join('\n'))) toast(`Đã sao chép phần của ${r.name}.`);
    else toast('Không sao chép được trên trình duyệt này.', 'warn');
  };
  const shareImage = async (r: BookRow) => {
    try {
      const blob = await drawShareCard(
        r.name,
        `Lớp ${className} · ${whenText(scheduledAt)}`,
        studentLines(r, shared),
      );
      const how = await shareOrDownload(blob, `nhan-xet-${r.studentId}.png`);
      if (how === 'saved') toast(`Đã tải ảnh nhận xét của ${r.name}.`);
    } catch (e) {
      toast(`Không tạo được ảnh: ${(e as Error).message}`, 'error');
    }
  };
  const score = (r: BookRow, key: ScoreKey, label: string, testId: string) => {
    const value = key === 'score' ? (r.score?.score ?? null) : r[key];
    return (
      <input
        key={`${key}-${value ?? ''}`}
        className="ui-input ops-score"
        inputMode="decimal"
        aria-label={`${label} của ${r.name} (thang 10)`}
        defaultValue={value ?? ''}
        disabled={!editable}
        data-testid={testId}
        onBlur={(e) => setScore(r, key, e.target)}
      />
    );
  };

  return (
    <div className="sb-tab" data-testid="tab-activity">
      <section className="acc-card" id="sec-diem-danh" data-testid="after-students">
        <h3 className="acc-h3">Điểm danh ({rows.length} học sinh)</h3>
        <p className="acc-muted pre-line" data-testid="activity-homework">
          Bài về nhà (giao ở buổi trước): {previousHomework || 'không ghi'}
        </p>
        <div className="acc-row acc-row--between">
          <span className="acc-row" data-testid="att-counts">
            {(Object.keys(ATT_NAME) as AttState[]).map((k) => (
              <Badge key={k} tone={ATT_TONE[k]}>
                {ATT_NAME[k]} {rows.filter((r) => r.att === k).length}
              </Badge>
            ))}
            {unmarked.length > 0 && <Badge>Chưa điểm danh {unmarked.length}</Badge>}
          </span>
          {editable && unmarked.length > 0 && (
            <button type="button" className="ui-btn ui-btn--line" onClick={allPresent}>
              Đánh dấu {unmarked.length} em còn lại là có mặt
            </button>
          )}
        </div>
        <div className="acc-scroll">
          <table className="acc-table after-table">
            <thead>
              <tr>
                <th>Học sinh · nhận xét riêng</th>
                <th>Điểm danh</th>
                <th>Bài về nhà · điểm</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.studentId}
                  data-testid={live ? 'att-row' : 'after-row'}
                  data-state={r.att ?? ''}
                >
                  <td className="after-who">
                    <a className="ops-person" href={`#/truong/${sid}/hs/${r.studentId}`}>
                      <Avatar name={r.name} size={24} />
                      <span className="ops-nowrap" title={r.name}>
                        {r.name}
                      </span>
                    </a>
                    <input
                      className="ui-input"
                      aria-label={`Nhận xét riêng cho ${r.name}`}
                      placeholder="Nhận xét riêng (không bắt buộc)"
                      data-testid="after-comment"
                      maxLength={300}
                      defaultValue={r.comment ?? ''}
                      disabled={!editable}
                      onBlur={(e) => setComment(r, e.target.value)}
                    />
                  </td>
                  <td>
                    <AttIcons
                      label={`Điểm danh ${r.name}`}
                      value={r.att}
                      disabled={!editable}
                      onPick={(v) => setAtt(r, v)}
                    />
                  </td>
                  <td data-testid="hw-row">
                    <span className="sb-hw">
                      <Seg
                        label={`Bài về nhà của ${r.name}`}
                        value={r.hw?.state ?? null}
                        names={HW_NAME}
                        tones={HW_TONE}
                        disabled={!editable}
                        onPick={(v) => setHw(r, v)}
                      />
                      {score(r, 'homeworkScore', 'Điểm bài về nhà', 'hw-score')}
                    </span>
                  </td>
                  <td>
                    <MoreMenu label={`Gửi phụ huynh, ghi chú: ${r.name}`}>
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        onClick={() => void copy(r)}
                      >
                        Sao chép cho phụ huynh
                      </button>
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        data-testid="after-share"
                        onClick={() => void shareImage(r)}
                      >
                        Chia sẻ ảnh
                      </button>
                      {editable && (
                        <button
                          type="button"
                          className="ui-btn ui-btn--line"
                          onClick={() => void note(r)}
                        >
                          Ghi chú vào hồ sơ
                        </button>
                      )}
                    </MoreMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <AttLegend />
        {live && (
          <p className="acc-muted">
            Buổi Live Course: học sinh vào bằng mã buổi + chọn tên là tự ghi có mặt (Live Quiz không
            tự ghi); giáo viên sửa tay được.
          </p>
        )}
      </section>
      <section className="acc-card" id="sec-gamify" data-testid="activity-gamify">
        <h3 className="acc-h3">Gamify</h3>
        <p className="acc-muted">
          Điểm trên lớp (thang 10){isExam ? ' và điểm kiểm tra' : ''}; điểm gamify trong màn dạy ghi
          ở đây.
        </p>
        <div className="acc-scroll">
          <table className="acc-table after-table">
            <thead>
              <tr>
                <th>Học sinh</th>
                <th>Trên lớp</th>
                {isExam && <th>Kiểm tra</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.studentId} data-testid="gam-row">
                  <td className="after-who">
                    <span className="ops-person">
                      <Avatar name={r.name} size={24} />
                      <span className="ops-nowrap" title={r.name}>
                        {r.name}
                      </span>
                    </span>
                  </td>
                  <td>{score(r, 'classScore', 'Điểm trên lớp', 'class-score')}</td>
                  {isExam && <td>{score(r, 'score', 'Điểm kiểm tra', 'exam-score')}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <StudentWorks
        base={base}
        roster={rows.map((r) => ({ id: r.studentId, name: r.name }))}
        editable={editable}
      />
    </div>
  );
}
