// Đồng hồ của Task ở menu Task khi dạy (bản 10, mốc 10 đợt 5): bấm để chạy / dừng; hết giờ thì báo, sang
// Task kế hoặc im lặng theo `onEnd`. Hết giờ bấm lại thì đặt lại từ đầu. Đổi Task thì đồng hồ mới (key).
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { TaskData } from '../core/types';
import { LectureIcon } from './icons';
import { clockText, timeLeft, toggleTimer, type TimerRun } from './timerLogic';

export function TaskTimer({
  timer,
  onNext,
  style,
}: {
  timer: NonNullable<TaskData['timer']>;
  onNext?: () => void;
  style: CSSProperties;
}) {
  const [run, setRun] = useState<TimerRun>(() => ({
    spent: 0,
    since: timer.auto ? Date.now() : null,
  }));
  const [now, setNow] = useState(() => Date.now());
  const left = timeLeft(timer.sec, run, now);
  const ended = left <= 0;
  const fired = useRef(false);
  const next = useRef(onNext);
  useEffect(() => {
    next.current = onNext;
  });
  useEffect(() => {
    if (run.since === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [run.since]);
  useEffect(() => {
    if (!ended || fired.current) return;
    fired.current = true;
    if (timer.onEnd === 'next') next.current?.();
  }, [ended, timer.onEnd]);
  const end = ended && (timer.onEnd ?? 'stop') === 'stop';
  return (
    <button
      type="button"
      className="lt-lesson__cmd lt-btn lt-timer"
      data-testid="task-timer"
      data-state={ended ? 'end' : run.since !== null ? 'run' : 'stop'}
      aria-label={
        ended
          ? 'Hết giờ. Bấm để đặt lại'
          : `Đồng hồ ${clockText(left)}. Bấm để ${run.since !== null ? 'dừng' : 'chạy'}`
      }
      title={ended ? 'Hết giờ' : run.since !== null ? 'Dừng' : 'Chạy'}
      onClick={() => {
        const t = Date.now();
        setNow(t);
        if (ended) {
          fired.current = false;
          setRun({ spent: 0, since: null });
        } else setRun((r) => toggleTimer(timer.sec, r, t));
      }}
      style={{ ...style, width: 'auto', borderRadius: Number(style.height) / 2 }}
    >
      <LectureIcon name={ended ? 'replay' : run.since !== null ? 'pause' : 'play'} />
      <span className="lt-timer__text" aria-live={end ? 'assertive' : 'off'}>
        {end ? 'Hết giờ' : clockText(left)}
      </span>
    </button>
  );
}
