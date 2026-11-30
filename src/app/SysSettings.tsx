// Cài đặt của Admin (SPEC §15): thẻ Theme (§7.6), thẻ Dịch vụ AI (khóa OpenAI dùng cho cả hệ thống, §12.4; khóa gửi
// lên một lần, sau khi lưu chỉ hiện 4 ký tự cuối) và thẻ Dạng bài, thẻ Bản đồ (§11.7).
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { Badge, Card, Tabs } from './OpsKit';
import { DangBaiSettings } from './DangBaiSettings';
import { MapSettings } from './MapSettings';
import { ThemeSettings } from './ThemeSettings';
import './reading-grade.css';

interface KeyStatus {
  ready: boolean;
  saved: boolean;
  last4: string | null;
  broken: boolean;
  updatedAt: number | null;
}

export function Settings() {
  const [tab, setTab] = useState('api');
  return (
    <>
      <div className="set-tabs">
        <Tabs
          label="Cài đặt"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'theme', label: 'Theme' },
            { id: 'api', label: 'Dịch vụ AI' },
            { id: 'reading', label: 'Dạng bài' },
            { id: 'map', label: 'Bản đồ' },
          ]}
        />
      </div>
      {tab === 'api' && <ApiSettings />}
      {tab === 'theme' && <ThemeSettings />}
      {tab === 'reading' && <DangBaiSettings />}
      {tab === 'map' && <MapSettings />}
    </>
  );
}

function ApiSettings() {
  const [st, setSt] = useState<KeyStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState<'save' | 'test' | null>(null);
  const load = useCallback(() => {
    void api<KeyStatus>('GET', '/sys/settings/api').then((r) =>
      r.ok ? setSt(r.data) : setError(r.message),
    );
  }, []);
  useEffect(load, [load]);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!key.trim() || busy) return;
    setBusy('save');
    const r = await api<KeyStatus>('PUT', '/sys/settings/api', { key: key.trim() });
    setBusy(null);
    if (!r.ok) return toast(r.message, 'error');
    setKey('');
    setSt(r.data);
    toast('Đã lưu khóa OpenAI. Bấm "Thử khóa" để kiểm tra.');
  };
  const remove = async () => {
    const ok = await confirmDialog({
      title: 'Gỡ khóa OpenAI?',
      body: 'Cả hệ thống thôi tạo script, Tạo âm và gợi ý câu hỏi cho tới khi nhập khóa mới. Script, âm đã tạo vẫn giữ nguyên.',
      confirmLabel: 'Gỡ khóa',
      danger: true,
    });
    if (!ok.ok) return;
    const r = await api<KeyStatus>('DELETE', '/sys/settings/api');
    if (!r.ok) return toast(r.message, 'error');
    setSt(r.data);
    toast('Đã gỡ khóa OpenAI.');
  };
  const test = async () => {
    setBusy('test');
    const r = await api('POST', '/sys/settings/api/test', {});
    setBusy(null);
    if (!r.ok) return toast(r.message, 'error');
    toast('Khóa dùng được.');
  };

  return (
    <Card title="Khóa OpenAI" testId="sys-api">
      <p className="acc-muted">
        Một khóa cho cả hệ thống: tạo script (Whisper), Tạo âm, gợi ý câu hỏi và các việc AI của
        Reading. Khóa được mã hóa ở máy chủ, không gửi xuống trình duyệt.
      </p>
      {error && (
        <p className="acc-warn" role="alert">
          {error}
        </p>
      )}
      {st && !st.ready && (
        <p className="acc-warn" data-testid="sys-api-nosecret">
          Máy chủ chưa có SETTINGS_KEY nên chưa lưu khóa được. Điền một chuỗi ngẫu nhiên vào
          `server/.dev.vars` (trên máy) hoặc bằng `wrangler secret put SETTINGS_KEY`, rồi chạy lại
          máy chủ.
        </p>
      )}
      {st && (
        <p className="acc-row" data-testid="sys-api-status">
          {st.broken ? (
            <Badge tone="bad">Cần nhập lại (SETTINGS_KEY đã đổi)</Badge>
          ) : st.saved ? (
            <>
              <Badge tone="ok">Đã lưu</Badge>
              <span>Khóa kết thúc bằng {st.last4}</span>
            </>
          ) : (
            <Badge tone="warn">Chưa nhập khóa</Badge>
          )}
        </p>
      )}
      <form className="acc-form" onSubmit={(e) => void save(e)}>
        <label className="acc-field">
          <span>{st?.saved ? 'Khóa mới (thay khóa đang dùng)' : 'Khóa API'}</span>
          <input
            className="ui-input"
            type="password"
            autoComplete="off"
            placeholder="sk-…"
            value={key}
            disabled={!st?.ready}
            data-testid="sys-api-key"
            onChange={(e) => setKey(e.target.value)}
          />
        </label>
        <div className="acc-row">
          <button
            type="submit"
            className="ui-btn ui-btn--primary"
            data-testid="sys-api-save"
            disabled={!st?.ready || !key.trim() || busy !== null}
          >
            {busy === 'save' ? 'Đang lưu…' : 'Lưu khóa'}
          </button>
          {st?.saved && (
            <>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid="sys-api-test"
                disabled={st.broken || busy !== null}
                onClick={() => void test()}
              >
                {busy === 'test' ? 'Đang thử…' : 'Thử khóa'}
              </button>
              <button
                type="button"
                className="ui-btn ui-btn--danger-line"
                data-testid="sys-api-remove"
                disabled={busy !== null}
                onClick={() => void remove()}
              >
                Gỡ khóa…
              </button>
            </>
          )}
        </div>
      </form>
    </Card>
  );
}
