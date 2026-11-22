// Đồng ý của một lớp (mốc 11 đợt 8; SPEC §20; KIEN-TRUC 7.4). Quản trị trường: chọn học sinh, loại, có /
// không, bằng chứng → "Ghi nhận" (máy chủ ghi `access_log`). Giáo viên của lớp: chỉ xem có / không.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import {
  CONSENT_KINDS,
  CONSENT_LABEL,
  cleanEvidence,
  type ConsentKind,
} from '../core/consentRules';
import { toast } from '../ui/overlay';

interface Last {
  granted: boolean;
  at: number;
  evidence: string;
  byName: string;
}
interface Row extends Record<ConsentKind, boolean> {
  id: string;
  name: string;
  anon: boolean;
  last?: Partial<Record<ConsentKind, Last>>;
}
interface Data {
  className: string;
  recording: { audio: boolean; photo: boolean };
  students: Row[];
}

export function ConsentPanel({ sid, cid, manage }: { sid: string; cid: string; manage: boolean }) {
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [kind, setKind] = useState<ConsentKind>('interaction');
  const [granted, setGranted] = useState(true);
  const [evidence, setEvidence] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(
    () =>
      void api<Data>('GET', `/schools/${sid}/classes/${cid}/consents`).then((r) => {
        if (r.ok) {
          setData(r.data);
          setErr(null);
        } else setErr(r.message);
      }),
    [sid, cid],
  );
  useEffect(load, [load]);

  if (err) return <p className="acc-warn">{err}</p>;
  if (!data) return <p className="acc-muted">Đang tải đồng ý…</p>;
  const all = data.students.length > 0 && picked.size === data.students.length;
  const pickAll = (on: boolean) => setPicked(new Set(on ? data.students.map((s) => s.id) : []));
  const flip = (id: string, on: boolean) => {
    const next = new Set(picked);
    if (on) next.add(id);
    else next.delete(id);
    setPicked(next);
  };
  const record = async () => {
    const ev = cleanEvidence(evidence);
    if (!ev.ok) return toast(ev.message, 'error');
    if (!picked.size) return toast('Chưa chọn học sinh nào.', 'error');
    setBusy(true);
    const r = await api<{ count: number }>('POST', `/schools/${sid}/consents`, {
      classId: cid,
      studentIds: [...picked],
      kind,
      granted,
      evidence: ev.text,
    });
    setBusy(false);
    if (!r.ok) return toast(r.message, 'error');
    toast(`Đã ghi nhận "${CONSENT_LABEL[kind]}" cho ${r.data.count} học sinh.`);
    setPicked(new Set());
    setEvidence('');
    load();
  };
  const anon = data.students.filter((s) => s.anon).length;
  const mark = (s: Row, k: ConsentKind) => {
    const l = s.last?.[k];
    const title = l
      ? `${l.granted ? 'Đồng ý' : 'Không đồng ý'} · ${new Date(l.at).toLocaleDateString('vi-VN')} · ${l.byName} · ${l.evidence}`
      : 'Chưa ghi nhận';
    return (
      <td key={k} title={manage ? title : undefined} data-consent={k}>
        {s[k] ? 'Có' : l ? 'Không' : 'Chưa có'}
      </td>
    );
  };

  return (
    <div data-testid="consent-panel">
      <p className="acc-muted">
        {anon
          ? `${anon} học sinh chưa có đồng ý "${CONSENT_LABEL.interaction}": máy em vẫn chạy bài, kết quả ghi ẩn danh.`
          : 'Mọi học sinh đã có đồng ý ghi nhận tương tác.'}{' '}
        Ghi âm lớp: {data.recording.audio ? 'bật được' : 'không bật được'}. Chụp ảnh lớp:{' '}
        {data.recording.photo ? 'bật được' : 'không bật được'}.
      </p>
      {manage && (
        <div className="acc-inline" data-testid="consent-form">
          <select
            className="ui-input"
            aria-label="Loại đồng ý"
            value={kind}
            onChange={(e) => setKind(e.target.value as ConsentKind)}
          >
            {CONSENT_KINDS.map((k) => (
              <option key={k} value={k}>
                {CONSENT_LABEL[k]}
              </option>
            ))}
          </select>
          <select
            className="ui-input"
            aria-label="Đồng ý hay không"
            value={granted ? 'yes' : 'no'}
            onChange={(e) => setGranted(e.target.value === 'yes')}
          >
            <option value="yes">Đồng ý</option>
            <option value="no">Không đồng ý / rút lại</option>
          </select>
          <input
            className="ui-input"
            aria-label="Bằng chứng"
            placeholder="Bằng chứng (ví dụ: phiếu số 12, lưu ở văn phòng)"
            value={evidence}
            onChange={(e) => setEvidence(e.target.value)}
          />
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={busy || !picked.size}
            onClick={() => void record()}
          >
            Ghi nhận cho {picked.size} học sinh
          </button>
        </div>
      )}
      <table className="acc-table" data-testid="consent-table">
        <thead>
          <tr>
            {manage && (
              <th>
                <input
                  type="checkbox"
                  aria-label="Chọn cả lớp"
                  checked={all}
                  onChange={(e) => pickAll(e.target.checked)}
                />
              </th>
            )}
            <th>Học sinh</th>
            {CONSENT_KINDS.map((k) => (
              <th key={k}>{CONSENT_LABEL[k]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.students.map((s) => (
            <tr key={s.id} data-testid="consent-row">
              {manage && (
                <td>
                  <input
                    type="checkbox"
                    aria-label={`Chọn ${s.name}`}
                    checked={picked.has(s.id)}
                    onChange={(e) => flip(s.id, e.target.checked)}
                  />
                </td>
              )}
              <td>{s.name}</td>
              {CONSENT_KINDS.map((k) => mark(s, k))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
