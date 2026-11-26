// Bảng điều khiển một buổi (phiên 47, đợt C; DE-XUAT-GIAO-DIEN-VAN-HANH §3.1): ba giai đoạn Trước · Trong
// buổi · Sau buổi. Trước: lesson của buổi, đổi lesson, hình thức, mở bài; Vận hành: nghỉ, dạy thay. Trong:
// mã buổi + QR, điểm danh trực tiếp (học sinh vào là có mặt, sửa tay được). Sau: điểm danh, bài về nhà, điểm
// kiểm tra từng em, ghi chú nhanh. Báo cáo buổi tự điền làm ở mốc 15.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { sessionLink } from '../core/rosterRules';
import type { ItemKind } from '../core/serverLib';
import { MODE_NAME, MODES, STATUS_NAME, type SessionMode } from '../core/schedule';
import { confirmDialog, toast } from '../ui/overlay';
import { LessonPick, lessonText, whenText, type SessionView } from './ClassSchedule';
import { teach } from './KhoBai';
import {
  ATT_NAME,
  ATT_TONE,
  Avatar,
  Badge,
  Drawer,
  SoonList,
  Tabs,
  type AttState,
  type HwState,
  type Tone,
} from './OpsKit';
import { Qr } from './QrCode';
import type { JourneySession } from './journeyTypes';
import { afterHash } from './SessionAfter';
import { AttIcons, AttLegend } from './attKit';
import { go } from './accountRoutes';
import { SessionPrep } from './SessionPrep';
import { startAndTeach } from './TeachShell';

interface Row {
  studentId: string;
  name: string;
  att: AttState | null;
  attAt: number | null;
  hw: { state: HwState; score: number | null; note: string | null } | null;
  score: { score: number | null; max: number | null } | null;
}
interface Book {
  session: { id: string; status: string; isExam: boolean; rows: Row[] } | null;
}

export const STATUS_TONE: Record<SessionView['status'], Tone> = {
  planned: 'muted',
  live: 'info',
  done: 'ok',
  cancelled: 'bad',
};

export function SessionPanel({
  sid,
  cid,
  className,
  s,
  canTeach,
  manage,
  teachers = [],
  onClose,
  onChange,
}: {
  sid: string;
  cid: string;
  className: string;
  s: SessionView;
  /** Chủ nhiệm / người dạy thay buổi này: bắt đầu, điểm danh, ghi sổ. */
  canTeach: boolean;
  /** Vận hành: nghỉ / khôi phục, phân công dạy thay. */
  manage: boolean;
  teachers?: { id: string; name: string }[];
  onClose: () => void;
  onChange: () => void;
}) {
  const base = `/schools/${sid}/classes/${cid}/sessions/${s.id}`;
  const [stage, setStage] = useState(
    s.status === 'live' ? 'in' : s.status === 'done' ? 'after' : 'before',
  );
  const [book, setBook] = useState<Book['session']>(null);
  const [code, setCode] = useState<string | null>(
    (s as SessionView & { joinCode?: string | null }).joinCode ?? null,
  );
  const live = s.status === 'live';
  const taught = s.status === 'live' || s.status === 'done';
  const load = useCallback(() => {
    if (!taught) return;
    void api<Book>('GET', `/schools/${sid}/classes/${cid}/book?session=${s.id}`).then((r) => {
      if (r.ok) setBook(r.data.session);
    });
  }, [sid, cid, s.id, taught]);
  useEffect(load, [load]);
  // Đang dạy: học sinh vào buổi là có mặt; đọc lại 5 giây một lần.
  useEffect(() => {
    if (!live) return;
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [live, load]);
  useEffect(() => {
    if (!live || code) return;
    void api<{ live: { joinCode: string | null } | null }>(
      'GET',
      `/schools/${sid}/classes/${cid}/live`,
    ).then((r) => r.ok && setCode(r.data.live?.joinCode ?? null));
  }, [live, code, sid, cid]);

  const call = async (method: 'POST' | 'PUT' | 'PATCH', path: string, body?: unknown) => {
    const r = await api<{ joinCode?: string }>(method, path, body);
    if (!r.ok) {
      toast(r.message, 'error');
      return null;
    }
    onChange();
    return r.data;
  };
  // S1c: một lối dạy: bắt đầu là mở thẳng màn dạy (mục đầu của buổi, mã + QR, thanh buổi).
  const start = async () => {
    if (await startAndTeach(sid, cid, s.id)) onChange();
  };
  const end = async () => {
    const ok = await confirmDialog({
      title: 'Kết thúc buổi?',
      body: 'Mã buổi hết hiệu lực, học sinh không vào thêm được. Điểm danh, bài về nhà, điểm vẫn sửa được ở "Sau buổi".',
      confirmLabel: 'Kết thúc buổi',
    });
    if (!ok.ok) return;
    if (await call('POST', `${base}/end`)) go(afterHash(sid, cid, s.id));
  };
  // S0: buổi đã qua giờ mà chưa bắt đầu: ghi sổ bù (chuyển thẳng sang Đã dạy, có dấu "ghi bù").
  const [openedAt] = useState(() => Date.now());
  const overdue =
    s.status === 'planned' && (s.scheduledAt ?? Infinity) + s.minutes * 60_000 < openedAt;
  const late = async () => {
    const ok = await confirmDialog({
      title: 'Ghi sổ bù buổi này?',
      body: 'Buổi chuyển sang "Đã dạy (ghi bù)" để ghi điểm danh, bài về nhà, điểm, ghi chú. Học sinh không vào buổi bằng mã được.',
      confirmLabel: 'Ghi sổ buổi này',
    });
    if (!ok.ok) return;
    if (await call('POST', `${base}/late`)) go(afterHash(sid, cid, s.id));
  };
  const cancel = async (on: boolean) => {
    if (on) {
      const ok = await confirmDialog({
        title: `Cho lớp nghỉ buổi ${whenText(s.scheduledAt)}?`,
        body: 'Buổi giữ trong lịch, ghi là nghỉ. Bài không dời: buổi sau gợi ý lesson chưa xong.',
        confirmLabel: 'Nghỉ buổi này',
        danger: true,
      });
      if (!ok.ok) return;
    }
    await call('POST', `${base}/cancel`, { cancelled: on });
  };
  /** Ghi một ô sổ; cập nhật ngay trên màn rồi gửi. */
  const record = async (body: Record<string, unknown>, patch: (r: Row) => Row, ids: string[]) => {
    setBook((b) =>
      b ? { ...b, rows: b.rows.map((r) => (ids.includes(r.studentId) ? patch(r) : r)) } : b,
    );
    const r = await api('PUT', `${base}/records`, body);
    if (!r.ok) {
      toast(r.message, 'error');
      load();
    }
  };
  const setAtt = (r: Row, v: AttState | null) =>
    void record({ attendance: [{ studentId: r.studentId, state: v }] }, (x) => ({ ...x, att: v }), [
      r.studentId,
    ]);
  const allPresent = () => {
    if (!book) return;
    const rows = book.rows.filter((r) => !r.att);
    if (!rows.length) return;
    void record(
      { attendance: rows.map((r) => ({ studentId: r.studentId, state: 'present' })) },
      (x) => ({ ...x, att: 'present' }),
      rows.map((r) => r.studentId),
    );
  };
  const counts = book
    ? (['present', 'late', 'absent'] as AttState[]).map(
        (k) => [k, book.rows.filter((r) => r.att === k).length] as const,
      )
    : [];
  const unmarked = book ? book.rows.filter((r) => !r.att).length : 0;
  const editable = canTeach && taught;

  const lessonBlock = (
    <div className="prep-plan" data-testid="panel-lesson">
      <b>Theo kế hoạch của buổi</b>
      {s.lesson.items.length === 0 ? (
        <p className="acc-muted">{lessonText(s)}</p>
      ) : (
        <ul className="ops-list">
          {s.lesson.items.map((i) => (
            <li key={i.branch}>
              <span>
                <span className="acc-muted">{i.branchName}: </span>
                {i.ref ? (
                  (i.title ?? 'Thiếu bài (chưa duyệt)')
                ) : (
                  <Badge tone="warn">Hết bài của nhánh</Badge>
                )}
              </span>
              {i.itemId && (
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => teach({ kind: i.kind as ItemKind, id: i.itemId! })}
                >
                  Mở bài
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {s.lesson.items.some((i) => !i.ref) && (
        <p className="acc-warn">
          Nhánh đã hết bài: Học vụ bổ sung giáo trình, hoặc chọn Ôn tập / Kiểm tra / Tự do.
        </p>
      )}
      {canTeach && s.status === 'planned' && (
        <div className="ops-form-grid">
          <label className="ops-field">
            <span className="ops-field__label">Đổi lesson</span>
            <LessonPick s={s} onPick={(lesson) => void call('PATCH', base, { lesson })} />
          </label>
        </div>
      )}
    </div>
  );
  /** Phần 1: ngày giờ, giáo viên, hình thức. */
  const prepInfo = (
    <>
      <dl className="ops-kv">
        <dt>Ngày giờ</dt>
        <dd>
          {whenText(s.scheduledAt)} · {s.minutes} phút
        </dd>
        <dt>Giáo viên</dt>
        <dd>
          {s.substituteId
            ? `Dạy thay: ${teachers.find((t) => t.id === s.substituteId)?.name ?? 'có'}`
            : 'Chủ nhiệm lớp'}
        </dd>
      </dl>
      {canTeach && s.status === 'planned' && (
        <label className="ops-field">
          <span className="ops-field__label">Hình thức</span>
          <select
            className="ui-input"
            value={s.mode}
            onChange={(e) => void call('PATCH', base, { mode: e.target.value as SessionMode })}
          >
            {MODES.map((m) => (
              <option key={m} value={m}>
                {MODE_NAME[m]}
              </option>
            ))}
          </select>
        </label>
      )}
    </>
  );

  return (
    <Drawer
      title={`Lớp ${className} · ${whenText(s.scheduledAt)}`}
      onClose={onClose}
      testId="session-panel"
      wide
    >
      <div className="acc-row">
        <Badge tone={STATUS_TONE[s.status]}>
          {STATUS_NAME[s.status]}
          {s.late ? ' (ghi bù)' : ''}
        </Badge>
        {overdue && <Badge tone="warn">Đã qua giờ, chưa ghi sổ</Badge>}
        <span className="acc-muted">
          {s.minutes} phút · {MODE_NAME[s.mode]}
          {s.isExam ? ' · có kiểm tra' : ''}
        </span>
        {s.substituteId && (
          <Badge tone="warn">
            Dạy thay: {teachers.find((t) => t.id === s.substituteId)?.name ?? 'có'}
          </Badge>
        )}
      </div>
      {canTeach && s.status === 'planned' && (
        <div className="session-actions" data-testid="session-actions">
          {overdue && (
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              onClick={() => void late()}
              data-testid="panel-late"
            >
              Ghi sổ buổi này
            </button>
          )}
          <button
            type="button"
            className={overdue ? 'ui-btn ui-btn--line' : 'ui-btn ui-btn--primary'}
            onClick={() => void start()}
            data-testid="panel-start"
          >
            Bắt đầu buổi
          </button>
        </div>
      )}
      <Tabs
        label="Giai đoạn của buổi"
        value={stage}
        onChange={setStage}
        items={[
          { id: 'before', label: 'Trước buổi' },
          { id: 'in', label: 'Trong buổi' },
          { id: 'after', label: 'Sau buổi' },
        ]}
      />
      {stage === 'before' && (
        <>
          {s.status === 'cancelled' && lessonBlock}
          {s.status !== 'cancelled' && (
            <SessionPrep
              key={s.id}
              sid={sid}
              cid={cid}
              base={base}
              items={(s as JourneySession).items ?? []}
              prep={(s as JourneySession).prep ?? ''}
              editable={canTeach}
              onChange={onChange}
              session={s}
              info={prepInfo}
              lessonTools={lessonBlock}
            />
          )}
          {manage &&
            (s.status === 'planned' || s.status === 'cancelled' || s.status === 'live') && (
              <section className="acc-card">
                <h3 className="acc-h3">Vận hành</h3>
                {(s.status === 'planned' || s.status === 'live') && (
                  <label className="ops-field">
                    <span className="ops-field__label">Giáo viên dạy thay buổi này</span>
                    <select
                      className="ui-input"
                      aria-label="Dạy thay"
                      value={s.substituteId ?? ''}
                      onChange={(e) =>
                        void call('PUT', `${base}/substitute`, { userId: e.target.value || null })
                      }
                    >
                      <option value="">— Không (chủ nhiệm dạy)</option>
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <span className="acc-row">
                  {s.status === 'planned' && (
                    <button
                      type="button"
                      className="ui-btn ui-btn--danger-line"
                      onClick={() => void cancel(true)}
                    >
                      Cho nghỉ buổi này…
                    </button>
                  )}
                  {s.status === 'cancelled' && (
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      onClick={() => void cancel(false)}
                    >
                      Khôi phục buổi
                    </button>
                  )}
                </span>
              </section>
            )}
        </>
      )}
      {stage === 'in' && (
        <>
          {s.status === 'planned' && (
            <section className="acc-card">
              <p className="acc-muted">Buổi chưa bắt đầu.</p>
              {canTeach && (
                <button
                  type="button"
                  className="ui-btn ui-btn--primary"
                  onClick={() => void start()}
                >
                  Bắt đầu buổi
                </button>
              )}
            </section>
          )}
          {live && !code && (
            <section className="acc-card" data-testid="panel-present">
              <p className="acc-muted">
                Buổi trình chiếu: không có mã vào buổi. Chọn chế độ Live Course / Live Quiz ở phần
                chuẩn bị (trước khi bắt đầu) để học sinh vào bằng mã buổi và chọn tên.
              </p>
            </section>
          )}
          {live && code && (
            <section className="acc-card" data-testid="panel-join">
              <div className="acc-row">
                <Qr text={sessionLink(location.origin, code)} width={150} testId="session-qr" />
                <div className="acc-group">
                  <span className="acc-muted">Mã buổi</span>
                  <b className="acc-code ops-stat__value" data-testid="session-code">
                    {code}
                  </b>
                  <span className="acc-muted">
                    Học sinh mở {location.origin}/#/hoc, nhập mã (hoặc quét QR), chọn tên.
                  </span>
                </div>
              </div>
              {canTeach && (
                <span className="acc-row">
                  <button
                    type="button"
                    className="ui-btn ui-btn--primary"
                    onClick={() => void startAndTeach(sid, cid, s.id, true)}
                  >
                    Vào dạy
                  </button>
                  <button type="button" className="ui-btn ui-btn--line" onClick={() => void end()}>
                    Kết thúc buổi
                  </button>
                </span>
              )}
            </section>
          )}
          {s.status === 'done' && (
            <p className="acc-muted">Buổi đã kết thúc. Sửa điểm danh ở "Sau buổi".</p>
          )}
          {s.status === 'cancelled' && <p className="acc-muted">Buổi nghỉ.</p>}
          {live && (
            <Attendance
              rows={book?.rows ?? null}
              counts={counts}
              unmarked={unmarked}
              editable={editable}
              setAtt={setAtt}
              allPresent={allPresent}
            />
          )}
        </>
      )}
      {stage === 'after' && (
        <>
          {!taught && !(canTeach && overdue) && (
            <p className="acc-muted">Buổi chưa dạy: chưa có gì để ghi.</p>
          )}
          {!taught && canTeach && overdue && (
            <section className="acc-card">
              <p>Buổi đã qua giờ mà chưa bắt đầu. Ghi sổ bù để điểm danh, ghi bài về nhà.</p>
              <span className="acc-row">
                <button
                  type="button"
                  className="ui-btn ui-btn--primary"
                  onClick={() => void late()}
                >
                  Ghi sổ buổi này
                </button>
              </span>
            </section>
          )}
          {taught && (
            <section className="acc-card" data-testid="panel-after">
              <p className="acc-muted">
                Điểm danh, bài về nhà, nhận xét, sản phẩm và gửi phụ huynh ở trang Sau buổi.
              </p>
              <span className="acc-row">
                <button
                  type="button"
                  className="ui-btn ui-btn--primary"
                  data-testid="panel-open-after"
                  onClick={() => go(afterHash(sid, cid, s.id))}
                >
                  Mở trang Sau buổi
                </button>
              </span>
            </section>
          )}
        </>
      )}
      <SoonList
        items={[
          ['Thanh công cụ trình chiếu, chiếu PDF trong khung', 'Mốc 13'],
          ['Máy học sinh theo giáo viên, hỏi nhanh', 'Mốc 14'],
          ['Báo cáo buổi tự điền, gửi phụ huynh', 'Mốc 15'],
        ]}
      />
    </Drawer>
  );
}

function Attendance({
  rows,
  counts,
  unmarked,
  editable,
  setAtt,
  allPresent,
}: {
  rows: Row[] | null;
  counts: (readonly [AttState, number])[];
  unmarked: number;
  editable: boolean;
  setAtt: (r: Row, v: AttState | null) => void;
  allPresent: () => void;
}) {
  return (
    <section className="acc-card" data-testid="panel-attendance">
      <div className="acc-row acc-row--between">
        <h3 className="acc-h3">Điểm danh</h3>
        <span className="acc-row">
          {counts.map(([k, n]) => (
            <Badge key={k} tone={ATT_TONE[k]}>
              {ATT_NAME[k]} {n}
            </Badge>
          ))}
          {unmarked > 0 && <Badge>Chưa điểm danh {unmarked}</Badge>}
        </span>
      </div>
      {rows === null ? (
        <p className="acc-muted">Đang tải…</p>
      ) : (
        <table className="acc-table">
          <tbody>
            {rows.map((r) => (
              <tr key={r.studentId} data-testid="att-row" data-state={r.att ?? ''}>
                <td>
                  <span className="ops-person">
                    <Avatar name={r.name} size={24} />
                    {r.name}
                  </span>
                </td>
                <td>
                  <AttIcons
                    label={`Điểm danh ${r.name}`}
                    value={r.att}
                    disabled={!editable}
                    onPick={(v) => setAtt(r, v)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {editable && unmarked > 0 && (
        <div className="acc-row">
          <button type="button" className="ui-btn ui-btn--line" onClick={allPresent}>
            Đánh dấu {unmarked} em còn lại là có mặt
          </button>
        </div>
      )}
      <AttLegend />
      <p className="acc-muted">
        Buổi Live Course: học sinh vào bằng mã buổi + chọn tên là tự ghi có mặt (Live Quiz không tự
        ghi); giáo viên sửa tay được.
      </p>
    </section>
  );
}
