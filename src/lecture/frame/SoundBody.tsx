// Thân thẻ của icon Audio trên ảnh (SPEC §11.7 "Ảnh tương tác"): thanh phát đứng yên, dưới là các dòng chữ cuộn theo
// âm. Đóng thẻ thì dừng. Ở màn sửa, bấm một dòng là tới ô của dòng đó ở panel.
import { useEffect, useRef, useState } from 'react';
import type { ScriptLine, Theme } from '../../core/types';
import { plainText } from '../../core/rich';
import { LectureIcon } from '../icons';
import { ScriptLines } from '../ScriptLines';
import { colorOf } from '../theme';

const clock = (t: number) => {
  const s = Number.isFinite(t) ? Math.max(0, Math.floor(t)) : 0;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Bộ phát riêng của thẻ: đọc vị trí vài lần mỗi giây. */
function usePlayer(src: string | null) {
  const player = useRef<HTMLAudioElement | null>(null);
  const [now, setNow] = useState({ t: 0, d: 0, playing: false, started: false });
  useEffect(() => {
    if (!src) return;
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.src = src;
    let started = false;
    const read = () => {
      started ||= !audio.paused;
      setNow({
        t: audio.currentTime,
        d: Number.isFinite(audio.duration) ? audio.duration : 0,
        playing: !audio.paused,
        started,
      });
    };
    const timer = setInterval(read, 100);
    player.current = audio;
    return () => {
      clearInterval(timer);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      player.current = null;
    };
  }, [src]);
  const toggle = () => {
    const el = player.current;
    if (!el) return;
    if (el.paused) void el.play().catch(() => undefined);
    else el.pause();
  };
  const seek = (at: number, play?: boolean) => {
    const el = player.current;
    if (!el) return;
    el.currentTime = at;
    if (play) void el.play().catch(() => undefined);
  };
  return { toggle, seek, ...now };
}

export function SoundBody({
  theme,
  u,
  src,
  lines,
  fontSize,
  field,
  onPick,
}: {
  theme: Theme;
  u: number;
  src: string | null;
  lines: ScriptLine[];
  fontSize: number;
  /** Màn sửa: ô đang chọn (`line:<số>`). */
  field?: string | null;
  onPick?: (field: string) => void;
}) {
  const { toggle, seek, t, d, playing, started } = usePlayer(src);
  if (!src)
    return (
      <p className="lt-pinpop__empty" data-testid="pin-empty" style={{ fontSize }}>
        (Chưa có âm)
      </p>
    );
  return (
    <>
      <div className="lt-soundbar" data-testid="pin-sound" style={{ gap: 18 * u }}>
        <button
          type="button"
          className="lt-btn"
          aria-label={playing ? 'Tạm dừng' : 'Phát'}
          data-testid="pin-listen"
          aria-pressed={playing}
          onClick={toggle}
          style={{
            width: 64 * u,
            height: 64 * u,
            padding: 16 * u,
            borderRadius: 999,
            background: colorOf(theme, 'primary'),
            color: colorOf(theme, 'onPrimary'),
          }}
        >
          <LectureIcon name={playing ? 'pause' : 'play'} />
        </button>
        <input
          type="range"
          aria-label="Thời gian"
          data-testid="pin-seek"
          min={0}
          max={1000}
          value={d > 0 ? Math.round((t / d) * 1000) : 0}
          disabled={!d}
          style={{ accentColor: colorOf(theme, 'primary') }}
          onChange={(e) => seek((Number(e.target.value) / 1000) * d)}
        />
        <span style={{ fontSize: fontSize * 0.8, fontVariantNumeric: 'tabular-nums' }}>
          {clock(t)} / {clock(d)}
        </span>
      </div>
      {onPick ? (
        <ol className="lt-soundlines" data-testid="pin-lines" style={{ fontSize }}>
          {lines.map((l, i) => (
            <li key={i}>
              <button
                type="button"
                data-on={field === `line:${i}` ? '1' : undefined}
                onClick={() => onPick(`line:${i}`)}
              >
                {plainText(l.html) || '(dòng trống)'}
              </button>
            </li>
          ))}
        </ol>
      ) : (
        !!lines.length && (
          <div className="lt-soundscript">
            <ScriptLines
              theme={theme}
              u={u}
              script={{ lines }}
              t={started ? t : null}
              fontSize={fontSize}
              padding="0"
              testId="pin-lines"
              onJump={(at) => seek(at, true)}
            />
          </div>
        )
      )}
    </>
  );
}
