// "Dùng cho buổi" (Thư viện, màn xem; SPEC §11.8): lịch tuần các lớp của người dạy. Hàng là lớp (xếp theo giờ
// dạy sớm nhất trong tuần), cột là Thứ 2 … Chủ nhật; lớp hai buổi cùng ngày tách hai dòng con. Bấm ô có buổi thì
// gắn mục vào buổi rồi mở thẳng Buổi học, tab Bài giảng. Bảng không tạo buổi (do Vận hành lập); ngày đã qua khóa.
import { useEffect, useMemo, useState } from 'react';
import { api, type Me } from '../core/apiClient';
import { localTime, mondayOf, WEEKDAY_NAME } from '../core/schedule';
import { toast } from '../ui/overlay';
import { go } from './accountRoutes';
import type { Journey } from './journeyTypes';
import { Drawer, Empty } from './OpsKit';
import type { Picked } from './ResourcePicker';
import { sessionHash } from './sessionLinks';
import {
  buildWeek,
  shiftWeek,
  todayOf,
  weekDates,
  type GridClass,
  type GridSession,
} from './weekGrid';

const dm = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;

export function UseForSession({
  me,
  item,
  onClose,
}: {
  me: Me;
  item: Picked;
  onClose: () => void;
}) {
  const [classes, setClasses] = useState<GridClass[] | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [monday, setMonday] = useState(() => mondayOf(todayOf(Date.now())));
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void (async () => {
      const out: GridClass[] = [];
      for (const s of me.schools.filter((x) => x.roles.includes('teacher'))) {
        const r = await api<{ id: string; name: string }[]>('GET', `/schools/${s.id}/my-classes`);
        if (!r.ok) continue;
        const got = await Promise.all(
          r.data.map(async (k) => {
            const j = await api<Journey>('GET', `/schools/${s.id}/classes/${k.id}/journey`);
            if (j.ok) setNow(j.data.now);
            const sessions: GridSession[] = j.ok
              ? j.data.sessions
                  .filter((x) => x.scheduledAt !== null)
                  .map((x) => ({
                    id: x.id,
                    at: x.scheduledAt!,
                    status: x.status,
                    titles: x.items.map((i) => i.title),
                    had: x.items.some((i) => i.ref === item.ref),
                    // Còn dùng được: sắp dạy (trễ tối đa một giờ) hoặc đang dạy.
                    locked: !(
                      (x.status === 'planned' && x.scheduledAt! >= j.data.now - 3_600_000) ||
                      x.status === 'live'
                    ),
                  }))
              : [];
            return { sid: s.id, cid: k.id, name: k.name, school: s.name, sessions };
          }),
        );
        out.push(...got);
      }
      setClasses(out);
    })();
  }, [me, item.ref]);
  const rows = useMemo(() => buildWeek(classes ?? [], monday), [classes, monday]);
  const dates = weekDates(monday);
  const today = todayOf(now);
  const thisWeek = mondayOf(today);

  const use = async (c: GridClass, s: GridSession) => {
    if (busy || s.locked || s.had) return;
    setBusy(true);
    const r = await api<{ added?: number }>(
      'POST',
      `/schools/${c.sid}/classes/${c.cid}/sessions/${s.id}/items`,
      { kind: item.kind, ref: item.ref, title: item.title },
    );
    setBusy(false);
    // Lỗi (cả mất mạng): giữ bảng để thử lại.
    if (!r.ok) return toast(r.message, 'error');
    const more = r.data.added ? ` cùng ${r.data.added} mục con của set` : '';
    toast(`Đã gắn "${item.title}"${more} vào buổi của lớp ${c.name}.`);
    onClose();
    go(sessionHash(c.sid, c.cid, s.id, 'bai-giang'));
  };

  return (
    <Drawer
      title={`Dùng "${item.title}" cho buổi`}
      onClose={onClose}
      testId="use-for-session"
      wide
      footer={
        <span className="acc-row use-foot">
          <button type="button" className="ui-btn ui-btn--line" onClick={onClose}>
            Thôi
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
        <>
          <div className="wk-nav" data-testid="wk-nav">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="wk-prev"
              onClick={() => setMonday(shiftWeek(monday, -1))}
            >
              ‹ Trước
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="wk-now"
              disabled={monday === thisWeek}
              onClick={() => setMonday(thisWeek)}
            >
              Tuần này
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="wk-next"
              onClick={() => setMonday(shiftWeek(monday, 1))}
            >
              Sau ›
            </button>
            <span className="acc-muted" data-testid="wk-range">
              {dm(dates[0])} – {dm(dates[6])}/{dates[6].slice(0, 4)}
            </span>
          </div>
          <div className="wk-card">
            <div className="wk-scroll">
              <table className="wk" data-testid="wk-grid">
                <thead>
                  <tr>
                    <th className="wk__cls">Lớp</th>
                    {dates.map((d, i) => (
                      <th key={d} className={d === today ? 'wk__today' : undefined}>
                        {WEEKDAY_NAME[i + 1]}
                        <small>
                          {dm(d)}
                          {d === today ? ' · nay' : ''}
                        </small>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={row.key}
                      className={row.line === 0 ? 'wk__first' : 'wk__sub'}
                      data-testid="wk-row"
                    >
                      <th scope="row" className="wk__cls">
                        {row.line === 0 ? (
                          <>
                            Lớp {row.cls.name}
                            <small>
                              {row.cls.school}
                              {row.empty ? ' · không có buổi tuần này' : ''}
                            </small>
                          </>
                        ) : (
                          <small>Buổi {row.line + 1}</small>
                        )}
                      </th>
                      {row.cells.map((s, i) =>
                        s ? (
                          <td
                            key={dates[i]}
                            className={dates[i] === today ? 'wk__today' : undefined}
                          >
                            <button
                              type="button"
                              className={`wk__cell${s.titles.length ? ' wk__cell--has' : ' wk__cell--todo'}`}
                              data-testid="wk-session"
                              disabled={s.locked || s.had || busy}
                              title={
                                s.had ? 'Đã có mục này' : s.locked ? 'Buổi đã qua' : 'Thêm vào buổi'
                              }
                              onClick={() => void use(row.cls, s)}
                            >
                              <b>{localTime(s.at)}</b>
                              <span>
                                {s.had
                                  ? 'Đã có'
                                  : s.titles.length
                                    ? s.titles.join(' · ')
                                    : 'Chưa có bài'}
                              </span>
                            </button>
                          </td>
                        ) : (
                          <td
                            key={dates[i]}
                            className={dates[i] === today ? 'wk__today' : undefined}
                          >
                            <span className="wk__none" />
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="wk-legend">
              <span>Ô đen: buổi chưa có bài, bấm để thêm</span>
              <span>Ô trắng: buổi đã có bài, bấm để thêm nối tiếp</span>
              <span>Ô mờ nét đứt: ngày đã qua, khóa</span>
            </div>
          </div>
        </>
      )}
    </Drawer>
  );
}
