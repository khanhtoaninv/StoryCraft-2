// Màn thử của giáo viên (mốc 8 đợt 4, ẩn, gỡ ở mốc 12): một chạm "Mở buổi" → mã lớp 6 số và bảng
// câu trả lời của cả lớp, cập nhật ngay khi học sinh chọn / nộp (luật "một chạm", H6).
import { useEffect, useState } from 'react';
import { SessionLog } from '../core/events';
import { IdbLiveQueue, LiveSink, type LiveStatus } from '../core/liveSink';
import {
  endSession,
  openSession,
  roomUrl,
  type AnswerMsg,
  type Opened,
  type RosterRow,
} from './thuApi';
import { optionText, THU_QUIZ } from './thuCourse';

const KEY = 'storycraft-thu-gv';
const readSaved = (): Opened | null => {
  try {
    const s = sessionStorage.getItem(KEY);
    return s ? (JSON.parse(s) as Opened) : null;
  } catch {
    return null;
  }
};
const save = (o: Opened | null) => {
  try {
    if (o) sessionStorage.setItem(KEY, JSON.stringify(o));
    else sessionStorage.removeItem(KEY);
  } catch {
    /* chỉ để tải lại trang vẫn vào lại buổi */
  }
};

/** Câu trả lời mới nhất của từng học sinh cho câu của buổi thử. */
function merge(prev: Record<string, AnswerMsg>, list: AnswerMsg[]) {
  const next = { ...prev };
  for (const a of list) {
    if (a.obj !== THU_QUIZ.obj || a.q !== THU_QUIZ.q) continue;
    const old = next[a.student];
    if (!old || old.t <= a.t) next[a.student] = a;
  }
  return next;
}

export function ThuGv() {
  const [s, setS] = useState<Opened | null>(readSaved);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [roster, setRoster] = useState<RosterRow[]>([]);
  const [answers, setAnswers] = useState<Record<string, AnswerMsg>>({});
  const [status, setStatus] = useState<LiveStatus>('connecting');
  const [room, setRoom] = useState<{ sink: LiveSink; log: SessionLog } | null>(null);

  useEffect(() => {
    if (!s) return;
    let log: SessionLog | null = null;
    const sink: LiveSink = new LiveSink({
      url: roomUrl(s.sessionId, s.token),
      role: 'teacher',
      queue: new IdbLiveQueue(s.sessionId, s.actor),
      onStatus: setStatus,
      onMessage: (m) => {
        if (m.type === 'welcome' && !log) {
          const last = Math.max(Number(m.lastSeq) || 0, sink.maxSeq);
          log = new SessionLog(
            {
              actor: s.actor,
              role: 'teacher',
              school: s.school,
              class: s.classId,
              session: s.sessionId,
              course: s.course,
              rev: s.rev,
            },
            sink,
            Date.now,
            last,
          );
          // Lần đầu vào phòng (chưa phát gì) thì mở buổi; nối lại sau tải trang thì không.
          if (last === 0) log.open('live');
          setRoom({ sink, log });
        }
        if (m.type === 'roster') setRoster((m as unknown as { students: RosterRow[] }).students);
        if (m.type === 'answers')
          setAnswers((p) => merge(p, (m as unknown as { list: AnswerMsg[] }).list));
        if (m.type === 'answer') setAnswers((p) => merge(p, [m as unknown as AnswerMsg]));
        if (m.type === 'ended') {
          sink.stop();
          save(null);
          setS(null);
        }
      },
    });
    void sink.start();
    return () => sink.stop();
  }, [s]);

  const open = async () => {
    setBusy(true);
    const r = await openSession();
    setBusy(false);
    if (!r.ok) return setMsg(r.message);
    setMsg(null);
    setAnswers({});
    setRoster([]);
    setRoom(null);
    save(r.data);
    setS(r.data);
  };

  const end = async () => {
    if (!s) return;
    setBusy(true);
    if (room) {
      await room.log.close('user');
      // Chờ phòng nhận `session.end` (tối đa 2 giây) rồi mới đóng buổi.
      for (let i = 0; i < 20 && room.sink.unacked > 0; i++)
        await new Promise((r) => setTimeout(r, 100));
    }
    const r = await endSession(s.sessionId, s.token);
    setBusy(false);
    if (!r.ok) return setMsg(r.message);
    room?.sink.stop();
    save(null);
    setS(null);
    setRoom(null);
  };

  const done = Object.values(answers).filter((a) => a.verb === 'submit').length;

  return (
    <main className="thu thu--wide" data-testid="thu-gv">
      <h1 className="thu-title">Buổi dạy thử</h1>
      {!s ? (
        <div className="thu-card">
          <p className="thu-muted">Lớp thử 3A · Bài: Con mèo kêu thế nào?</p>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            data-testid="thu-open"
            disabled={busy}
            onClick={() => void open()}
          >
            Mở buổi
          </button>
        </div>
      ) : (
        <>
          <div className="thu-card thu-head">
            <div>
              <div className="thu-muted">{s.className} · Mã lớp</div>
              <div className="thu-code" data-testid="thu-class-code">
                {s.classCode}
              </div>
            </div>
            <div className="thu-muted" data-testid="thu-room-status" data-status={status}>
              {status === 'open' ? 'Đã nối phòng' : 'Đang nối phòng…'} · Đã nộp {done}/
              {roster.length || '—'}
            </div>
            <button
              type="button"
              className="ui-btn"
              data-testid="thu-end"
              disabled={busy}
              onClick={() => void end()}
            >
              Kết thúc buổi
            </button>
          </div>
          <table className="thu-table" data-testid="thu-board">
            <thead>
              <tr>
                <th>Học sinh</th>
                <th>Kết nối</th>
                <th>Lựa chọn</th>
                <th>Kết quả</th>
              </tr>
            </thead>
            <tbody>
              {roster.map((r) => {
                const a = answers[r.id];
                return (
                  <tr key={r.id} data-testid="thu-row" data-student={r.id}>
                    <td>{r.name}</td>
                    <td data-testid="thu-online">{r.online ? 'Có' : '—'}</td>
                    <td data-testid="thu-choice">{a ? (optionText(a.resp) ?? '—') : '—'}</td>
                    <td data-testid="thu-result">
                      {!a ? '—' : a.verb !== 'submit' ? 'Đang chọn' : a.ok ? 'Đúng' : 'Sai'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
      {msg && (
        <p className="thu-error" role="alert" data-testid="thu-msg">
          {msg}
        </p>
      )}
    </main>
  );
}
