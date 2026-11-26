// "Dùng cho buổi…" từ Thư viện (S1b phiên 47): chọn lớp (chủ nhiệm hoặc đang dạy thay) → buổi sắp tới → mục
// được gắn vào thẻ buổi.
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
  const use = async (seid: string) => {
    const r = await api<{ added?: number }>(
      'POST',
      `/schools/${cls!.sid}/classes/${cls!.id}/sessions/${seid}/items`,
      { kind: item.kind, ref: item.ref, title: item.title },
    );
    if (!r.ok) return toast(r.message, 'error');
    const more = r.data.added ? ` cùng ${r.data.added} mục con của set` : '';
    toast(`Đã gắn "${item.title}"${more} vào buổi của lớp ${cls!.name}.`);
    onClose();
  };
  return (
    <Drawer title={`Dùng "${item.title}" cho buổi…`} onClose={onClose} testId="use-for-session">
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
          {upcoming.slice(0, 12).map((s) => (
            <li key={s.id} data-testid="use-session">
              <span>
                <b>{whenText(s.scheduledAt)}</b> <span className="acc-muted">{lessonText(s)}</span>
              </span>
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                onClick={() => void use(s.id)}
              >
                Gắn vào buổi này
              </button>
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}
