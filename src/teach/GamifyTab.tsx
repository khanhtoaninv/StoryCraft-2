// Tab Gamify của ngăn Quản lớp (mốc 13a; bản phác): ba chế độ: Hai đội (cộng / trừ điểm, hiệu ứng), Gọi ngẫu nhiên
// (một em có mặt chưa được gọi), Vòng quay may mắn (học sinh có mặt hoặc dãy số, phóng to lên màn chiếu).
// Điểm theo buổi, lưu cùng ghi chú của buổi, không cộng dồn sang buổi sau.
import { TIcon } from './TIcon';
import { TAv } from './teachParts';
import { isIn, type Stu } from './teachLogic';
import { useTeach, type GameMode, type TeachModel } from './teachModel';
import { Wheel } from './Wheel';

const TEAMS: [string, string] = ['Đội Sư tử', 'Đội Gấu'];

export function GamifyTab({ m, stu }: { m: TeachModel; stu: Stu[] }) {
  useTeach(m);
  const here = stu.map((s, i) => ({ s, i })).filter((x) => isIn(x.s.att));
  const w = m.wh;
  const setMode = (k: GameMode) => {
    m.mode = k;
    m.emit();
  };
  const lock = () => w.spin;
  return (
    <>
      <div className="tw-seg" role="group" aria-label="Chế độ">
        {(
          [
            ['duo', 'Hai đội'],
            ['call', 'Gọi ngẫu nhiên'],
            ['wheel', 'Vòng quay'],
          ] as [GameMode, string][]
        ).map(([k, t]) => (
          <button
            key={k}
            type="button"
            aria-pressed={m.mode === k}
            data-testid={`gam-${k}`}
            onClick={() => setMode(k)}
          >
            {t}
          </button>
        ))}
      </div>
      {m.mode === 'duo' && (
        <>
          {TEAMS.map((t, i) => (
            <div key={t} className="tw-team" data-testid={`team-${i}`}>
              <div className="tw-team__nm">
                <span>{t}</span>
                <span className="tw-big" data-testid={`team-score-${i}`}>
                  {m.score[i]}
                </span>
              </div>
              <div className="tw-tb">
                {[-1, 1, 2, 5].map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={`tw-btn${v > 0 ? ' tw-btn--p' : ''}`}
                    data-testid={`team-${i}-${v}`}
                    onClick={() => m.addScore(i as 0 | 1, v, TEAMS)}
                  >
                    {v > 0 ? `+${v}` : `−${-v}`}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="tw-log">
            {m.log.length ? (
              [...m.log.slice(-4)].reverse().map((l, i) => <span key={i}>{l}</span>)
            ) : (
              <span>Chưa có điểm nào.</span>
            )}
          </div>
        </>
      )}
      {m.mode === 'call' && <CallMode m={m} here={here} />}
      {m.mode === 'wheel' && (
        <>
          <div className="tw-seg" role="group" aria-label="Kiểu vòng quay">
            {(
              [
                ['stu', 'Học sinh'],
                ['num', 'Dãy số'],
              ] as const
            ).map(([k, t]) => (
              <button
                key={k}
                type="button"
                aria-pressed={w.kind === k}
                data-testid={`wheel-${k}`}
                onClick={() => {
                  if (lock()) return;
                  w.kind = k;
                  m.resetWheel();
                }}
              >
                {t}
              </button>
            ))}
          </div>
          {w.kind === 'stu' ? (
            <div className="tw-mu">Gồm {here.length} em đang có mặt (theo Điểm danh).</div>
          ) : (
            <div className="tw-row">
              <span className="tw-mu">Từ 1 đến</span>
              <input
                className="tw-wnum"
                type="number"
                min={2}
                max={60}
                defaultValue={w.n}
                aria-label="Số lớn nhất"
                data-testid="wheel-n"
                onChange={() => undefined}
                onBlur={(e) => {
                  if (lock()) return;
                  w.n = Math.max(2, Math.min(60, Math.round(Number(e.target.value)) || 20));
                  e.target.value = String(w.n);
                  m.resetWheel();
                }}
              />
            </div>
          )}
          <label className="tw-opt">
            <input
              type="checkbox"
              checked={w.noRep}
              data-testid="wheel-norep"
              onChange={(e) => {
                if (lock()) return;
                w.noRep = e.target.checked;
                if (!w.noRep) w.won = [];
                m.emit();
              }}
            />
            Không quay trùng
          </label>
          <Wheel m={m} stu={stu} />
          <div className="tw-mu">{w.hist.length ? `Đã quay: ${w.hist.join(', ')}` : ''}</div>
          <div className="tw-row tw-wrap">
            <button
              type="button"
              className="tw-btn tw-btn--sm"
              data-testid="wheel-big"
              onClick={() => {
                w.big = true;
                m.emit();
              }}
            >
              <TIcon name="expand" />
              Phóng to
            </button>
            <button
              type="button"
              className="tw-btn tw-btn--sm tw-btn--s"
              title="Làm lại vòng quay"
              data-testid="wheel-reset"
              onClick={() => !lock() && m.resetWheel()}
            >
              Làm lại
            </button>
          </div>
        </>
      )}
      {m.mode !== 'wheel' && (
        <div className="tw-box tw-acc">
          <b>Khi dùng nhiều chế độ</b>
          {(
            [
              ['all', 'Cộng dồn cả buổi'],
              ['sep', 'Tính riêng từng chế độ'],
            ] as const
          ).map(([k, t]) => (
            <label key={k} className="tw-opt">
              <input
                type="radio"
                name="acc"
                checked={m.acc === k}
                onChange={() => {
                  m.acc = k;
                  m.emit();
                }}
              />
              {t}
            </label>
          ))}
        </div>
      )}
      {m.mode !== 'wheel' && (
        <>
          <div className="tw-row">
            <span className="tw-grow">Hiệu ứng âm thanh và hình</span>
            <button
              type="button"
              className="tw-sw2"
              aria-pressed={m.fxOn}
              aria-label="Hiệu ứng"
              data-testid="fx-on"
              onClick={() => {
                m.fxOn = !m.fxOn;
                m.emit();
              }}
            />
          </div>
          <div className="tw-row">
            <span className="tw-grow">Hiệu ứng khi trừ điểm</span>
            <button
              type="button"
              className="tw-sw2"
              aria-pressed={m.negFx}
              aria-label="Hiệu ứng khi trừ điểm"
              data-testid="fx-neg"
              onClick={() => {
                m.negFx = !m.negFx;
                m.emit();
              }}
            />
          </div>
        </>
      )}
      {w.big && (
        <div className="tw-wbig" data-testid="wheel-overlay">
          <button
            type="button"
            className="tw-wbig__x"
            title="Đóng (Esc)"
            aria-label="Đóng"
            onClick={() => {
              if (w.spin) return;
              w.big = false;
              m.emit();
            }}
          >
            <TIcon name="x" />
          </button>
          <Wheel m={m} stu={stu} big />
        </div>
      )}
    </>
  );
}

function CallMode({ m, here }: { m: TeachModel; here: { s: Stu; i: number }[] }) {
  const pool = here.filter((x) => !m.called.includes(x.s.id));
  const last = here.find((x) => x.s.id === m.lastCalled);
  const call = () => {
    let p = pool;
    if (!p.length) {
      m.called = [];
      p = here;
    }
    if (!p.length) return m.flash('Chưa có em nào có mặt. Điểm danh trước.');
    const x = p[Math.floor(Math.random() * p.length)]!;
    m.lastCalled = x.s.id;
    m.called.push(x.s.id);
    m.scheduleSave();
    m.emit();
  };
  return (
    <>
      <button
        type="button"
        className="tw-btn tw-btn--p tw-call"
        data-testid="call-one"
        onClick={call}
      >
        Gọi một em
      </button>
      <div className="tw-box tw-callres" data-testid="call-result">
        {last ? (
          <div className="tw-row">
            <TAv i={last.i} name={last.s.name} />
            <b className="tw-wres__nm">{last.s.name}</b>
          </div>
        ) : (
          <span className="tw-mu">Chưa gọi ai · còn {pool.length} em có mặt chưa được gọi</span>
        )}
      </div>
      <div className="tw-mu">
        Đã gọi:{' '}
        {m.called
          .map((id) => here.find((x) => x.s.id === id)?.s.name ?? '')
          .filter(Boolean)
          .join(', ') || 'chưa ai'}
      </div>
      {m.called.length > 0 && (
        <button
          type="button"
          className="tw-btn tw-btn--sm tw-btn--s tw-self"
          onClick={() => {
            m.called = [];
            m.lastCalled = null;
            m.scheduleSave();
            m.emit();
          }}
        >
          Làm lại vòng
        </button>
      )}
    </>
  );
}
