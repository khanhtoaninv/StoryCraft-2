// Khung "Dữ liệu demo" ở màn đăng nhập (mốc 12, bản 0.12.13; bản 3.2 đợt 9: học sinh không PIN). Chỉ hiện khi máy chủ chạy trên máy
// (`DEV_TOOLS=1`: đường `/dev/demo` có); bản thật thì không hiện gì. Nạp một bước hoặc cả chuỗi (Demo tổng);
// mỗi lần nạp xóa demo cũ rồi dựng lại, nên hỏi xác nhận trước.
import { useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { setRehearsal } from './RehearsalGuide';

/** Bước "Demo tổng" (có sẵn 3 tuần đã dạy). Bước 6 là diễn tập (trường trống). */
const TOTAL = 5;

interface Step {
  step: number;
  title: string;
  note: string;
}
interface Acc {
  role: string;
  email: string;
  name: string;
}
interface Result {
  step: number;
  title: string;
  password: string;
  accounts: Acc[];
  invited?: { name: string; email: string }[];
  classes: { name: string; students: { name: string }[] }[];
}

export function DemoPanel({
  onLogin,
}: {
  onLogin: (email: string, password: string) => Promise<string | null>;
}) {
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [pick, setPick] = useState(1);
  const [busy, setBusy] = useState(false);
  // Giây đã chờ khi đang nạp (bước 5 lâu), để người dùng biết máy không treo.
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (!busy) return setSecs(0);
    const t = setInterval(() => setSecs((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, [busy]);
  const [res, setRes] = useState<Result | null>(null);
  const [accounts, setAccounts] = useState<Acc[]>([]);
  const [password, setPassword] = useState('matkhau123');
  // 0.12.170: nạp danh sách có thử lại (máy chủ máy thử khởi động lại thì lần đầu có thể lỗi); 404 / 403 là bản thật, không có khung.
  const [load, setLoad] = useState<'wait' | 'none' | 'failed'>('wait');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let dead = false;
    void (async () => {
      setLoad('wait');
      for (let i = 0; i < 4 && !dead; i++) {
        const r = await api<{ steps: Step[]; password: string; accounts: Acc[] }>('GET', '/dev/demo');
        if (dead) return;
        if (r.ok) {
          setSteps(r.data.steps);
          setPassword(r.data.password);
          setAccounts(r.data.accounts);
          return;
        }
        if (r.status === 404 || r.status === 403) return setLoad('none');
        await new Promise((ok) => setTimeout(ok, 1200));
      }
      if (!dead) setLoad('failed');
    })();
    return () => {
      dead = true;
    };
  }, [tick]);
  if (!steps) {
    if (load === 'none') return null;
    // Giữ chỗ để bố cục màn đăng nhập không nhảy khi khung hiện ra.
    return (
      <section
        className="acc-card acc-demo acc-demo--wait"
        data-testid="demo-wait"
        aria-busy={load === 'wait'}
      >
        <h2 className="acc-demo__title">Dữ liệu demo</h2>
        {load === 'wait' ? (
          <p className="acc-demo__hint">Đang tải danh sách…</p>
        ) : (
          <>
            <p className="acc-demo__hint">Chưa tải được danh sách demo.</p>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="demo-reload"
              onClick={() => setTick((n) => n + 1)}
            >
              Tải lại danh sách demo
            </button>
          </>
        )}
      </section>
    );
  }
  const run = async (step: number) => {
    const s = steps[step - 1];
    const d = await confirmDialog({
      title:
        step === TOTAL
          ? 'Nạp dữ liệu Demo tổng?'
          : step === 6
            ? 'Bắt đầu diễn tập học kỳ thu nhỏ?'
            : `Nạp demo bước ${step}?`,
      body: `Xóa dữ liệu demo hiện có (tài khoản @demo.local, Trường Hoa Sen, bài và giáo trình demo) rồi nạp lại tới bước ${step}: ${s.title}. Dữ liệu khác không bị đụng tới.`,
      confirmLabel: 'Nạp',
    });
    if (!d.ok) return;
    setBusy(true);
    const r = await api<Result>('POST', '/dev/demo', { step });
    setBusy(false);
    if (!r.ok) return toast(r.message);
    setRes(r.data);
    setAccounts(r.data.accounts);
    // S5: bước 6 (diễn tập) bật thẻ "Hướng dẫn diễn tập" ở mọi màn; bước khác tắt.
    setRehearsal(step === 6);
    toast(`Đã nạp demo tới bước ${step}.`);
  };
  return (
    <section className="acc-card acc-demo" data-testid="demo-panel">
      <h2 className="acc-demo__title">Dữ liệu demo</h2>
      <p className="acc-demo__hint">
        Chỉ có khi chạy trên máy. Mật khẩu chung mọi tài khoản demo: <b>matkhau123</b>.
      </p>
      <div className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          disabled={busy}
          onClick={() => void run(TOTAL)}
          data-testid="demo-all"
        >
          Nạp dữ liệu Demo tổng
        </button>
        {steps.length >= 6 && (
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={busy}
            onClick={() => void run(6)}
            data-testid="demo-rehearsal"
          >
            Diễn tập học kỳ thu nhỏ
          </button>
        )}
      </div>
      <div className="acc-row">
        <select
          className="ui-input"
          value={pick}
          onChange={(e) => setPick(Number(e.target.value))}
          aria-label="Bước demo"
          data-testid="demo-step"
        >
          {steps.map((s) => (
            <option key={s.step} value={s.step}>
              Bước {s.step}: {s.title}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={busy}
          onClick={() => void run(pick)}
          data-testid="demo-run"
        >
          Nạp bước này
        </button>
      </div>
      <p className="acc-demo__hint">{steps[pick - 1].note}</p>
      {busy && (
        <p className="acc-demo__hint" role="status">
          Đang nạp, đã {secs} giây. Bước 5 thường mất 30–50 giây, đừng đóng trang.
        </p>
      )}
      <p className="acc-demo__hint">
        Bấm "Vào" ở một tài khoản để đăng nhập luôn (cần đã nạp dữ liệu).
      </p>
      <ul className="acc-demo__list" data-testid="demo-accounts">
        {accounts.map((a) => (
          <li key={a.email} className="acc-demo__row">
            <span>
              <b>{a.name}</b> · {a.role}
              <br />
              <small>{a.email}</small>
            </span>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={busy}
              onClick={() =>
                void (async () => {
                  setBusy(true);
                  const m = await onLogin(a.email, password);
                  setBusy(false);
                  if (m) toast(m);
                })()
              }
              data-testid={`demo-enter-${a.email.split('@')[0]}`}
            >
              Vào
            </button>
          </li>
        ))}
      </ul>
      {res?.invited?.map((u) => (
        <p className="acc-demo__hint" key={u.email}>
          Chờ nhận lời mời: {u.name} ({u.email}), chưa đăng nhập được.
        </p>
      ))}
      {res &&
        res.classes.map((k) => (
          <p className="acc-demo__hint" key={k.name} data-testid="demo-result">
            Lớp {k.name}: {k.students.map((s) => s.name).join(', ')}
          </p>
        ))}
      {res && res.classes.length > 0 && (
        <p className="acc-demo__hint">
          Học sinh không có tài khoản, không PIN: vào buổi Live bằng mã buổi và chọn tên.
        </p>
      )}
    </section>
  );
}
