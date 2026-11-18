// Màn thử của học sinh (mốc 8 đợt 4, ẩn, gỡ ở mốc 12): mã lớp → chọn tên → PIN → làm bài bằng
// Player thật. Sự kiện gửi lên phòng qua LiveSink; không ghi vào nhật ký cục bộ của trình soạn,
// không lưu tên học sinh trên máy.
import { useEffect, useState } from 'react';
import { SessionLog } from '../core/events';
import { IdbLiveQueue, LiveSink, type LiveStatus } from '../core/liveSink';
import { MemoryNoteStorage, type NoteBox } from '../core/storage';
import { Player } from '../player/Player';
import { classRoster, join, roomUrl, type Joined, type RosterRow } from './thuApi';
import { thuCourse } from './thuCourse';

type Step =
  | { k: 'code' }
  | { k: 'name'; code: string; className: string; students: RosterRow[] }
  | { k: 'pin'; code: string; className: string; students: RosterRow[]; who: RosterRow }
  | { k: 'play'; joined: Joined; name: string };

const NOTES: NoteBox = { storage: new MemoryNoteStorage(), account: 'thu' };

export function ThuHs() {
  const [step, setStep] = useState<Step>({ k: 'code' });
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const enterCode = async () => {
    setBusy(true);
    const r = await classRoster(code.trim());
    setBusy(false);
    if (!r.ok) return setMsg(r.message);
    setMsg(null);
    setStep({ k: 'name', code: code.trim(), ...r.data });
  };
  const enterPin = async () => {
    if (step.k !== 'pin') return;
    setBusy(true);
    const r = await join(step.code, step.who.id, pin);
    setBusy(false);
    setPin('');
    if (!r.ok) return setMsg(r.message);
    setMsg(null);
    setStep({ k: 'play', joined: r.data, name: step.who.name });
  };

  if (step.k === 'play')
    return <Room joined={step.joined} name={step.name} onLeave={() => setStep({ k: 'code' })} />;

  return (
    <main className="thu" data-testid="thu-hs">
      <h1 className="thu-title">Vào lớp</h1>
      {step.k === 'code' && (
        <form
          className="thu-card"
          onSubmit={(e) => {
            e.preventDefault();
            void enterCode();
          }}
        >
          <label className="thu-label">
            Mã lớp
            <input
              className="thu-input"
              data-testid="thu-code"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
          </label>
          <button
            type="submit"
            className="ui-btn ui-btn--primary"
            data-testid="thu-code-go"
            disabled={busy || code.length !== 6}
          >
            Vào
          </button>
        </form>
      )}
      {step.k === 'name' && (
        <div className="thu-card">
          <p className="thu-muted">{step.className} · Chọn tên của em</p>
          <div className="thu-names" role="list">
            {step.students.map((s) => (
              <button
                key={s.id}
                type="button"
                role="listitem"
                className="ui-btn thu-name"
                data-testid="thu-name"
                onClick={() => {
                  setMsg(null);
                  setStep({ ...step, k: 'pin', who: s });
                }}
              >
                {s.name}
              </button>
            ))}
          </div>
          <button type="button" className="ui-btn" onClick={() => setStep({ k: 'code' })}>
            Đổi mã lớp
          </button>
        </div>
      )}
      {step.k === 'pin' && (
        <form
          className="thu-card"
          onSubmit={(e) => {
            e.preventDefault();
            void enterPin();
          }}
        >
          <p className="thu-muted">{step.who.name}</p>
          <label className="thu-label">
            PIN (4 số)
            <input
              className="thu-input"
              data-testid="thu-pin"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            />
          </label>
          <div className="thu-row">
            <button
              type="button"
              className="ui-btn"
              onClick={() => {
                setMsg(null);
                setStep({ ...step, k: 'name' });
              }}
            >
              Đổi tên
            </button>
            <button
              type="submit"
              className="ui-btn ui-btn--primary"
              data-testid="thu-pin-go"
              disabled={busy || pin.length !== 4}
            >
              Vào lớp
            </button>
          </div>
        </form>
      )}
      {msg && (
        <p className="thu-error" role="alert" data-testid="thu-msg">
          {msg}
        </p>
      )}
    </main>
  );
}

const STATUS_TEXT: Record<LiveStatus, string> = {
  connecting: 'Đang nối…',
  open: 'Đã nối',
  closed: 'Mất kết nối, đang thử lại…',
};

/** Trong buổi: Player thật, sự kiện gửi lên phòng. */
function Room({ joined, name, onLeave }: { joined: Joined; name: string; onLeave: () => void }) {
  const [course] = useState(thuCourse);
  const [log, setLog] = useState<SessionLog | null>(null);
  const [status, setStatus] = useState<LiveStatus>('connecting');
  const [left, setLeft] = useState(0);
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    let l: SessionLog | null = null;
    const sink: LiveSink = new LiveSink({
      url: roomUrl(joined.sessionId, joined.token),
      role: 'student',
      queue: new IdbLiveQueue(joined.sessionId, joined.actor),
      onStatus: setStatus,
      onPending: setLeft,
      onMessage: (m) => {
        // `seq` tiếp từ số lớn nhất phòng đã giữ hoặc còn trong hàng đợi (vào lại buổi không trùng).
        if (m.type === 'welcome' && !l) {
          l = new SessionLog(
            {
              actor: joined.actor,
              role: 'student',
              school: joined.school,
              class: joined.classId,
              session: joined.sessionId,
              course: joined.course,
              rev: joined.rev,
            },
            sink,
            Date.now,
            Math.max(Number(m.lastSeq) || 0, sink.maxSeq),
          );
          setLog(l);
        }
        if (m.type === 'ended') {
          setEnded(true);
          sink.stop();
        }
      },
    });
    void sink.start();
    return () => sink.stop();
  }, [joined]);

  if (ended)
    return (
      <main className="thu" data-testid="thu-ended">
        <p className="thu-card">Buổi học đã kết thúc.</p>
        <button type="button" className="ui-btn" onClick={onLeave}>
          Về màn vào lớp
        </button>
      </main>
    );
  return (
    <>
      <div className="thu-status" data-testid="thu-status" data-status={status} data-left={left}>
        {name} · {STATUS_TEXT[status]}
        {left > 0 && ` · Chờ gửi ${left}`}
      </div>
      {log ? (
        <Player course={course} mode="teach" onExit={onLeave} notes={NOTES} log={log} />
      ) : (
        <div className="loading">Đang vào lớp…</div>
      )}
    </>
  );
}
