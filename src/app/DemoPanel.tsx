// Khung "Dữ liệu demo" ở màn đăng nhập (mốc 12, bản 0.12.12). Chỉ hiện khi máy chủ chạy trên máy
// (`DEV_TOOLS=1`: đường `/dev/demo` có); bản thật thì không hiện gì. Nạp một bước hoặc cả chuỗi (Demo tổng);
// mỗi lần nạp xóa demo cũ rồi dựng lại, nên hỏi xác nhận trước.
import { useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';

interface Step {
  step: number;
  title: string;
  note: string;
}
interface Result {
  step: number;
  title: string;
  password: string;
  accounts: { role: string; email: string; name: string }[];
  classes: { name: string; students: { name: string; pin: string }[] }[];
}

export function DemoPanel({ onPick }: { onPick: (email: string, password: string) => void }) {
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [pick, setPick] = useState(1);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  useEffect(() => {
    void api<{ steps: Step[] }>('GET', '/dev/demo').then((r) => {
      if (r.ok) setSteps(r.data.steps);
    });
  }, []);
  if (!steps) return null;
  const run = async (step: number) => {
    const s = steps[step - 1];
    const d = await confirmDialog({
      title: step === steps.length ? 'Nạp dữ liệu Demo tổng?' : `Nạp demo bước ${step}?`,
      body: `Xóa dữ liệu demo hiện có (tài khoản @demo.local, Trường Hoa Sen, bài và giáo trình demo) rồi nạp lại tới bước ${step}: ${s.title}. Dữ liệu khác không bị đụng tới.`,
      confirmLabel: 'Nạp',
    });
    if (!d.ok) return;
    setBusy(true);
    const r = await api<Result>('POST', '/dev/demo', { step });
    setBusy(false);
    if (!r.ok) return toast(r.message);
    setRes(r.data);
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
          onClick={() => void run(steps.length)}
          data-testid="demo-all"
        >
          Nạp dữ liệu Demo tổng
        </button>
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
      {busy && <p className="acc-demo__hint">Đang nạp, chờ chút…</p>}
      {res && (
        <div data-testid="demo-result">
          <p className="acc-demo__hint">
            Đã nạp: <b>{res.title}</b>. Bấm một tài khoản để điền vào ô đăng nhập.
          </p>
          <ul className="acc-demo__list">
            {res.accounts.map((a) => (
              <li key={a.email}>
                <button
                  type="button"
                  className="acc-link"
                  onClick={() => onPick(a.email, res.password)}
                >
                  {a.email}
                </button>
                <span>
                  {' '}
                  · {a.role} · {a.name}
                </span>
              </li>
            ))}
          </ul>
          {res.classes.map((k) => (
            <p className="acc-demo__hint" key={k.name}>
              Lớp {k.name}, PIN học sinh: {k.students.map((s) => `${s.name} ${s.pin}`).join('; ')}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
