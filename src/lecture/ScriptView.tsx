// Khung Script khi dạy (SPEC §10.4, §12.4): cùng kiểu khung Note (3:4 hoặc toàn màn hình, nền tối).
// Trên là thanh phát audio (Phát, Tạm dừng, Dừng, Reset, thanh thời gian), dưới là khối script:
// đọc tới đâu tô chữ tới đó (từng từ khi có thời gian từng từ, không thì từng dòng), bấm dòng thì nhảy tới.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { AudioScript, Course } from '../core/types';
import { docSizes, FloatFrame } from './FloatView';
import { CONTROL_PX, ControlButton } from './LayerMedia';
import { RichText } from './RichText';
import { activeLine, activeWord, lineWords, timedLines, wordTokens } from './script';
import { colorOf, fontFamily, unit } from './theme';

/** Điều khiển tệp âm của khung script (trình dạy cấp, dùng chung cơ chế "một âm một lúc"). */
export interface ScriptAudio {
  /** Tệp của script đang phát (kể cả đang tạm dừng) thì có vị trí; không thì null. */
  state: () => { paused: boolean; t: number; d: number } | null;
  play: () => void;
  pause: () => void;
  stop: () => void;
  reset: () => void;
  seek: (frac: number) => void;
  /** Nhảy tới `t` giây (bấm một dòng): chưa phát thì phát. */
  jump: (t: number) => void;
}

const clock = (t: number) => {
  const s = Number.isFinite(t) ? Math.max(0, Math.floor(t)) : 0;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function QuickScript({
  course,
  name,
  script,
  audio,
  full,
  onFull,
  onClose,
}: {
  course: Course;
  name: string;
  script: AudioScript;
  audio: ScriptAudio;
  full: boolean;
  onFull: (full: boolean) => void;
  onClose: () => void;
}) {
  const theme = course.theme;
  const u = unit(course.frame);
  const sz = docSizes(course);
  const sp = theme.tokens.space;
  const pad = sp.lg * u;
  const [st, setSt] = useState<ReturnType<ScriptAudio['state']>>(null);
  // Thời lượng biết được lần gần nhất (để ước lượng thời gian dòng khi đã dừng).
  const [dur, setDur] = useState(0);
  useEffect(() => {
    const read = () => {
      const s = audio.state();
      setSt(s);
      if (s && s.d > 0) setDur(s.d);
    };
    read();
    const timer = setInterval(read, 120);
    return () => clearInterval(timer);
  }, [audio]);

  const lines = timedLines(script.lines, st?.d || dur);
  const exact = lines === script.lines;
  const t = st?.t ?? -1;
  const cur = st ? activeLine(lines, t) : -1;

  // Dòng đang đọc luôn nằm trong vùng nhìn thấy của khối script.
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const body = bodyRef.current;
    const el = body?.querySelector<HTMLElement>(`[data-line="${cur}"]`);
    if (!body || !el) return;
    const top = el.offsetTop;
    if (top < body.scrollTop || top + el.offsetHeight > body.scrollTop + body.clientHeight)
      body.scrollTo({ top: Math.max(0, top - body.clientHeight / 3) });
  }, [cur]);

  const playing = !!st && !st.paused;
  const accent = colorOf(theme, 'accent');
  const fs = full ? sz.h1 : sz.p * 1.1;
  const btn = CONTROL_PX * u;
  const lineStyle = (on: boolean): CSSProperties => ({
    fontSize: fs,
    lineHeight: 1.5,
    margin: `0 0 ${sp.sm * u}px`,
    padding: `${sp.xs * u}px ${sp.sm * u}px`,
    borderRadius: (theme.tokens.radius.card ?? 0) * u * 0.4,
    background: on ? `color-mix(in srgb, ${accent} 22%, transparent)` : 'transparent',
    cursor: 'pointer',
  });
  const wordOn: CSSProperties = {
    background: accent,
    color: colorOf(theme, 'onAccent'),
    borderRadius: (theme.tokens.radius.card ?? 0) * u * 0.25,
  };
  /** Dòng đang đọc có thời gian từng từ thì tô từng từ. */
  const lineBody = (i: number) => {
    const l = lines[i];
    if (i === cur && exact) {
      const lw = lineWords(script.words, l);
      const toks = wordTokens(l, lw);
      if (toks) {
        const k = activeWord(lw, t);
        let n = -1;
        return toks.map((tok, j) => {
          if (/^\s+$/.test(tok)) return tok;
          n++;
          return (
            <span
              key={j}
              data-word={n}
              data-on={n === k ? '1' : undefined}
              style={n === k ? wordOn : undefined}
            >
              {tok}
            </span>
          );
        });
      }
    }
    return <RichText content={l.html} theme={theme} />;
  };
  const frac = st && st.d > 0 ? Math.min(1, st.t / st.d) : 0;

  return (
    <FloatFrame
      course={course}
      ratio={3 / 4}
      full={full}
      onFull={onFull}
      onClose={onClose}
      label={`Script: ${name}`}
      testId="quick-script"
    >
      <div
        className="lt-script"
        style={{
          background: colorOf(theme, 'card'),
          color: colorOf(theme, 'ink'),
          fontFamily: fontFamily(theme.tokens.font.body),
        }}
      >
        {/* Thanh phát audio; chừa chỗ bên phải cho nút Toàn màn hình / Đóng của khung. */}
        <div
          className="lt-script__bar"
          role="toolbar"
          aria-label="Phát audio của script"
          data-testid="script-bar"
          style={{
            gap: sp.sm * u,
            padding: `${sp.md * u}px ${sp.md * u * 2 + btn * 2 + sp.sm * u}px ${sp.md * u}px ${pad}px`,
            borderBottom: `${Math.max(1, 2 * u)}px solid ${colorOf(theme, 'line')}`,
          }}
        >
          <ControlButton
            theme={theme}
            u={u}
            icon="play"
            label="Phát"
            disabled={playing}
            onClick={audio.play}
            testId="script-play"
          />
          <ControlButton
            theme={theme}
            u={u}
            icon="pause"
            label="Tạm dừng"
            plain
            disabled={!playing}
            onClick={audio.pause}
            testId="script-pause"
          />
          <ControlButton
            theme={theme}
            u={u}
            icon="stop"
            label="Dừng"
            plain
            disabled={!st}
            onClick={audio.stop}
            testId="script-stop"
          />
          <ControlButton
            theme={theme}
            u={u}
            icon="replay"
            label="Reset"
            plain
            onClick={audio.reset}
            testId="script-reset"
          />
          <input
            type="range"
            className="lt-script__time"
            aria-label="Thời gian"
            data-testid="script-seek"
            min={0}
            max={1000}
            value={Math.round(frac * 1000)}
            disabled={!st || !(st.d > 0)}
            style={{ accentColor: colorOf(theme, 'primary') }}
            onChange={(e) => audio.seek(Number(e.target.value) / 1000)}
          />
          <span
            className="lt-script__clock"
            style={{ fontSize: sz.p * 0.8 }}
            data-testid="script-clock"
          >
            {clock(st?.t ?? 0)} / {clock(st?.d || dur)}
          </span>
        </div>
        <div
          className="lt-script__body"
          ref={bodyRef}
          data-testid="script-body"
          style={{
            padding: full ? `${pad}px max(${pad}px, calc((100% - ${1100 * u}px) / 2))` : `${pad}px`,
          }}
        >
          {lines.map((l, i) => (
            <p
              key={i}
              className="lt-script__line"
              data-line={i}
              data-on={i === cur ? '1' : undefined}
              role="button"
              tabIndex={0}
              title="Nghe từ dòng này"
              style={lineStyle(i === cur)}
              onClick={() => audio.jump(l.t0)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  audio.jump(l.t0);
                }
              }}
            >
              {lineBody(i)}
            </p>
          ))}
        </div>
      </div>
    </FloatFrame>
  );
}
