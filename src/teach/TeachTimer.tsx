// Hẹn giờ của màn dạy (mốc 13a; bản phác): đồng hồ nhỏ ở góc phải màn chiếu (tạm dừng, tiếng tíc tắc, chọn lại
// thời gian, phóng to, tắt) và đồng hồ lớn phủ lớp đen. Hết giờ chữ đỏ. Không lưu.
import { useEffect, useRef, useState } from 'react';
import { TIcon } from './TIcon';
import { fmtTime } from './inkKit';
import { tickSnd } from './teachAudio';
import type { TeachModel } from './teachModel';

const MINUTES = [1, 3, 5, 10];

export function TeachTimer({ m }: { m: TeachModel }) {
  const [, setN] = useState(0);
  const lastSec = useRef(-1);
  const T = m.timer;
  useEffect(() => {
    if (!T) return;
    const id = setInterval(() => {
      const r = m.timerLeft();
      const sec = Math.ceil(r / 1000);
      if (m.tick && r > 0 && m.timer?.paused == null && sec !== lastSec.current) tickSnd();
      lastSec.current = sec;
      setN((n) => n + 1);
    }, 250);
    return () => clearInterval(id);
  }, [T, m]);
  if (!T) return null;
  const r = m.timerLeft();
  const bad = r === 0;
  const paused = T.paused != null;
  const txt = bad ? 'Hết giờ' : fmtTime(r);
  const pick = (min: number) => {
    lastSec.current = -1;
    m.setTimer(min);
  };
  if (m.tbig)
    return (
      <div className={`tw-tbig${bad ? ' tw-tbig--bad' : ''}`} data-testid="teach-tbig">
        <button
          type="button"
          className="tw-tbig__x"
          title="Thu nhỏ đồng hồ (Esc)"
          aria-label="Thu nhỏ đồng hồ"
          onClick={() => {
            m.tbig = false;
            m.emit();
          }}
        >
          <TIcon name="x" />
        </button>
        <div className="tw-tbig__t">{txt}</div>
        <div className="tw-tbig__row">
          {MINUTES.map((x) => (
            <button key={x} type="button" onClick={() => pick(x)}>
              {x} phút
            </button>
          ))}
        </div>
        <div className="tw-tbig__row tw-tbig__row--ctl">
          <button
            type="button"
            className="tw-tbig__sp"
            title={paused ? 'Tiếp tục' : 'Tạm dừng'}
            aria-label={paused ? 'Tiếp tục' : 'Tạm dừng'}
            onClick={() => m.pauseTimer()}
          >
            <TIcon name={paused ? 'play' : 'pause'} />
          </button>
          <button
            type="button"
            className="tw-tbig__sp"
            title={m.tick ? 'Tắt tiếng tíc tắc' : 'Bật tiếng tíc tắc'}
            aria-label="Tiếng tíc tắc"
            onClick={() => {
              m.tick = !m.tick;
              if (m.tick) tickSnd();
              m.emit();
            }}
          >
            <TIcon name={m.tick ? 'vol' : 'mute'} />
          </button>
        </div>
      </div>
    );
  return (
    <div className={`tw-chip tw-chip--r${bad ? ' tw-chip--bad' : ''}`} data-testid="teach-timer">
      <TIcon name="timer" />
      <span className="tw-chip__t" data-testid="teach-timer-text">
        {txt}
      </span>
      <button
        type="button"
        className="tw-chip__x"
        title={paused ? 'Tiếp tục' : 'Tạm dừng'}
        aria-label={paused ? 'Tiếp tục' : 'Tạm dừng'}
        onClick={() => m.pauseTimer()}
      >
        <TIcon name={paused ? 'play' : 'pause'} />
      </button>
      <button
        type="button"
        className="tw-chip__x"
        title={m.tick ? 'Tắt tiếng tíc tắc' : 'Bật tiếng tíc tắc'}
        aria-label="Tiếng tíc tắc"
        onClick={() => {
          m.tick = !m.tick;
          if (m.tick) tickSnd();
          m.emit();
        }}
      >
        <TIcon name={m.tick ? 'vol' : 'mute'} />
      </button>
      <button
        type="button"
        className="tw-chip__x"
        title="Chọn lại thời gian"
        aria-label="Chọn lại thời gian"
        aria-expanded={m.tpop}
        onClick={() => {
          m.tpop = !m.tpop;
          m.emit();
        }}
      >
        <TIcon name="down" />
      </button>
      <button
        type="button"
        className="tw-chip__x"
        title="Phóng to đồng hồ"
        aria-label="Phóng to đồng hồ"
        onClick={() => {
          m.tbig = true;
          m.tpop = false;
          m.emit();
        }}
      >
        <TIcon name="expand" />
      </button>
      <button
        type="button"
        className="tw-chip__x"
        aria-label="Tắt hẹn giờ"
        title="Tắt hẹn giờ"
        onClick={() => m.stopTimer()}
      >
        <TIcon name="x" />
      </button>
      {m.tpop && (
        <div className="tw-tpop">
          {MINUTES.map((x) => (
            <button key={x} type="button" className="tw-btn tw-btn--sm" onClick={() => pick(x)}>
              {x} phút
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
