// Mật khẩu tạm (0.13.8, bản phác `docs/ban-phac/admin-tai-khoan/tao-tai-khoan.html` màn 3): tài khoản do Admin tạo
// hoặc cấp lại phải đặt mật khẩu mới trước khi dùng app; không hỏi mật khẩu hiện tại (vừa đăng nhập bằng mật khẩu tạm).
import { useState, type FormEvent } from 'react';
import { api } from '../core/apiClient';
import { toast } from '../ui/overlay';
import { logout, refreshMe } from './accountState';

export function ForcePassword() {
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const short = next.length > 0 && next.length < 8;
  const ready = next.length >= 8 && next === again && !busy;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    const r = await api('POST', '/auth/password', { new: next });
    setBusy(false);
    if (!r.ok) return setMsg(r.message);
    toast('Đã đặt mật khẩu mới.');
    await refreshMe();
  };
  return (
    <div className="acc" data-testid="force-password">
      <main className="acc__main">
        <form className="acc-card acc-form" onSubmit={(e) => void submit(e)}>
          <h1 className="acc-h2">Đặt mật khẩu mới</h1>
          <p className="acc-muted">
            Bạn đang dùng mật khẩu tạm do quản trị cấp. Hãy đặt mật khẩu của riêng bạn để tiếp tục.
          </p>
          <label className="acc-field">
            <span>Mật khẩu mới</span>
            <input
              className="ui-input"
              type="password"
              autoComplete="new-password"
              value={next}
              data-testid="force-new"
              onChange={(e) => setNext(e.target.value)}
            />
          </label>
          {short && <p className="acc-msg">Mật khẩu cần ít nhất 8 ký tự.</p>}
          <label className="acc-field">
            <span>Nhập lại mật khẩu mới</span>
            <input
              className="ui-input"
              type="password"
              autoComplete="new-password"
              value={again}
              data-testid="force-again"
              onChange={(e) => setAgain(e.target.value)}
            />
          </label>
          {again && next !== again && <p className="acc-msg">Hai mật khẩu chưa giống nhau.</p>}
          {msg && (
            <p className="acc-msg" role="alert">
              {msg}
            </p>
          )}
          <div className="acc-row">
            <button
              type="submit"
              className="ui-btn ui-btn--primary"
              disabled={!ready}
              data-testid="force-submit"
            >
              Lưu và vào app
            </button>
            <button type="button" className="ui-btn ui-btn--line" onClick={() => void logout()}>
              Đăng xuất
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
