// "Dùng cho buổi" (Thư viện, màn xem; SPEC §11.8): chọn lớp (chủ nhiệm hoặc đang dạy thay) rồi một buổi sắp
// tới; buổi đã có mục thì mờ, ghi "Đã có". Thêm xong ở lại màn đang đứng.
import { useEffect, useState } from 'react';
import { api, type Me } from '../core/apiClient';
import { toast } from '../ui/overlay';
import { lessonText, whenText } from './ClassSchedule';
import type { Journey } from './journeyTypes';
import { Drawer, Empty } from './OpsKit';
import type { Picked } from './ResourcePicker';

interface Klass {
  sid: string;
  school: string;
  id: string;
  name: string;
}

export function UseForSession({
  me,
  item,
  onClose,
}: {
  me: Me;
  item: Picked;
  onClose: () => void;
}) {
  const [classes, setClasses] = useState<Klass[] | null>(null);
  const [cls, setCls] = useState<Klass | null>(null);
  const [journey, setJourney] = useState<Journey | null>(null);
  const [chosen, setChosen] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void (async () => {
      const out: Klass[] = [];
      for (const s of me.schools.filter((x) => x.roles.includes('teacher'))) {
        const r = await api<{ id: string; name: string }[]>('GET', `/schools/${s.id}/my-classes`);
        if (r.ok)
          for (const k of r.data) out.push({ sid: s.id, school: s.name, id: k.id, name: k.name });
      }
      setClasses(out);
      if (out.length === 1) setCls(out[0]);
    })();
  }, [me]);
  useEffect(() => {
    if (!cls) return;
    void api<Journey>('GET', `/schools/${cls.sid}/classes/${cls.id}/journey`).then(
      (r) => r.ok && setJourney(r.data),
    );
  }, [cls]);
  const upcoming = (journey?.sessions ?? []).filter(
    (s) =>
      (s.status === 'planned' && (s.scheduledAt ?? 0) >= journey!.now - 3_600_000) ||
      s.status === 'live',
  );
  const use = async () => {
    setBusy(true);
    const r = await api<{ added?: number }>(
      'POST',
      `/schools/${cls!.sid}/classes/${cls!.id}/sessions/${chosen}/items`,
      { kind: item.kind, ref: item.ref, title: item.title },
    );
    setBusy(false);
    // Lỗi (cả mất mạng): giữ hộp và lựa chọn.
    if (!r.ok) return toast(r.message, 'error');
    const more = r.data.added ? ` cùng ${r.data.added} mục con của set` : '';
    toast(`Đã gắn "${item.title}"${more} vào buổi của lớp ${cls!.name}.`);
    onClose();
  };
  return (
    <Drawer
      title={`Dùng "${item.title}" cho buổi`}
      onClose={onClose}
      testId="use-for-session"
      footer={
        <span className="acc-row use-foot">
          <button type="button" className="ui-btn ui-btn--line" onClick={onClose}>
            Thôi
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            data-testid="use-add"
            disabled={!chosen || busy}
            onClick={() => void use()}
          >
            Thêm vào buổi
          </button>
        </span>
      }
    >
      {classes === null && <p className="acc-muted">Đang tải…</p>}
      {classes?.length === 0 && (
        <Empty
          title="Bạn chưa chủ nhiệm lớp nào"
          hint="Buổi dạy thay: gắn ở thẻ buổi trong Trang lớp."
        />
      )}
      {!!classes?.length && (
        <label className="ops-field">
          <span className="ops-field__label">Lớp</span>
          <select
            className="ui-input"
            aria-label="Lớp"
            value={cls ? `${cls.sid}|${cls.id}` : ''}
            onChange={(e) => {
              setJourney(null);
              setChosen('');
              setCls(classes.find((k) => `${k.sid}|${k.id}` === e.target.value) ?? null);
            }}
          >
            <option value="">Chọn lớp…</option>
            {classes.map((k) => (
              <option key={`${k.sid}|${k.id}`} value={`${k.sid}|${k.id}`}>
                Lớp {k.name} · {k.school}
              </option>
            ))}
          </select>
        </label>
      )}
      {cls && journey === null && <p className="acc-muted">Đang tải buổi…</p>}
      {cls && journey && upcoming.length === 0 && <Empty title="Lớp không còn buổi sắp tới" />}
      {cls && journey && (
        <ul className="ops-list">
          {upcoming.slice(0, 12).map((s) => {
            const had = s.items.some((x) => x.ref === item.ref);
            return (
              <li key={s.id} data-testid="use-session">
                <label className="use-row">
                  <input
                    type="radio"
                    name="use-session"
                    disabled={had}
                    checked={chosen === s.id}
                    onChange={() => setChosen(s.id)}
                  />
                  <span>
                    <b>{whenText(s.scheduledAt)}</b>{' '}
                    <span className="acc-muted">{lessonText(s)}</span>
                  </span>
                </label>
                {had && <span className="acc-muted">Đã có</span>}
              </li>
            );
          })}
        </ul>
      )}
    </Drawer>
  );
}
