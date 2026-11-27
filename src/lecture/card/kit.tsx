// Mảnh dùng chung của Content Card và Quiz Card: chữ sửa tại chỗ, ảnh, đo tràn.
import { resolveSrc } from '../../core/assetUrl';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
  type RefObject,
} from 'react';
import type { Course, Obj, Theme } from '../../core/types';
import { AudioCtlBar, stopEvents } from '../AudioBadge';
import { LectureIcon } from '../icons';
import { plainText } from '../rich';
import { RichText } from '../RichText';
import { unit } from '../theme';
import type { ViewCtx } from '../ObjectView';
import { autoBorder, autoRadius } from '../../core/autoStyle';
import { clampScale } from './model';
import { boxSize, typeOf } from '../../core/typeScale';

export interface CardEnv {
  obj: Obj;
  ctx: ViewCtx;
  /** Đang dạy / xem trước (tương tác được). Ảnh thu nhỏ và lúc soạn thì false. */
  live: boolean;
  /**
   * true = phần đang bật mà chưa có nội dung vẫn vẽ khung mẫu: ảnh thu nhỏ trong thư viện card và màn
   * thao tác khi soạn (SPEC §4.3 bản 1.10). Khi dạy / xem trước thì false: phần rỗng không hiện khung.
   */
  sample?: boolean;
}

export function srcOf(course: Course, ref: string | null | undefined): string | null {
  if (!ref) return null;
  if (ref.startsWith('asset:')) {
    const src = course.library[ref.slice(6)]?.src;
    return src ? resolveSrc(src) : null;
  }
  return ref;
}

/** Chữ của card: bấm đúp để sửa tại chỗ (`path` = đường dẫn trong dữ liệu card / quiz). */
export function Txt({
  env,
  path,
  part,
  value,
  className,
  tag,
  style,
  children,
}: {
  env: CardEnv;
  path: string;
  part?: string;
  value: string;
  className?: string;
  tag?: ElementType;
  style?: CSSProperties;
  /** Nội dung vẽ thay cho `value` khi không sửa (ví dụ có thay biến). */
  children?: ReactNode;
}) {
  const { obj, ctx } = env;
  const Tag: ElementType = tag ?? 'div';
  const editing = !ctx.play && ctx.editingId === obj.id && ctx.editPath === path;
  return (
    <Tag
      key={`${editing ? 'e' : 'v'}:${value}`}
      className={`lc-txt${className ? ` ${className}` : ''}`}
      style={style}
      data-part={part}
      data-edit={ctx.play ? undefined : path}
      data-text-of={editing ? obj.id : undefined}
      contentEditable={editing || undefined}
      suppressContentEditableWarning
      onBlur={
        editing
          ? (e: React.FocusEvent<HTMLElement>) => ctx.onTextCommit?.(obj.id, e.currentTarget)
          : undefined
      }
    >
      {/* Chữ có định dạng trong dòng như Text (SPEC §8.4.1 mục 3): lúc sửa cũng vẽ định dạng để giữ khi ghi. */}
      {editing ? (
        <RichText content={value} theme={ctx.course.theme} />
      ) : (
        (children ?? <RichText content={value} theme={ctx.course.theme} />)
      )}
    </Tag>
  );
}

/** Ảnh mẫu vẽ theo màu theme (khi phần ảnh chưa có tệp). */
export function SamplePic({ theme }: { theme: Theme }) {
  const c = theme.tokens.color;
  return (
    <svg viewBox="0 0 40 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="40" height="30" fill={c.paper} />
      <circle cx="30" cy="8" r="4" fill={c.reward} />
      <path d="M0 30 12 12l9 11 6-7 13 14z" fill={c.secondary} />
      <path d="M0 30 8 20l8 10z" fill={c.primary} />
    </svg>
  );
}

export interface Crop {
  x: number;
  y: number;
  zoom: number;
}
export function Pic({
  env,
  src,
  part,
  className,
  style,
  crop,
  zoom,
  children,
}: {
  env: CardEnv;
  src: string | null | undefined;
  part?: string;
  className?: string;
  style?: CSSProperties;
  crop?: Crop | null;
  /**
   * 0.10.24: ảnh phóng được khi dạy. `img`: bấm ảnh là phóng (ảnh nội dung, ảnh chung của Quiz); `answer`: ảnh
   * đáp án, bấm ảnh vẫn là chọn đáp án, có nút nhỏ ở góc để phóng. Tắt bằng `card.zoomImage` / `quiz.zoomImage` = false.
   */
  zoom?: 'img' | 'answer';
  children?: ReactNode;
}) {
  const url = srcOf(env.ctx.course, src);
  const c = crop ?? { x: 50, y: 50, zoom: 1 };
  const on =
    !!zoom &&
    !!url &&
    env.live &&
    !!env.ctx.onZoomImage &&
    env.obj.card?.zoomImage !== false &&
    env.obj.quiz?.zoomImage !== false;
  const open = () => env.ctx.onZoomImage?.(src!, env.obj.id);
  return (
    <div
      className={`lc-pic${className ? ` ${className}` : ''}`}
      style={style}
      data-part={part}
      data-zoomimg={on ? zoom : undefined}
      onClick={
        on && zoom === 'img'
          ? (e) => {
              e.stopPropagation();
              open();
            }
          : undefined
      }
    >
      {url ? (
        <img
          src={url}
          alt=""
          draggable={false}
          style={{
            objectPosition: `${c.x}% ${c.y}%`,
            transform: c.zoom !== 1 ? `scale(${c.zoom})` : undefined,
            transformOrigin: `${c.x}% ${c.y}%`,
          }}
        />
      ) : (
        <SamplePic theme={env.ctx.course.theme} />
      )}
      {on && zoom === 'answer' && (
        <button
          type="button"
          className="lc-pic__zoom"
          data-testid="pic-zoom"
          aria-label="Phóng to ảnh"
          title="Phóng to ảnh"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            open();
          }}
        >
          <LectureIcon name="expand" />
        </button>
      )}
      {children}
    </div>
  );
}

export function Ico({ name, className }: { name: string; className?: string }) {
  return (
    <span className={`lc-ico${className ? ` ${className}` : ''}`} aria-hidden="true">
      <LectureIcon name={name} />
    </span>
  );
}

/**
 * Tràn (CARD-QUIZ §1): vùng `[data-fit]` không đủ chỗ thì ẩn dần các phần trong `candidates`
 * (đã xếp phần kém quan trọng trước). `over` = phải ẩn phần đang bật hoặc vẫn còn tràn.
 */
export function useFit(
  ref: RefObject<HTMLElement | null>,
  candidates: string[],
  dep: string,
): { hidden: string[]; over: boolean } {
  const [size, setSize] = useState('');
  const key = `${dep}|${size}`;
  const [st, setSt] = useState({ key, n: 0 });
  const n = st.key === key ? st.n : 0;
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const read = () => setSize(`${el.offsetWidth}x${el.offsetHeight}`);
    const ro = new ResizeObserver(read);
    ro.observe(el);
    void document.fonts?.ready.then(read);
    return () => ro.disconnect();
  }, [ref]);
  useLayoutEffect(() => {
    const box = ref.current?.querySelector<HTMLElement>('[data-fit]');
    if (!box || n > candidates.length) return;
    const over = box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1;
    if (over) setSt({ key, n: n + 1 });
  }, [ref, n, candidates.length, key]);
  return { hidden: candidates.slice(0, Math.min(n, candidates.length)), over: n > 0 };
}

/** Phần bật / tắt được, xếp theo thứ tự ẩn khi tràn: `pri` lớn trước, cùng `pri` thì phần đứng sau trước. */
export function hideOrder(defs: { key: string; pri: number | null }[], on: (k: string) => boolean) {
  return defs
    .map((d, i) => ({ ...d, i }))
    .filter((d) => d.pri !== null && d.pri > 0 && on(d.key))
    .sort((a, b) => b.pri! - a.pri! || b.i - a.i)
    .map((d) => d.key);
}

/**
 * Viền / bo ô đáp án theo cạnh ngắn của chính ô (đồng bộ 10, việc 11): đo các `.lq-opt` khi vẽ, lấy cạnh
 * ngắn nhỏ nhất (để mọi ô cùng kiểu), áp công thức chung `autoBorder` / `autoRadius`. Trả về biến CSS
 * `--lq-opt-border` / `--lq-opt-radius`; khóa nào người soạn đã chỉnh tay (`manual`) thì bỏ.
 */
export function useOptAuto(
  ref: RefObject<HTMLElement | null>,
  dep: string,
  manual: { border: boolean; radius: boolean },
): Record<string, string> {
  const [s, setS] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const opts = el.querySelectorAll<HTMLElement>('.lq-opt');
      let min = 0;
      opts.forEach((o) => {
        const v = Math.min(o.offsetWidth, o.offsetHeight);
        if (v > 0 && (!min || v < min)) min = v;
      });
      // Làm tròn theo bậc 4 px để đổi viền (làm ô đổi cỡ vài px) không gây đo lại lặp vòng.
      setS(Math.round(min / 4) * 4);
    };
    // ResizeObserver gọi `read` ngay khi bắt đầu theo dõi và mỗi khi khung đổi cỡ.
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, dep]);
  if (!s) return {};
  const out: Record<string, string> = {};
  if (!manual.border) out['--lq-opt-border'] = `${autoBorder(s)}px`;
  if (!manual.radius) out['--lq-opt-radius'] = `${autoRadius(s)}px`;
  return out;
}

export function useRootRef() {
  return useRef<HTMLDivElement>(null);
}

/**
 * Hệ số co đang xem trước: lúc kéo góc (rộng và cao đổi cùng tỉ lệ) thì chữ co theo ngay,
 * chưa cần nhả chuột. Kéo cạnh (chỉ một chiều đổi) thì giữ hệ số.
 */
export function liveScale(env: CardEnv, scale: number): number {
  const { obj, ctx } = env;
  // Chỉ khi đổi cỡ riêng card này (đổi cỡ cả cụm nhiều đối tượng không đổi hệ số).
  const pv = ctx.preview?.size === 1 ? ctx.preview.get(obj.id) : undefined;
  if (!pv?.w || !pv.h || !obj.w || !obj.h) return scale;
  const kw = pv.w / obj.w;
  const kh = pv.h / obj.h;
  if (Math.abs(kw - 1) < 0.005 || Math.abs(kw - kh) > 0.02) return scale;
  return clampScale(scale * kw);
}

/**
 * Nút nghe trong card (Content Card, Quiz Card: âm câu hỏi, âm chung), chạy như "Audio theo khối"
 * (SPEC §5.1, §10.2): bấm thì phát, đang phát thì thành nút Dừng nền đỏ; rê chuột / đưa tiêu điểm
 * khi đang phát thì hiện bảng điều khiển (thanh thời gian, Tạm dừng, Nghe lại, Script).
 * Chưa có tệp âm thì máy đọc chữ `say`.
 */
export function CardSound({
  env,
  part,
  soundKey,
  audio,
  say,
  label = 'Nghe',
  className,
}: {
  env: CardEnv;
  part?: string;
  soundKey: string;
  audio: string | null | undefined;
  say: string;
  label?: string;
  className?: string;
}) {
  const { obj, ctx } = env;
  const playing = ctx.playing === `${obj.id}:${soundKey}`;
  const start = () => ctx.onSound?.(obj.id, soundKey, audio || { tts: plainText(say) });
  const u = unit(ctx.course.frame);
  return (
    <span
      className={`lc-snd${className ? ` ${className}` : ''}`}
      data-part={part}
      data-playing={playing ? '1' : undefined}
    >
      {env.live ? (
        <button
          type="button"
          className="lc-aud"
          data-sound={soundKey}
          aria-label={playing ? 'Dừng âm' : label}
          title={playing ? 'Dừng âm' : label}
          onClick={(e) => {
            e.stopPropagation();
            start();
          }}
        >
          <Ico name={playing ? 'stop' : 'volume'} />
        </button>
      ) : (
        <span className="lc-aud" data-sound={soundKey} aria-label={label}>
          <Ico name="volume" />
        </span>
      )}
      {env.live && playing && ctx.audioCtl && (
        <span className="lc-snd__ctl" {...stopEvents}>
          <AudioCtlBar
            ctl={ctx.audioCtl}
            playing
            u={u}
            theme={ctx.course.theme}
            tint="var(--lc-aud-ctl)"
          />
        </span>
      )}
    </span>
  );
}

/**
 * Chế độ 2 trong card (SPEC §7.5, kế hoạch Q5; mốc 10 đợt 17): chữ của mặt Flashcard và của ô đáp án dạng
 * ô màu / ảnh / icon theo khối chứa: bậc lớn nhất của thang không quá 0,45 phần còn lại của khối (trừ ảnh,
 * video) và vừa bề ngang; các ô anh em cùng một cỡ (bậc nhỏ nhất). Đo sau mỗi lần vẽ, đặt thẳng cỡ chữ.
 * Course cũ (không có `type`) không đổi.
 */
const BOX2: [string, string][] = [
  ['.lc-face__text', '.lc-face'],
  ['.lq-opt--m .lq-opt__text', '.lq-opt--m'],
  // Đợt 26: ô Đúng / Sai lớn theo khối chứa (trước đây 1,6 em cứng).
  [".lq-tf[data-view='big'] .lq-tf__btn", ".lq-tf[data-view='big'] .lq-tf__btn"],
];
export function useBox2(
  ref: RefObject<HTMLElement | null>,
  course: Course,
  cap?: number,
  /** Quiz cuộn trong khung: chữ theo cỡ đã chọn, không co theo ô. */
  off?: boolean,
) {
  useLayoutEffect(() => {
    const root = ref.current;
    const type = typeOf(course.theme);
    if (!root || !type || off) return;
    const u = unit(course.frame);
    for (const [sel, boxSel] of BOX2) {
      const els = [...root.querySelectorAll<HTMLElement>(sel)];
      if (!els.length) continue;
      const sizes = els.map((el) => {
        const box = el.closest<HTMLElement>(boxSel) ?? el;
        let h = box.clientHeight;
        for (const c of Array.from(box.children) as HTMLElement[])
          if (
            c !== el &&
            c.matches('img, video, [class*="__img"], [class*="__media"], [class*="__video"]')
          )
            h -= c.offsetHeight;
        const w = box.clientWidth;
        return boxSize(
          type,
          el.textContent ?? '',
          { w: w / u, h: Math.max(1, h) / u },
          (Math.min(w, h) * 0.1) / u,
        );
      });
      // Đợt 21: card có Cỡ chữ riêng thì ô to không làm chữ vượt trần (cỡ vai trò của bậc).
      const px = `${Math.min(Math.min(...sizes) * u, cap ?? Infinity)}px`;
      for (const el of els) if (el.style.fontSize !== px) el.style.fontSize = px;
    }
  });
}
