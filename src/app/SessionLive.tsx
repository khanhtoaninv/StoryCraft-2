// Tab Live (0.13.9): dùng chung cho Trang buổi và ngăn Quản lớp của màn dạy. Chọn Live Course hoặc Live Quiz,
// bấm "Bắt đầu Live" thì cấp mã vào buổi + QR; hiện số học sinh đã vào và nút "Kết thúc Live". Chỉ bật khi buổi
// có bài, đang trong khung giờ (30 phút trước giờ tới hết giờ + 30 phút) và chưa chốt; ngoài ra hiện lý do.
// Live Quiz hiện chỉ là chế độ + mã (chạy quiz ở mốc 14).
import { useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { sessionLink } from '../core/rosterRules';
import { hasResources, teachPhase } from '../core/schedule';
import { toast } from '../ui/overlay';
import type { JourneySession } from './journeyTypes';
import { Qr } from './QrCode';

const MODES = {
  live_course: 'Live Course',
  live_quiz: 'Live Quiz',
} as const;
type Mode = keyof typeof MODES;

/** Lý do Live chưa bật được; null là bật được. */
export function liveBlock(
  s: Pick<JourneySession, 'status' | 'closedAt' | 'scheduledAt' | 'minutes' | 'items' | 'lesson'>,
  canTeach: boolean,
  now: number,
): string | null {
  if (s.status === 'cancelled') return 'Buổi đã nghỉ.';
  if (s.closedAt) return 'Buổi đã chốt: bấm "Mở buổi" để dùng Live.';
  if (s.status === 'live') return null;
  if (s.status === 'done') return 'Live của buổi này đã kết thúc.';
  if (!hasResources(s)) return 'Buổi chưa có bài: thêm tài nguyên ở tab Bài giảng để dùng Live.';
  if (teachPhase(s, now) !== 'now')
    return 'Live chỉ bật trong khung giờ của buổi (từ 30 phút trước giờ tới hết giờ cộng 30 phút).';
  if (!canTeach) return 'Chỉ giáo viên của buổi bật được Live.';
  return null;
}

/** Như `liveBlock` theo giờ hiện tại (cho nơi không giữ đồng hồ riêng). */
export const liveBlockNow = (s: Parameters<typeof liveBlock>[0], canTeach: boolean) =>
  liveBlock(s, canTeach, Date.now());

export function SessionLive({
  base,
  s,
  canTeach,
  onChange,
}: {
  /** Đường API của buổi. */
  base: string;
  s: JourneySession & { liveMode?: string };
  canTeach: boolean;
  onChange: () => void;
}) {
  const [mode, setMode] = useState<Mode>(s.liveMode === 'live_quiz' ? 'live_quiz' : 'live_course');
  const [joined, setJoined] = useState(0);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const live = s.status === 'live';
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!live) return;
    const tick = () =>
      void api<{ joined: number }>('GET', `${base}/joined`).then(
        (r) => r.ok && setJoined(r.data.joined),
      );
    tick();
    const t = setInterval(tick, 5000);
    return () => clearInterval(t);
  }, [base, live]);
  const block = liveBlock(s, canTeach, now);
  const start = async () => {
    setBusy(true);
    const p = await api('PATCH', base, { liveMode: mode });
    const r = p.ok ? await api('POST', `${base}/start`) : p;
    setBusy(false);
    if (!r.ok) return toast(r.message, 'error');
    onChange();
  };
  const end = async () => {
    setBusy(true);
    const r = await api('POST', `${base}/end`);
    setBusy(false);
    if (!r.ok) return toast(r.message, 'error');
    onChange();
  };
  const code = live ? (s.joinCode ?? null) : null;
  return (
    <div className="sb-tab" data-testid="tab-live">
      <section className="acc-card">
        <h3 className="acc-h3">Live</h3>
        {live ? (
          <>
            <p className="acc-muted" data-testid="live-mode-now">
              Đang Live ·{' '}
              {s.liveMode && s.liveMode in MODES ? MODES[s.liveMode as Mode] : 'Trình chiếu'}
            </p>
            {code ? (
              <div className="acc-row" data-testid="panel-join">
                <Qr text={sessionLink(location.origin, code)} width={150} testId="session-qr" />
                <div className="acc-group">
                  <span className="acc-muted">Mã buổi</span>
                  <b className="acc-code ops-stat__value" data-testid="session-code">
                    {code}
                  </b>
                  <span className="acc-muted" data-testid="live-joined">
                    Đã vào {joined}
                  </span>
                  <span className="acc-muted">
                    Học sinh mở {location.origin}/#/hoc, nhập mã (hoặc quét QR), chọn tên.
                  </span>
                </div>
              </div>
            ) : (
              <p className="acc-muted">Buổi đang ở chế độ trình chiếu: không có mã.</p>
            )}
            {canTeach && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={busy}
                data-testid="live-end"
                onClick={() => void end()}
              >
                Kết thúc Live
              </button>
            )}
          </>
        ) : (
          <>
            <label className="ses-kv">
              <span className="acc-muted">Chế độ</span>
              <select
                className="ui-input ses-select"
                value={mode}
                disabled={!!block}
                data-testid="live-mode"
                onChange={(e) => setMode(e.target.value as Mode)}
              >
                {(Object.keys(MODES) as Mode[]).map((m) => (
                  <option key={m} value={m}>
                    {MODES[m]}
                  </option>
                ))}
              </select>
            </label>
            <span className="acc-row">
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                disabled={!!block || busy}
                data-testid="live-start"
                onClick={() => void start()}
              >
                Bắt đầu Live
              </button>
            </span>
            {block && (
              <p className="acc-muted" data-testid="live-off">
                {block}
              </p>
            )}
            {!block && (
              <p className="acc-muted">Bắt đầu thì cấp mã vào buổi và mã QR cho học sinh.</p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
