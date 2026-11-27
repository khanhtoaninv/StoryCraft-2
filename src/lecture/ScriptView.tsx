// Khung Script khi dạy (SPEC §10.4, §12.4): cùng kiểu khung Note (3:4 hoặc toàn màn hình, nền tối).
// Trên là thanh phát audio (Phát / Dừng một nút, Tạm dừng, Reset, −A A +A; thanh thời gian dài, đồng hồ
// dưới thanh), dưới là khối script: đọc tới đâu tô chữ tới đó (từng từ khi có thời gian từng từ, kể cả
// dòng có định dạng; không thì cả dòng), dòng khác mỏng và mờ hơn; bấm dòng thì nhảy tới.
// Script nhập tay (chưa có thời gian) chỉ để hiển thị: không tô, không nhảy.
import { useEffect, useState } from 'react';
import { hasMarks } from '../core/scriptMask';
import type { AudioScript, Course } from '../core/types';
import { docSizes, FloatFrame, type FloatBounds } from './FloatView';
import { CONTROL_PX, ControlButton } from './LayerMedia';
import { ScriptLines } from './ScriptLines';
import type { ScriptAudio } from './track';
import { colorOf, fontFamily, unit } from './theme';

export type { ScriptAudio } from './track';

const clock = (t: number) => {
  const s = Number.isFinite(t) ? Math.max(0, Math.floor(t)) : 0;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Các mức cỡ chữ của khung (nút −A / A / +A); 1 = cỡ mặc định. */
export const SCRIPT_ZOOMS = [0.7, 0.85, 1, 1.2, 1.45, 1.75, 2.1];
const ZOOM_DEFAULT = SCRIPT_ZOOMS.indexOf(1);

export function QuickScript({
  course,
  name,
  script,
  audio,
  full,
  onFull,
  onClose,
  bounds,
}: {
  course: Course;
  bounds?: FloatBounds | null;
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
  // Thời lượng biết được lần gần nhất (đồng hồ khi đã dừng).
  const [dur, setDur] = useState(0);
  const [zoom, setZoom] = useState(ZOOM_DEFAULT);
  // Che chữ trong ngoặc: mở khung là đang che.
  const [shown, setShown] = useState({ all: false, opened: [] as string[] });
  const marked = script.lines.some((l) => hasMarks(l.html));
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

  const t = st ? st.t : null;

  const fs = (full ? sz.h1 : sz.p * 1.1) * SCRIPT_ZOOMS[zoom];
  const btn = CONTROL_PX * u;
  const frac = st && st.d > 0 ? Math.min(1, st.t / st.d) : 0;
  const textBtn = (
    label: string,
    ch: string,
    onClick: () => void,
    disabled: boolean,
    id: string,
  ) => (
    <button
      type="button"
      className="lt-btn lt-script__zoom"
      aria-label={label}
      title={label}
      disabled={disabled}
      data-testid={id}
      onClick={onClick}
      style={{
        height: btn,
        minWidth: btn,
        padding: `0 ${sp.xs * u}px`,
        borderRadius: btn / 2,
        background: colorOf(theme, 'card'),
        color: colorOf(theme, 'ink'),
        boxShadow: `0 0 0 ${2 * u}px ${colorOf(theme, 'line')}`,
        fontSize: btn * 0.4,
        fontWeight: 700,
        fontFamily: fontFamily(theme.tokens.font.body),
      }}
    >
      {ch}
    </button>
  );

  return (
    <FloatFrame
      course={course}
      ratio={3 / 4}
      full={full}
      onFull={onFull}
      onClose={onClose}
      label={`Script: ${name}`}
      testId="quick-script"
      bounds={bounds}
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
            gap: sp.xs * u,
            padding: `${sp.md * u}px ${pad}px ${sp.sm * u}px`,
            borderBottom: `${Math.max(1, 2 * u)}px solid ${colorOf(theme, 'line')}`,
          }}
        >
          <div
            className="lt-script__btns"
            style={{
              gap: sp.sm * u,
              paddingRight: Math.max(0, btn * 2 + sp.md * u * 2 + sp.sm * u - pad),
            }}
          >
            {st ? (
              <ControlButton
                theme={theme}
                u={u}
                icon="stop"
                label="Dừng"
                onClick={audio.stop}
                testId="script-stop"
              />
            ) : (
              <ControlButton
                theme={theme}
                u={u}
                icon="play"
                label="Phát"
                onClick={audio.play}
                testId="script-play"
              />
            )}
            <ControlButton
              theme={theme}
              u={u}
              icon={st?.paused ? 'play' : 'pause'}
              label={st?.paused ? 'Phát tiếp' : 'Tạm dừng'}
              plain
              disabled={!st}
              onClick={st?.paused ? audio.play : audio.pause}
              testId="script-pause"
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
            <span className="lt-script__gap" />
            {textBtn('Chữ nhỏ hơn', '−A', () => setZoom(zoom - 1), zoom <= 0, 'script-zoom-out')}
            {textBtn(
              'Cỡ chữ mặc định',
              'A',
              () => setZoom(ZOOM_DEFAULT),
              zoom === ZOOM_DEFAULT,
              'script-zoom-reset',
            )}
            {textBtn(
              'Chữ lớn hơn',
              '+A',
              () => setZoom(zoom + 1),
              zoom >= SCRIPT_ZOOMS.length - 1,
              'script-zoom-in',
            )}
            <ControlButton
              theme={theme}
              u={u}
              icon="eye"
              label={shown.all ? 'Che chữ' : 'Hiện chữ'}
              plain={!shown.all}
              disabled={!marked}
              onClick={() => setShown({ all: !shown.all, opened: [] })}
              testId="script-mask"
            />
          </div>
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
        <ScriptLines
          theme={theme}
          u={u}
          script={script}
          t={t}
          fontSize={fs}
          padding={full ? `${pad}px max(${pad}px, calc((100% - ${1100 * u}px) / 2))` : `${pad}px`}
          onJump={audio.jump}
          mask={{
            ...shown,
            open: (key) => setShown((v) => ({ ...v, opened: [...v.opened, key] })),
          }}
        />
      </div>
    </FloatFrame>
  );
}
