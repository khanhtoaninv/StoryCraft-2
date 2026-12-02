// Đối tượng `audioBar` (thanh phát kèm tốc độ) và `script` (khối script cố định) của một tệp âm (SPEC §11.7,
// §12.4). Cả hai dùng chung bộ phát của trình dạy (một âm một lúc) qua `ctx.track`; khi soạn chỉ vẽ tĩnh.
import { useEffect, useState, type CSSProperties } from 'react';
import { DEFAULT_TYPE, roleSize, typeOf } from '../core/typeScale';
import type { Obj } from '../core/types';
import { AUDIO_DENSITY, BAR_H, CTRL, FRAME_PAD, HALF_W } from './frame/audioFrame';
import { longPress } from './frame/holdTip';
import { Tip } from './frame/tip';
import { ControlButton } from './LayerMedia';
import { assetSrc, type ViewCtx } from './ObjectView';
import { assetIdOf } from './script';
import { ScriptLines } from './ScriptLines';
import type { TrackAudio, TrackState } from './track';
import { SPEEDS } from './track';
import { colorOf, fontFamily, unit } from './theme';

const clock = (t: number) => {
  const s = Number.isFinite(t) ? Math.max(0, Math.floor(t)) : 0;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Mốc dừng hiện trên thanh thời gian (Video, Quiz trên video). */
export interface BarCue {
  id: string;
  no: number;
  t: number;
  on?: boolean;
}

/** Trạng thái phát, đọc theo đồng hồ của tệp âm (đọc lại nhiều lần mỗi giây). */
export function useTrack(track: TrackAudio | null) {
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

export function useObjTrack(obj: Obj, ctx: ViewCtx) {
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

/** Tổng thời lượng đọc từ phần đầu của tệp, để hiện ngay khi mở (chưa cần bấm phát). */
function useLength(obj: Obj, ctx: ViewCtx) {
  const src = ctx.play ? assetSrc(ctx.course, refOf(obj)) : null;
  const [len, setLen] = useState(0);
  useEffect(() => {
    if (!src) return;
    const el = new Audio();
    el.preload = 'metadata';
    el.onloadedmetadata = () => {
      if (Number.isFinite(el.duration)) setLen(el.duration);
    };
    el.src = src;
    return () => {
      el.onloadedmetadata = null;
      el.removeAttribute('src');
      el.load();
    };
  }, [src]);
  return len;
}

export function AudioBarView({ obj, ctx }: { obj: Obj; ctx: ViewCtx }) {
  const theme = ctx.course.theme;
  const u = unit(ctx.course.frame);
  const sp = theme.tokens.space;
  const track = useObjTrack(obj, ctx);
  const { st, rate, dur, setRate } = useTrack(track);
  const length = useLength(obj, ctx);
  const frac = st && st.d > 0 ? Math.min(1, st.t / st.d) : 0;
  const playing = !!st && !st.paused;
  const size = CTRL * u;
  const type = typeOf(theme) ?? DEFAULT_TYPE;
  const fs = roleSize(type, 'aux', type.density[AUDIO_DENSITY]) * u;
  const cues = (obj.config?.cues as BarCue[] | undefined) ?? [];
  const total = st?.d || dur || length;
  // Viên bo tròn, cùng kiểu với menu của khung.
  const pill = {
    background: colorOf(theme, 'card'),
    borderRadius: 999,
    boxShadow: `0 0 0 ${2 * u}px ${colorOf(theme, 'line')}`,
  };
  return (
    <div
      className="lt-track"
      role="toolbar"
      aria-label="Thanh phát audio"
      data-testid="track-bar"
      style={{
        color: colorOf(theme, 'ink'),
        fontFamily: fontFamily(theme.tokens.font.body),
        gap: sp.md * u,
      }}
    >
      <div
        className="lt-track__pill"
        data-testid="track-pill"
        style={{ ...pill, gap: sp.sm * u, padding: `0 ${sp.md * u}px 0 0` }}
      >
        <ControlButton
          theme={theme}
          u={u}
          px={BAR_H - 8}
          icon={playing ? 'pause' : 'play'}
          label={playing ? 'Tạm dừng' : st ? 'Phát tiếp' : 'Phát'}
          onClick={() => (playing ? track?.pause() : track?.play())}
          testId="track-play"
        />
        <ControlButton
          theme={theme}
          u={u}
          px={BAR_H - 8}
          icon="rewind"
          label="Nghe lại từ đầu"
          plain
          onClick={() => track?.reset()}
          testId="track-reset"
        />
        <span className="lt-track__line">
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
          {total > 0 &&
            cues.map((c) => (
              <button
                key={c.id}
                type="button"
                className="lt-btn lt-track__cue"
                data-testid={`track-cue-${c.no}`}
                aria-label={`Mốc ${c.no} (${clock(c.t)})`}
                title={`Mốc ${c.no} · ${clock(c.t)}`}
                aria-pressed={!!c.on}
                onClick={() => ctx.frameRun?.(`cue:${c.id}`)}
                style={
                  {
                    left: `${Math.min(100, (c.t / total) * 100)}%`,
                    width: 38 * u,
                    height: 38 * u,
                    fontSize: 18 * u,
                    color: colorOf(theme, c.on ? 'onPrimary' : 'ink'),
                    '--cue-fill': colorOf(theme, c.on ? 'primary' : 'card'),
                    '--cue-line': colorOf(theme, 'primary'),
                    '--cue-edge': `${Math.max(1, 2 * u)}px`,
                  } as CSSProperties
                }
              >
                {c.no}
              </button>
            ))}
        </span>
        <span className="lt-track__clock" style={{ fontSize: fs }} data-testid="track-clock">
          {clock(st?.t ?? 0)} / {clock(total)}
        </span>
      </div>
      <div className="lt-track__speeds" role="group" aria-label="Tốc độ phát" style={pill}>
        {SPEEDS.map((s) => (
          <button
            key={s.rate}
            type="button"
            className="lt-btn lt-track__speed lt-tipped"
            aria-pressed={rate === s.rate}
            aria-label={`${s.name} (${s.label})`}
            {...longPress}
            data-testid={`track-speed-${s.rate}`}
            onClick={() => {
              track?.setRate(s.rate);
              setRate(s.rate);
            }}
            style={{
              minWidth: size,
              padding: `0 ${sp.md * u}px`,
              background: rate === s.rate ? colorOf(theme, 'primary') : 'transparent',
              color: colorOf(theme, rate === s.rate ? 'onPrimary' : 'ink'),
              borderColor: colorOf(theme, 'line'),
            }}
          >
            <span className="lt-track__rate" style={{ fontSize: fs }}>
              {s.short}
            </span>
            <Tip theme={theme} u={u} text={s.name} />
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
  const type = typeOf(theme) ?? DEFAULT_TYPE;
  const fontSize = roleSize(type, 'body', ctx.density ?? 1) * u * (ctx.textZoom ?? 1);
  const pad = theme.tokens.space.md * u;
  /** Nằm trong khung chung (khung Audio): không tự vẽ nền, viền. */
  const plain = !!obj.config?.plain;
  return (
    <div
      className="lt-scriptbox"
      data-testid="script-box"
      style={{
        color: colorOf(theme, 'ink'),
        fontFamily: fontFamily(theme.tokens.font.body),
        ...(plain
          ? {}
          : {
              padding: `${FRAME_PAD * u}px 0`,
              background: colorOf(theme, 'card'),
              borderRadius: (theme.tokens.radius.card ?? 0) * u,
              boxShadow: `0 0 0 ${2 * u}px ${colorOf(theme, 'line')}`,
            }),
      }}
    >
      {script?.lines.length ? (
        <ScriptLines
          theme={theme}
          u={u}
          script={script}
          t={st ? st.t : null}
          fontSize={fontSize}
          mask={ctx.scriptMask}
          // Khung rộng hơn một nửa thì chữ nằm ở cột giữa.
          // Trừ đệm của card: chữ ở một màn rộng đúng bằng ở nửa khung.
          padding={
            plain ? '0' : `${pad}px max(${pad}px, calc((100% - ${HALF_W * u}px) / 2 + ${pad}px))`
          }
          lineHeight={type.roles.body.line}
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
