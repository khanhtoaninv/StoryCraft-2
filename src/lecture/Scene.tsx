// Cảnh nền của layer nền và hiệu ứng nền động (SPEC §7.2 nhóm "Nền", "Chuyển động").
// Mọi màu lấy từ token theme; hình vẽ bằng mã, không dùng tệp ảnh.
import type { CSSProperties } from 'react';
import type { Course, Layer, Theme } from '../core/types';
import { colorOf, unit } from './theme';

export const SCENE_KINDS = ['gradient', 'dots', 'waves', 'hills'] as const;
export const AMBIENT_FX = ['none', 'bubbles', 'snow', 'stars', 'float'] as const;
export const PRESS_SOUNDS = ['none', 'click', 'pop', 'tick'] as const;

export interface ThemeScene {
  id: string;
  name: string;
  kind: string;
  /** Vai trò màu của theme (hoặc mã màu): nền, rồi các lớp hình. */
  colors?: string[];
}

/** Danh sách cảnh nền của theme (`scene.list`); mục sai cấu trúc bị bỏ qua. */
export function sceneList(theme: Theme): ThemeScene[] {
  const list = (theme.tokens.scene as { list?: unknown } | undefined)?.list;
  if (!Array.isArray(list)) return [];
  return list.filter(
    (s): s is ThemeScene =>
      !!s &&
      typeof s === 'object' &&
      typeof (s as ThemeScene).id === 'string' &&
      typeof (s as ThemeScene).name === 'string' &&
      (SCENE_KINDS as readonly string[]).includes((s as ThemeScene).kind),
  );
}

/** Cảnh nền layer nền đang chọn (lưu ở `layer.media.scene`); theme không có cảnh đó thì null. */
export function sceneOf(layer: Layer, theme: Theme): ThemeScene | null {
  if (!layer.base) return null;
  const id = (layer.media as { scene?: unknown } | null | undefined)?.scene;
  if (typeof id !== 'string' || !id) return null;
  return sceneList(theme).find((s) => s.id === id) ?? null;
}

/** Hiệu ứng nền động của theme (`motion.ambient`); giá trị lạ coi như "none". */
export function ambientOf(theme: Theme): string {
  const a = String((theme.tokens.motion as { ambient?: unknown } | undefined)?.ambient ?? 'none');
  return (AMBIENT_FX as readonly string[]).includes(a) ? a : 'none';
}

/** Âm bấm chung của theme (`motion.pressSound`); theme chưa khai báo thì dùng "click". */
export function pressSoundOf(theme: Theme): string {
  const s = String(
    (theme.tokens.motion as { pressSound?: unknown } | undefined)?.pressSound ?? 'click',
  );
  return (PRESS_SOUNDS as readonly string[]).includes(s) ? s : 'none';
}

const ROLES = ['paper', 'secondary', 'primary'];

export function SceneView({ scene, theme }: { scene: ThemeScene; theme: Theme }) {
  const c = (i: number) => colorOf(theme, scene.colors?.[i] ?? ROLES[i], ROLES[i]);
  if (scene.kind === 'gradient') {
    return (
      <div
        className="lt-scene"
        data-scene={scene.id}
        style={{ background: `linear-gradient(180deg, ${c(0)}, ${c(1)})` }}
      />
    );
  }
  if (scene.kind === 'dots') {
    return (
      <div
        className="lt-scene"
        data-scene={scene.id}
        style={{
          backgroundColor: c(0),
          backgroundImage: `radial-gradient(${c(1)} 12%, transparent 13%)`,
          backgroundSize: '6% 10.67%',
        }}
      />
    );
  }
  const paths =
    scene.kind === 'waves'
      ? [
          'M0 640 C 200 580 400 700 800 640 S 1400 580 1600 640 V900 H0 Z',
          'M0 740 C 250 690 500 790 800 740 S 1350 690 1600 740 V900 H0 Z',
        ]
      : [
          'M0 700 Q 300 420 640 660 T 1600 600 V900 H0 Z',
          'M0 790 Q 420 600 860 760 T 1600 720 V900 H0 Z',
        ];
  return (
    <div className="lt-scene" data-scene={scene.id} style={{ background: c(0) }}>
      <svg viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
        <path d={paths[0]} fill={c(1)} opacity={0.55} />
        <path d={paths[1]} fill={c(2)} opacity={0.7} />
      </svg>
    </div>
  );
}

const COUNT = 14;
/** Số giả ngẫu nhiên cố định theo chỉ số (vẽ lại không nhảy chỗ). */
const rnd = (i: number, k: number) => {
  const x = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** Hiệu ứng nền động: chỉ vẽ khi dạy; tắt khi `prefers-reduced-motion` (bằng CSS). */
export function Ambient({ course }: { course: Course }) {
  const theme = course.theme;
  const name = ambientOf(theme);
  if (name === 'none') return null;
  const u = unit(course.frame);
  const role = String(
    (theme.tokens.motion as { ambientColor?: unknown } | undefined)?.ambientColor ?? 'primary',
  );
  const color = colorOf(theme, role, 'primary');
  return (
    <div className="lt-ambient" data-ambient={name} data-testid="ambient" aria-hidden="true">
      {Array.from({ length: COUNT }, (_, i) => {
        const size = (name === 'stars' ? 6 + rnd(i, 1) * 10 : 14 + rnd(i, 1) * 38) * u;
        const style: CSSProperties = {
          left: `${rnd(i, 2) * 100}%`,
          top: name === 'stars' || name === 'float' ? `${rnd(i, 3) * 100}%` : undefined,
          width: size,
          height: size,
          background: name === 'bubbles' ? 'transparent' : color,
          border: name === 'bubbles' ? `${Math.max(1, 2 * u)}px solid ${color}` : undefined,
          animationDuration: `${7 + rnd(i, 4) * 9}s`,
          animationDelay: `${-rnd(i, 5) * 16}s`,
        };
        return <i key={i} style={style} />;
      })}
    </div>
  );
}
