// Màn học sinh vào buổi (mốc 11 đợt 4, mốc 12 đợt 6; KIEN-TRUC 12.3): mã buổi 6 số (trên màn hình giáo viên,
// hoặc quét QR của màn đó) → chọn tên hoặc quét thẻ (QR thẻ chứa trường + mã học sinh, P6) → PIN 4 số chung
// toàn trường. Chỉ vào được khi buổi đang dạy; buổi kết thúc là phiên hết. Máy dùng chung có nút "Đổi người".
// Không tải mã trình soạn (KIEN-TRUC 3).
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { api, type ApiResult } from '../core/apiClient';
import { parseLearnLink, type LearnLink } from '../core/rosterRules';
import { Version } from '../ui/Version';
import { startScan } from './qrScan';
import '../ui/ui.css';
import './learn.css';

interface Roster {
  className: string;
  schoolName: string;
  schoolId: string;
  students: { id: string; name: string }[];
}
interface Joined {
  token: string;
  name: string;
  className: string;
  schoolName: string;
  sessionId: string;
}
type Who = { id: string; name: string };
type Step =
  | { k: 'code' }
  | { k: 'scan'; for: 'code' | 'card'; code?: string; roster?: Roster }
  | { k: 'name'; code: string; roster: Roster }
  | { k: 'pin'; code: string; roster: Roster; who: Who }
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
const NOT_CARD = 'QR này không phải thẻ đăng nhập StoryCraft của trường này.';
const CARD_READ = 'Đã đọc thẻ. Nhập mã buổi trên màn hình giáo viên.';
/** Link của thẻ (chưa có mã buổi) trên địa chỉ trang lúc mở. */
const cardInHash = (): LearnLink | null => {
  const l = parseLearnLink(location.hash);
  return l && !l.code ? l : null;
};

export function LearnApp() {
  const [step, setStep] = useState<Step>(() => {
    const j = readJoined();
    return j ? { k: 'in', joined: j } : { k: 'code' };
  });
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  /** Thẻ đã quét trước khi có mã buổi (mở link của thẻ): nhập mã buổi xong thì vào thẳng bước PIN. */
  const [card, setCard] = useState<LearnLink | null>(cardInHash);
  const [msg, setMsg] = useState<string | null>(() => (cardInHash() ? CARD_READ : null));
  const [busy, setBusy] = useState(false);

  /** Học sinh của thẻ trong danh sách buổi (đúng trường). */
  const cardWho = (r: Roster, c: LearnLink | null): Who | undefined =>
    c?.student && c.school === r.schoolId ? r.students.find((s) => s.id === c.student) : undefined;

  const applyRoster = (c: string, r: ApiResult<Roster>, pending: LearnLink | null) => {
    setBusy(false);
    if (!r.ok) {
      setStep({ k: 'code' });
      return setMsg(r.message);
    }
    setMsg(null);
    setCode(c);
    const who = cardWho(r.data, pending);
    if (pending && !who) setMsg('Thẻ này không có tên trong buổi. Chọn tên của em.');
    setStep(
      who ? { k: 'pin', code: c, roster: r.data, who } : { k: 'name', code: c, roster: r.data },
    );
  };
  const rosterOf = (c: string) => api<Roster>('GET', `/hoc/buoi/${encodeURIComponent(c)}`);
  const openSession = async (c: string, pending = card) => {
    setBusy(true);
    applyRoster(c, await rosterOf(c), pending);
  };

  // Mở từ link trên QR của màn giáo viên (#/hoc?c=…): mở danh sách buổi. Link thẻ đọc ở `cardInHash`.
  useEffect(() => {
    if (step.k !== 'code') return;
    const link = parseLearnLink(location.hash);
    if (!link?.code) return;
    let alive = true;
    void rosterOf(link.code).then((r) => alive && applyRoster(link.code!, r, null));
    return () => {
      alive = false;
    };
    // Chỉ đọc địa chỉ một lần khi mở trang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enterCode = (e: FormEvent) => {
    e.preventDefault();
    void openSession(code.trim());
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
    setCard(null);
    saveJoined(r.data);
    history.replaceState(null, '', '#/hoc');
    setStep({ k: 'in', joined: r.data });
  };
  const leave = useCallback((message: string | null = null) => {
    saveJoined(null);
    setCode('');
    setPin('');
    setCard(null);
    setMsg(message);
    history.replaceState(null, '', '#/hoc');
    setStep({ k: 'code' });
  }, []);
  /** Đọc được một QR khi đang quét. */
  const onScan = (link: LearnLink) => {
    if (step.k !== 'scan') return;
    if (step.for === 'code') {
      if (link.code) return void openSession(link.code);
      // Quét nhầm thẻ trước: nhớ thẻ, chờ mã buổi.
      setCard(link);
      setMsg(CARD_READ);
      return setStep({ k: 'code' });
    }
    const who = step.roster && cardWho(step.roster, link);
    if (!who || !step.roster || !step.code) {
      setMsg(NOT_CARD);
      return setStep({ k: 'name', code: step.code!, roster: step.roster! });
    }
    setMsg(null);
    setStep({ k: 'pin', code: step.code, roster: step.roster, who });
  };

  return (
    <main className="learn" data-testid="learn">
      <div className="learn__row" style={{ justifyContent: 'space-between' }}>
        <h1 className="learn__h">Vào buổi học</h1>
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
            Mã buổi (6 số, trên màn hình giáo viên)
            <input
              className="learn__input"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              value={code}
              aria-label="Mã buổi"
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
          </label>
          <div className="learn__row">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() => {
                setMsg(null);
                setStep({ k: 'scan', for: 'code' });
              }}
            >
              Quét QR trên màn hình giáo viên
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
          hint={
            step.for === 'code'
              ? 'Đưa QR trên màn hình giáo viên vào trước camera.'
              : 'Đưa QR trên thẻ của em vào trước camera.'
          }
          onLink={onScan}
          onBad={() => setMsg(NOT_CARD)}
          onCancel={(m) => {
            setMsg(m);
            setStep(
              step.for === 'card' && step.code && step.roster
                ? { k: 'name', code: step.code, roster: step.roster }
                : { k: 'code' },
            );
          }}
        />
      )}
      {step.k === 'name' && (
        <section className="learn__card">
          <p className="learn__big">
            {step.roster.className ? `Lớp ${step.roster.className} · ` : ''}
            {step.roster.schoolName}
          </p>
          <p>Chọn tên của em, hoặc quét thẻ:</p>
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
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() => {
                setMsg(null);
                setStep({ k: 'scan', for: 'card', code: step.code, roster: step.roster });
              }}
            >
              Quét thẻ
            </button>
            <button type="button" className="ui-btn ui-btn--line" onClick={() => leave()}>
              Đổi mã buổi
            </button>
          </div>
        </section>
      )}
      {step.k === 'pin' && (
        <form className="learn__card" onSubmit={(e) => void enterPin(e)}>
          <p className="learn__big" data-testid="learn-who">
            {step.who.name}
            {step.roster.className ? ` · lớp ${step.roster.className}` : ''}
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
              Vào buổi
            </button>
          </div>
        </form>
      )}
      {step.k === 'in' && <InClass joined={step.joined} onLeave={leave} />}
    </main>
  );
}

function Scanner({
  hint,
  onLink,
  onBad,
  onCancel,
}: {
  hint: string;
  onLink: (link: LearnLink) => void;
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
      onLink(link);
    })
      .then((s) => {
        if (done) s();
        else stop = s;
      })
      .catch(() => onCancel('Không mở được camera. Nhập bằng tay.'));
    return () => {
      done = true;
      stop?.();
    };
    // Chỉ bật camera một lần khi mở bước quét.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <section className="learn__card" data-testid="learn-scan">
      <p>{hint}</p>
      <video ref={video} className="learn__video" playsInline muted />
      <div className="learn__row">
        <button type="button" className="ui-btn ui-btn--line" onClick={() => onCancel(null)}>
          Nhập bằng tay
        </button>
      </div>
    </section>
  );
}

/** Đã vào buổi. Hỏi máy chủ mỗi 4 giây: buổi kết thúc thì về màn nhập mã (phiên hết). */
function InClass({ joined, onLeave }: { joined: Joined; onLeave: (msg?: string | null) => void }) {
  const [lesson, setLesson] = useState<string | null>(null);
  const [link, setLink] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const check = async () => {
      const r = await api<{ lessonTitle?: string | null }>('GET', '/hoc/phien', undefined, {
        'x-sc-student': joined.token,
      });
      if (!alive) return;
      if (r.ok) setLesson(r.data.lessonTitle ?? null);
      else if (r.status === 410 || r.status === 401)
        onLeave(r.status === 410 ? 'Buổi đã kết thúc.' : null);
    };
    void check();
    const t = setInterval(() => void check(), 4000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [joined.token, onLeave]);
  // S3: em tự gửi link sản phẩm (Padlet, Canva, ảnh trên Drive…) vào đúng buổi, đúng em.
  const send = async (e: FormEvent) => {
    e.preventDefault();
    const r = await api(
      'POST',
      '/hoc/san-pham',
      { url: link.trim() },
      { 'x-sc-student': joined.token },
    );
    if (!r.ok) return setSent(r.message);
    setSent('Đã gửi sản phẩm cho thầy cô.');
    setLink('');
  };
  return (
    <section className="learn__card" data-testid="learn-in">
      <p className="learn__big">Em đã vào buổi, {joined.name}.</p>
      <p className="learn__muted">
        {joined.className ? `Lớp ${joined.className} · ` : ''}
        {joined.schoolName}.
      </p>
      <p className="learn__big" data-testid="learn-lesson">
        {lesson ? `Đang học: ${lesson}` : 'Chờ giáo viên bắt đầu bài.'}
      </p>
      <form className="learn__card" onSubmit={(e) => void send(e)} data-testid="learn-work">
        <label className="learn__label">
          Gửi sản phẩm (dán link)
          <input
            className="learn__input"
            type="url"
            inputMode="url"
            placeholder="https://…"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            data-testid="learn-work-url"
            required
          />
        </label>
        {sent && (
          <p className="learn__muted" role="status" data-testid="learn-work-msg">
            {sent}
          </p>
        )}
        <div className="learn__row">
          <button type="submit" className="ui-btn ui-btn--primary">
            Gửi sản phẩm
          </button>
        </div>
      </form>
      <div className="learn__row">
        <button type="button" className="ui-btn ui-btn--line" onClick={() => onLeave(null)}>
          Đổi người
        </button>
      </div>
    </section>
  );
}
