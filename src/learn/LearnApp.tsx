// Màn học sinh vào lớp (mốc 11 đợt 4, KIEN-TRUC 6.2): mã lớp 6 số → chọn tên → PIN 4 số, hoặc quét QR
// trên thẻ (điền sẵn lớp và tên, chỉ còn PIN). Chỉ vào được khi lớp đang có buổi; buổi kết thúc là phiên
// hết. Máy dùng chung có nút "Đổi người". Không tải mã trình soạn (KIEN-TRUC 3).
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { api, type ApiResult } from '../core/apiClient';
import { parseLearnLink } from '../core/rosterRules';
import { Version } from '../ui/Version';
import { startScan } from './qrScan';
import '../ui/ui.css';
import './learn.css';

interface Roster {
  className: string;
  schoolName: string;
  students: { id: string; name: string }[];
}
interface Joined {
  token: string;
  name: string;
  className: string;
  schoolName: string;
  sessionId: string;
}
type Step =
  | { k: 'code' }
  | { k: 'scan' }
  | { k: 'name'; code: string; roster: Roster }
  | { k: 'pin'; code: string; roster: Roster; who: { id: string; name: string } }
  | { k: 'in'; joined: Joined };

/** Mã vào buổi giữ theo thẻ trình duyệt (đóng thẻ là hết), không lưu tên học sinh lâu dài trên máy. */
const KEY = 'sc-hoc';
const readJoined = (): Joined | null => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Joined | null;
  } catch {
    return null;
  }
};
const saveJoined = (j: Joined | null) => {
  try {
    if (j) sessionStorage.setItem(KEY, JSON.stringify(j));
    else sessionStorage.removeItem(KEY);
  } catch {
    /* không lưu được thì vẫn chạy */
  }
};

export function LearnApp() {
  const [step, setStep] = useState<Step>(() => {
    const j = readJoined();
    return j ? { k: 'in', joined: j } : { k: 'code' };
  });
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const applyRoster = (c: string, studentId: string | null, r: ApiResult<Roster>) => {
    setBusy(false);
    if (!r.ok) {
      setStep({ k: 'code' });
      return setMsg(r.message);
    }
    setMsg(null);
    setCode(c);
    const who = studentId ? r.data.students.find((s) => s.id === studentId) : undefined;
    setStep(
      who ? { k: 'pin', code: c, roster: r.data, who } : { k: 'name', code: c, roster: r.data },
    );
  };
  const rosterOf = (c: string) => api<Roster>('GET', `/hoc/lop/${encodeURIComponent(c)}`);
  const openClass = async (c: string, studentId: string | null = null) => {
    setBusy(true);
    applyRoster(c, studentId, await rosterOf(c));
  };

  // Mở từ link trên QR (#/hoc?c=…&s=…): điền sẵn lớp và tên.
  useEffect(() => {
    if (step.k !== 'code') return;
    const link = parseLearnLink(location.hash);
    if (!link) return;
    let alive = true;
    void rosterOf(link.code).then((r) => alive && applyRoster(link.code, link.student, r));
    return () => {
      alive = false;
    };
    // Chỉ đọc địa chỉ một lần khi mở trang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enterCode = (e: FormEvent) => {
    e.preventDefault();
    void openClass(code.trim());
  };
  const enterPin = async (e: FormEvent) => {
    e.preventDefault();
    if (step.k !== 'pin') return;
    setBusy(true);
    const r = await api<Joined>('POST', '/hoc/vao', {
      code: step.code,
      student: step.who.id,
      pin,
    });
    setBusy(false);
    setPin('');
    if (!r.ok) return setMsg(r.message);
    setMsg(null);
    saveJoined(r.data);
    history.replaceState(null, '', '#/hoc');
    setStep({ k: 'in', joined: r.data });
  };
  const leave = useCallback((message: string | null = null) => {
    saveJoined(null);
    setCode('');
    setPin('');
    setMsg(message);
    history.replaceState(null, '', '#/hoc');
    setStep({ k: 'code' });
  }, []);

  return (
    <main className="learn" data-testid="learn">
      <div className="learn__row" style={{ justifyContent: 'space-between' }}>
        <h1 className="learn__h">Vào lớp</h1>
        <Version />
      </div>
      {msg && (
        <p className="learn__msg" role="alert" data-testid="learn-msg">
          {msg}
        </p>
      )}
      {step.k === 'code' && (
        <form className="learn__card" onSubmit={enterCode}>
          <label className="learn__label">
            Mã lớp (6 số)
            <input
              className="learn__input"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              value={code}
              aria-label="Mã lớp"
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
          </label>
          <div className="learn__row">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() => {
                setMsg(null);
                setStep({ k: 'scan' });
              }}
            >
              Quét QR trên thẻ
            </button>
            <button
              type="submit"
              className="ui-btn ui-btn--primary"
              disabled={busy || code.length !== 6}
            >
              Tiếp
            </button>
          </div>
        </form>
      )}
      {step.k === 'scan' && (
        <Scanner
          onLink={(c, s) => void openClass(c, s)}
          onBad={() => setMsg('QR này không phải thẻ đăng nhập StoryCraft.')}
          onCancel={(m) => {
            setMsg(m);
            setStep({ k: 'code' });
          }}
        />
      )}
      {step.k === 'name' && (
        <section className="learn__card">
          <p className="learn__big">
            Lớp {step.roster.className} · {step.roster.schoolName}
          </p>
          <p>Chọn tên của em:</p>
          <div className="learn__names" data-testid="learn-names">
            {step.roster.students.map((s) => (
              <button
                key={s.id}
                type="button"
                className="learn__name"
                onClick={() => {
                  setMsg(null);
                  setStep({ k: 'pin', code: step.code, roster: step.roster, who: s });
                }}
              >
                {s.name}
              </button>
            ))}
          </div>
          <div className="learn__row">
            <button type="button" className="ui-btn ui-btn--line" onClick={() => leave()}>
              Đổi mã lớp
            </button>
          </div>
        </section>
      )}
      {step.k === 'pin' && (
        <form className="learn__card" onSubmit={(e) => void enterPin(e)}>
          <p className="learn__big" data-testid="learn-who">
            {step.who.name} · lớp {step.roster.className}
          </p>
          <label className="learn__label">
            PIN (4 số)
            <input
              className="learn__input"
              type="password"
              inputMode="numeric"
              maxLength={4}
              autoFocus
              value={pin}
              aria-label="PIN"
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            />
          </label>
          <div className="learn__row">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() => setStep({ k: 'name', code: step.code, roster: step.roster })}
            >
              Không phải em
            </button>
            <button
              type="submit"
              className="ui-btn ui-btn--primary"
              disabled={busy || pin.length !== 4}
            >
              Vào lớp
            </button>
          </div>
        </form>
      )}
      {step.k === 'in' && <InClass joined={step.joined} onLeave={leave} />}
    </main>
  );
}

function Scanner({
  onLink,
  onBad,
  onCancel,
}: {
  onLink: (code: string, student: string | null) => void;
  onBad: () => void;
  onCancel: (msg: string | null) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    let stop: (() => void) | null = null;
    let done = false;
    void startScan(video.current!, (text) => {
      if (done) return;
      const link = parseLearnLink(text);
      if (!link) return onBad();
      done = true;
      stop?.();
      onLink(link.code, link.student);
    })
      .then((s) => {
        if (done) s();
        else stop = s;
      })
      .catch(() => onCancel('Không mở được camera. Nhập mã lớp bằng tay.'));
    return () => {
      done = true;
      stop?.();
    };
    // Chỉ bật camera một lần khi mở bước quét.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <section className="learn__card" data-testid="learn-scan">
      <p>Đưa QR trên thẻ vào trước camera.</p>
      <video ref={video} className="learn__video" playsInline muted />
      <div className="learn__row">
        <button type="button" className="ui-btn ui-btn--line" onClick={() => onCancel(null)}>
          Nhập mã lớp
        </button>
      </div>
    </section>
  );
}

/** Đã vào buổi. Hỏi máy chủ mỗi 4 giây: buổi kết thúc thì về màn nhập mã (phiên hết). */
function InClass({ joined, onLeave }: { joined: Joined; onLeave: (msg?: string | null) => void }) {
  useEffect(() => {
    let alive = true;
    const check = async () => {
      const r = await api('GET', '/hoc/phien', undefined, { 'x-sc-student': joined.token });
      if (!alive) return;
      if (!r.ok && (r.status === 410 || r.status === 401))
        onLeave(r.status === 410 ? 'Buổi đã kết thúc.' : null);
    };
    void check();
    const t = setInterval(() => void check(), 4000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [joined.token, onLeave]);
  return (
    <section className="learn__card" data-testid="learn-in">
      <p className="learn__big">Em đã vào buổi, {joined.name}.</p>
      <p className="learn__muted">
        Lớp {joined.className} · {joined.schoolName}. Chờ giáo viên bắt đầu bài.
      </p>
      <div className="learn__row">
        <button type="button" className="ui-btn ui-btn--line" onClick={() => onLeave(null)}>
          Đổi người
        </button>
      </div>
    </section>
  );
}
