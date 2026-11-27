// Đối tượng `audioBar` (thanh phát kèm tốc độ) và `script` (khối script cố định) của một tệp âm (SPEC §11.7,
// §12.4). Cả hai dùng chung bộ phát của trình dạy (một âm một lúc) qua `ctx.track`; khi soạn chỉ vẽ tĩnh.
import { useEffect, useState } from 'react';
import type { Obj } from '../core/types';
import { docSizes } from './FloatView';
import { CONTROL_PX, ControlButton } from './LayerMedia';
import type { ViewCtx } from './ObjectView';
import { assetIdOf } from './script';
import { ScriptLines } from './ScriptLines';
import type { TrackAudio, TrackState } from './track';
import { SPEEDS } from './track';
import { colorOf, fontFamily, unit } from './theme';

const clock = (t: number) => {
  const s = Number.isFinite(t) ? Math.max(0, Math.floor(t)) : 0;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Trạng thái phát, đọc theo đồng hồ của tệp âm (đọc lại nhiều lần mỗi giây). */
function useTrack(track: TrackAudio | null) {
  const [st, setSt] = useState<TrackState | null>(null);
  const [rate, setRate] = useState(1);
  const [dur, setDur] = useState(0);
  useEffect(() => {
    if (!track) return;
    const read = () => {
      const s = track.state();
      setSt(s);
      setRate(track.rate());
      if (s && s.d > 0) setDur(s.d);
    };
    read();
    const timer = setInterval(read, 80);
    return () => clearInterval(timer);
  }, [track]);
  return { st, rate, dur, setRate };
}

const refOf = (obj: Obj) => (typeof obj.config?.src === 'string' ? obj.config.src : null);

function useObjTrack(obj: Obj, ctx: ViewCtx) {
  const ref = refOf(obj);
  const make = ctx.play ? ctx.track : undefined;
  const [track, setTrack] = useState<TrackAudio | null>(null);
  useEffect(() => {
    // Bộ điều khiển phụ thuộc bộ phát của trình dạy, chỉ có sau khi gắn vào trang.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTrack(make && ref ? make(ref, obj.id) : null);
  }, [make, ref, obj.id]);
  return track;
}

export function AudioBarView({ obj, ctx }: { obj: Obj; ctx: ViewCtx }) {
  const theme = ctx.course.theme;
  const u = unit(ctx.course.frame);
  const sp = theme.tokens.space;
  const track = useObjTrack(obj, ctx);
  const { st, rate, dur, setRate } = useTrack(track);
  const frac = st && st.d > 0 ? Math.min(1, st.t / st.d) : 0;
  const playing = !!st && !st.paused;
  const size = CONTROL_PX * u;
  const fs = docSizes(ctx.course).p * 0.75;
  return (
    <div
      className="lt-track"
      role="toolbar"
      aria-label="Thanh phát audio"
      data-testid="track-bar"
      style={{
        background: colorOf(theme, 'card'),
        color: colorOf(theme, 'ink'),
        fontFamily: fontFamily(theme.tokens.font.body),
        borderRadius: (theme.tokens.radius.card ?? 0) * u,
        boxShadow: `0 0 0 ${2 * u}px ${colorOf(theme, 'line')}`,
        gap: sp.md * u,
        padding: `0 ${sp.lg * u}px`,
      }}
    >
      <ControlButton
        theme={theme}
        u={u}
        icon={playing ? 'pause' : 'play'}
        label={playing ? 'Tạm dừng' : st ? 'Phát tiếp' : 'Phát'}
        onClick={() => (playing ? track?.pause() : track?.play())}
        testId="track-play"
      />
      <ControlButton
        theme={theme}
        u={u}
        icon="replay"
        label="Nghe lại từ đầu"
        plain
        onClick={() => track?.reset()}
        testId="track-reset"
      />
      <input
        type="range"
        className="lt-track__time"
        aria-label="Thời gian"
        data-testid="track-seek"
        min={0}
        max={1000}
        value={Math.round(frac * 1000)}
        disabled={!st || !(st.d > 0)}
        style={{ accentColor: colorOf(theme, 'primary') }}
        onChange={(e) => track?.seek(Number(e.target.value) / 1000)}
      />
      <span className="lt-track__clock" style={{ fontSize: fs }} data-testid="track-clock">
        {clock(st?.t ?? 0)} / {clock(st?.d || dur)}
      </span>
      <div
        className="lt-track__speeds"
        role="group"
        aria-label="Tốc độ phát"
        style={{ gap: 6 * u }}
      >
        {SPEEDS.map((s) => (
          <button
            key={s.rate}
            type="button"
            className="lt-btn lt-track__speed"
            aria-pressed={rate === s.rate}
            title={`${s.name} (${s.label})`}
            data-testid={`track-speed-${s.rate}`}
            onClick={() => {
              track?.setRate(s.rate);
              setRate(s.rate);
            }}
            style={{
              height: size,
              padding: `0 ${sp.sm * u}px`,
              borderRadius: size / 2,
              background: colorOf(theme, rate === s.rate ? 'primary' : 'card'),
              color: colorOf(theme, rate === s.rate ? 'onPrimary' : 'ink'),
              boxShadow: `0 0 0 ${2 * u}px ${colorOf(theme, rate === s.rate ? 'primary' : 'line')}`,
              fontSize: fs,
              fontWeight: 700,
            }}
          >
            {s.name} {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ScriptObjView({ obj, ctx }: { obj: Obj; ctx: ViewCtx }) {
  const theme = ctx.course.theme;
  const u = unit(ctx.course.frame);
  const track = useObjTrack(obj, ctx);
  const { st } = useTrack(track);
  const asset = ctx.course.library[assetIdOf(refOf(obj)) ?? ''];
  const script = asset?.script;
  const fontSize = docSizes(ctx.course).p * (ctx.textZoom ?? 1);
  return (
    <div
      className="lt-scriptbox"
      data-testid="script-box"
      style={{
        background: colorOf(theme, 'card'),
        color: colorOf(theme, 'ink'),
        fontFamily: fontFamily(theme.tokens.font.body),
        borderRadius: (theme.tokens.radius.card ?? 0) * u,
        boxShadow: `0 0 0 ${2 * u}px ${colorOf(theme, 'line')}`,
      }}
    >
      {script?.lines.length ? (
        <ScriptLines
          theme={theme}
          u={u}
          script={script}
          t={st ? st.t : null}
          fontSize={fontSize}
          padding={`${theme.tokens.space.md * u}px`}
          onJump={track ? (t) => track.jump(t) : undefined}
          testId="script-box-body"
        />
      ) : (
        <p className="lt-scriptbox__empty" style={{ fontSize }}>
          Chưa có script
        </p>
      )}
    </div>
  );
}
