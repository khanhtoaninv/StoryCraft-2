// Một ảnh minh họa ngay trong ô soạn (SPEC §11.7, màn "2. Trình bày"): bấm thì có khung chọn, 8 tay cầm, nút ✕ và quick menu
// (Tỷ lệ, S M L XL); nháy đúp để dời tâm; kéo để chuyển chỗ; chú thích gõ ngay dưới ảnh. Đang kéo chỉ xem trước,
// thả ra mới ghi (một lần kéo = một bước Hoàn tác).
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { CENTER_CROP, CROP_ZOOM_MAX, imageFraming, type ImageCrop } from '../core/audioKit';
import {
  CAPTION_MAX,
  HANDLES,
  PICTURE_MAX_WIDTH,
  PICTURE_PRESETS,
  PICTURE_RATIOS,
  ratioName,
  resizePicture,
  type Handle,
  type Picture,
} from '../core/readingKit';
import { figureColumn, ReadingFigure } from '../lecture/ReadingFigure';
import { DEFAULT_THEME } from '../lecture/theme';
import { Icon } from '../ui/Icon';
import { useCropFrame } from './cropFrame';
import { dropSlot, type DropSlot } from './readingDom';

/** Kéo quá chừng này (điểm ảnh) mới tính là chuyển chỗ. */
const DRAG_MIN = 5;
/** Con trỏ cách mép ô soạn chừng này thì ô tự cuộn. */
const SCROLL_EDGE = 40;
const SCROLL_STEP = 12;

const HANDLE_NAME: Record<Handle, string> = {
  nw: 'góc trên trái',
  n: 'cạnh trên',
  ne: 'góc trên phải',
  e: 'cạnh phải',
  se: 'góc dưới phải',
  s: 'cạnh dưới',
  sw: 'góc dưới trái',
  w: 'cạnh trái',
};

const dialogOpen = () => !!document.querySelector('[role="dialog"], [role="alertdialog"]');

export interface PictureActions {
  select: (id: string | null) => void;
  /** Ghi thay đổi; `step`: luôn là một bước Hoàn tác riêng. */
  patch: (id: string, v: Partial<Picture>, step?: boolean) => void;
  remove: (id: string) => void;
  shift: (id: string, step: -1 | 1) => void;
  move: (id: string, after: number, index: number) => void;
}

export function ReadingPictureEdit({
  picture,
  n,
  src,
  selected,
  disabled,
  actions,
}: {
  picture: Picture;
  /** Số thứ tự của ảnh trong bài, từ 1. */
  n: number;
  src: string;
  selected: boolean;
  disabled: boolean;
  actions: PictureActions;
}) {
  const { id } = picture;
  const wrap = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [column, setColumn] = useState(0);
  /** Đang kéo: khung xem trước, chưa ghi. */
  const [preview, setPreview] = useState<Partial<Picture> | null>(null);
  const [mode, setMode] = useState<'pick' | 'crop'>('pick');
  const [ratios, setRatios] = useState(false);
  const [line, setLine] = useState<{ top: number; left: number; width: number } | null>(null);
  const shown = { ...picture, ...preview };
  const active = selected && !disabled;
  const cropping = active && mode === 'crop';
  const crop = shown.crop ?? CENTER_CROP;
  // Bỏ chọn thì lần chọn sau bắt đầu lại từ quick menu.
  if (!active && (mode !== 'pick' || ratios)) {
    setMode('pick');
    setRatios(false);
  }

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const seen = new ResizeObserver(() => setColumn(el.clientWidth));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  // Vừa được chọn (ví dụ ảnh mới thêm) thì đưa tiêu điểm vào ảnh.
  useEffect(() => {
    if (!active || wrap.current?.contains(document.activeElement)) return;
    frame.current?.focus({ preventScroll: true });
    frame.current?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const select = useRef(actions.select);
  useEffect(() => {
    select.current = actions.select;
  });
  // Bấm ra ngoài hoặc Esc thì bỏ chọn (đang dời tâm: Esc chỉ thoát dời tâm).
  useEffect(() => {
    if (!active) return;
    const out = (e: globalThis.PointerEvent) => {
      const t = e.target as Element;
      if (!wrap.current?.contains(t) && !t.closest('[role="dialog"], [role="alertdialog"]'))
        select.current(null);
    };
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape' || dialogOpen()) return;
      e.preventDefault();
      e.stopPropagation();
      if (ratios) setRatios(false);
      else if (mode === 'crop') {
        setMode('pick');
        frame.current?.focus({ preventScroll: true });
      } else select.current(null);
    };
    document.addEventListener('pointerdown', out, true);
    window.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('pointerdown', out, true);
      window.removeEventListener('keydown', key, true);
    };
  }, [active, mode, ratios]);

  // Quick menu nằm trên ảnh; sát mép trên của ô soạn thì nằm trong ảnh để không bị che.
  useLayoutEffect(() => {
    const bar = menu.current;
    const box = frame.current;
    const scroller = wrap.current?.closest('.rd-text');
    if (!bar || !box || !scroller) return;
    const room = box.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    bar.toggleAttribute('data-inside', room < bar.offsetHeight + 12);
  });

  const cleanCrop = (c: ImageCrop) => imageFraming('wide', c).crop;
  const cropFrame = useCropFrame({
    box: frame,
    natural: { w: picture.w, h: picture.h },
    crop,
    disabled: !cropping,
    onChange: (c) => actions.patch(id, { crop: cleanCrop(c) }),
    onEnd: {
      preview: (c) => setPreview(c ? { crop: c } : null),
      commit: (c) => actions.patch(id, { crop: cleanCrop(c) }, true),
    },
  });

  /** Theo dõi một lần kéo trên `el`; `end(false)` khi bị hủy. */
  const track = (
    e: PointerEvent<HTMLElement>,
    move: (ev: globalThis.PointerEvent) => void,
    end: (done: boolean) => void,
  ) => {
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const up = (ev: globalThis.PointerEvent) => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      end(ev.type === 'pointerup');
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };

  const resize = (handle: Handle) => (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || !column) return;
    e.preventDefault();
    e.stopPropagation();
    const start = { x: e.clientX, y: e.clientY };
    let next: Pick<Picture, 'width' | 'ratio'> | null = null;
    track(
      e,
      (ev) => {
        next = resizePicture(picture, handle, ev.clientX - start.x, ev.clientY - start.y, column);
        setPreview(next);
      },
      (done) => {
        setPreview(null);
        if (done && next) actions.patch(id, next, true);
      },
    );
  };

  /** Bấm thì chọn; kéo (chuột, hoặc cảm ứng trên ảnh đã chọn) thì chuyển chỗ. */
  const press = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0) return;
    if (cropping) return cropFrame.onPointerDown(e);
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    actions.select(id);
    const root = wrap.current?.closest<HTMLElement>('.rd-text');
    if (!root || (e.pointerType === 'touch' && !selected)) return;
    const start = { x: e.clientX, y: e.clientY };
    let at: DropSlot | null = null;
    let y = start.y;
    let timer = 0;
    const aim = () => {
      at = dropSlot(root, y, id);
      const r = root.getBoundingClientRect();
      setLine({
        top: Math.min(r.bottom, Math.max(r.top, at.y)),
        left: r.left + 12,
        width: r.width - 24,
      });
    };
    track(
      e,
      (ev) => {
        y = ev.clientY;
        if (!timer) {
          if (Math.hypot(ev.clientX - start.x, y - start.y) <= DRAG_MIN) return;
          // Giữ con trỏ sát mép thì ô soạn cuộn tiếp.
          timer = window.setInterval(() => {
            const r = root.getBoundingClientRect();
            const way = y < r.top + SCROLL_EDGE ? -1 : y > r.bottom - SCROLL_EDGE ? 1 : 0;
            if (!way) return;
            root.scrollTop += way * SCROLL_STEP;
            aim();
          }, 30);
        }
        aim();
      },
      (done) => {
        window.clearInterval(timer);
        setLine(null);
        if (done && at) actions.move(id, at.after, at.index);
      },
    );
  };

  const key = (e: KeyboardEvent) => {
    if (disabled || e.target !== frame.current) return;
    if (cropping) {
      cropFrame.onArrow(e);
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      actions.remove(id);
    } else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      actions.shift(id, e.key === 'ArrowUp' ? -1 : 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      actions.select(id);
    }
  };

  return (
    <div
      ref={wrap}
      className="rd-fig"
      data-testid="reading-picture"
      data-selected={active || undefined}
      data-cropping={cropping || undefined}
    >
      <div className="rd-fig__box" style={{ width: `${shown.width}%` }}>
        <div
          ref={frame}
          className="rd-fig__frame"
          tabIndex={disabled ? -1 : 0}
          role="group"
          aria-label={
            cropping
              ? `Dời tâm ảnh minh họa ${n}: kéo hoặc phím mũi tên, cuộn chuột để phóng`
              : `Ảnh minh họa ${n}: Delete để gỡ, Alt và phím lên, xuống để chuyển chỗ`
          }
          data-testid="reading-picture-frame"
          onPointerDown={press}
          onFocus={(e) => e.target === e.currentTarget && !disabled && actions.select(id)}
          onDoubleClick={() => !disabled && setMode('crop')}
          onKeyDown={key}
        >
          <ReadingFigure
            picture={shown}
            src={src}
            alt={picture.caption ?? `Ảnh minh họa ${n}`}
            theme={DEFAULT_THEME}
            scale={column / figureColumn(DEFAULT_THEME)}
          >
            {active &&
              !cropping &&
              HANDLES.map((h) => (
                <span
                  key={h}
                  className={`rd-handle rd-handle--${h}`}
                  data-testid={`reading-handle-${h}`}
                  title={`Kéo ${HANDLE_NAME[h]}`}
                  onPointerDown={resize(h)}
                  onDoubleClick={(e) => e.stopPropagation()}
                />
              ))}
          </ReadingFigure>
        </div>
        {active && !cropping && (
          <button
            type="button"
            className="rd-fig__x"
            aria-label={`Gỡ ảnh ${n}`}
            title="Gỡ ảnh"
            data-testid="reading-picture-remove"
            onClick={() => actions.remove(id)}
          >
            ✕
          </button>
        )}
        {active && !cropping && (
          <div
            ref={menu}
            className="rd-quick"
            role="toolbar"
            aria-label="Chỉnh ảnh"
            data-testid="reading-picture-menu"
          >
            <span className="rd-quick__ratio">
              <button
                type="button"
                className="rd-quick__btn"
                aria-haspopup="menu"
                aria-expanded={ratios}
                data-testid="reading-picture-ratio"
                onClick={() => setRatios((v) => !v)}
              >
                Tỷ lệ: <b>{ratioName(shown.ratio)}</b> ▾
              </button>
              {ratios && (
                <span className="rd-quick__list" role="menu" aria-label="Tỷ lệ">
                  {PICTURE_RATIOS.map((r) => (
                    <button
                      key={r.name}
                      type="button"
                      className="rd-quick__item"
                      role="menuitemradio"
                      aria-checked={ratioName(shown.ratio) === r.name}
                      onClick={() => {
                        setRatios(false);
                        actions.patch(id, { ratio: r.ratio }, true);
                      }}
                    >
                      {r.name}
                    </button>
                  ))}
                </span>
              )}
            </span>
            <span className="rd-quick__line" />
            {PICTURE_PRESETS.map((s) => (
              <button
                key={s.name}
                type="button"
                className="rd-quick__btn"
                aria-pressed={shown.width === s.width}
                title={`Rộng ${s.width} % cột chữ`}
                data-testid={`reading-picture-size-${s.name}`}
                onClick={() => actions.patch(id, { width: s.width }, true)}
              >
                {s.name}
              </button>
            ))}
            <span className="rd-quick__line" />
            <button
              type="button"
              className="rd-quick__btn"
              aria-pressed={shown.width === PICTURE_MAX_WIDTH}
              aria-label="Vừa bề ngang bài đọc"
              title="Vừa bề ngang bài đọc (rộng 100 % cột chữ)"
              data-testid="reading-picture-fit"
              onClick={() => actions.patch(id, { width: PICTURE_MAX_WIDTH }, true)}
            >
              <Icon name="fitWidth" />
            </button>
          </div>
        )}
      </div>
      {cropping && (
        <div className="rd-crop" role="toolbar" aria-label="Dời tâm ảnh">
          <span>
            {crop.zoom > 1 ? 'Kéo ảnh để dời tâm · phóng' : 'Cuộn chuột để phóng rồi kéo'}
          </span>
          <input
            type="range"
            min={100}
            max={CROP_ZOOM_MAX * 100}
            value={Math.round(crop.zoom * 100)}
            aria-label="Phóng ảnh"
            data-testid="reading-crop-zoom"
            onChange={(e) =>
              actions.patch(id, {
                crop: cleanCrop({ ...crop, zoom: Number(e.target.value) / 100 }),
              })
            }
          />
          <span className="rd-num">{Math.round(crop.zoom * 100)} %</span>
          <button
            type="button"
            className="rd-crop__reset"
            disabled={!picture.crop}
            data-testid="reading-crop-reset"
            onClick={() => actions.patch(id, { crop: undefined }, true)}
          >
            Đặt lại
          </button>
          <button
            type="button"
            className="rd-crop__done"
            data-testid="reading-crop-done"
            onClick={() => {
              setMode('pick');
              frame.current?.focus({ preventScroll: true });
            }}
          >
            Xong (Esc)
          </button>
        </div>
      )}
      <input
        className="rd-fig__caption"
        aria-label={`Chú thích ảnh ${n}`}
        placeholder="Chú thích (không bắt buộc)"
        maxLength={CAPTION_MAX}
        disabled={disabled}
        value={picture.caption ?? ''}
        data-testid="reading-picture-caption"
        onChange={(e) => actions.patch(id, { caption: e.target.value })}
      />
      {line &&
        createPortal(
          <div className="rd-drop" data-testid="reading-drop-line" style={line} />,
          document.body,
        )}
    </div>
  );
}
