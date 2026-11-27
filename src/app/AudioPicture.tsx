// Mục Ảnh ở màn sửa Audio (SPEC §11.7): chọn kiểu khung Normal / Fit ngang; ở Fit ngang xem trước đúng khung
// trình chiếu, kéo để dời tâm ảnh, phóng 100–250 %. Chỉ ghi tâm và độ phóng vào bản nháp; tệp ảnh giữ nguyên.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { CENTER_CROP, CROP_ZOOM_MAX, type AudioImage, type ImageCrop } from '../core/audioKit';
import { HALF_W, WIDE_H } from '../lecture/frame/audioFrame';
import { cropCss } from '../lecture/ObjectView';

/** Cao tối đa của khung Fit ngang khi không có script (trọn thân khung). */
const FULL_H = 818;
/** Bước dời tâm bằng phím mũi tên (%). */
const KEY_STEP = 2;
const percent = (v: number) => Math.round(Math.min(100, Math.max(0, v)) * 100) / 100;
const zoomIn = (v: number) => Math.round(Math.min(CROP_ZOOM_MAX, Math.max(1, v)) * 100) / 100;

export function AudioPicture({
  image,
  url,
  hasScript,
  disabled,
  onChange,
}: {
  image: AudioImage;
  url: string;
  /** Có script thì khung Fit ngang thấp hơn. */
  hasScript: boolean;
  disabled?: boolean;
  onChange: (p: Pick<AudioImage, 'fit' | 'crop'>) => void;
}) {
  const wide = image.fit === 'wide';
  const crop = image.crop ?? CENTER_CROP;
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ url: string; w: number; h: number } | null>(null);
  const natural = size?.url === url ? size : null;
  const ratio = natural ? natural.w / natural.h : 4 / 3;
  const frameH = Math.min(HALF_W / ratio, hasScript ? WIDE_H : FULL_H);
  const set = (p: Partial<ImageCrop>) => onChange({ fit: 'wide', crop: { ...crop, ...p } });

  // Cuộn chuột trên khung đang chọn thì phóng (nghe trực tiếp để chặn được cuộn trang).
  const wheel = useRef<(e: WheelEvent) => void>(() => {});
  useEffect(() => {
    wheel.current = (e) => {
      if (disabled || document.activeElement !== box.current) return;
      e.preventDefault();
      set({ zoom: zoomIn(crop.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08)) });
    };
  });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const on = (e: WheelEvent) => wheel.current(e);
    el.addEventListener('wheel', on, { passive: false });
    return () => el.removeEventListener('wheel', on);
  }, [wide]);

  /** Kéo: ảnh đi theo con trỏ (tính theo phần ảnh đang thừa ra ngoài khung). */
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || !natural || e.button !== 0) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.focus();
    el.setPointerCapture(e.pointerId);
    const r = el.getBoundingClientRect();
    const cover = Math.max(r.width / natural.w, r.height / natural.h);
    const over = {
      x: natural.w * cover * crop.zoom - r.width,
      y: natural.h * cover * crop.zoom - r.height,
    };
    const start = { x: e.clientX, y: e.clientY, c: crop };
    const move = (ev: globalThis.PointerEvent) =>
      onChange({
        fit: 'wide',
        crop: {
          zoom: start.c.zoom,
          x:
            over.x > 0.5 ? percent(start.c.x - ((ev.clientX - start.x) / over.x) * 100) : start.c.x,
          y:
            over.y > 0.5 ? percent(start.c.y - ((ev.clientY - start.y) / over.y) * 100) : start.c.y,
        },
      });
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };
  const key = (e: KeyboardEvent) => {
    const d = {
      ArrowLeft: { x: percent(crop.x - KEY_STEP) },
      ArrowRight: { x: percent(crop.x + KEY_STEP) },
      ArrowUp: { y: percent(crop.y - KEY_STEP) },
      ArrowDown: { y: percent(crop.y + KEY_STEP) },
    }[e.key];
    if (!d || disabled) return;
    e.preventDefault();
    set(d);
  };
  const measure = (img: HTMLImageElement) => {
    if (img.naturalWidth && img.naturalHeight)
      setSize({ url, w: img.naturalWidth, h: img.naturalHeight });
  };

  return (
    <div className="aud-picture">
      <div className="acc-row" role="radiogroup" aria-label="Kiểu khung ảnh">
        {(
          [
            ['normal', 'Normal', 'cả ảnh, thu gọn'],
            ['wide', 'Fit ngang', 'rộng bằng khung script'],
          ] as const
        ).map(([id, name, hint]) => (
          <label key={id} className="aud-fit">
            <input
              type="radio"
              name="audio-image-fit"
              checked={(id === 'wide') === wide}
              disabled={disabled}
              data-testid={`audio-fit-${id}`}
              onChange={() =>
                onChange(id === 'wide' ? { fit: 'wide', crop: image.crop } : { fit: undefined })
              }
            />
            <span>
              {name} <span className="acc-muted">({hint})</span>
            </span>
          </label>
        ))}
      </div>
      {wide ? (
        <>
          <div
            ref={box}
            className="aud-crop"
            tabIndex={disabled ? -1 : 0}
            role="group"
            aria-label="Khung ảnh Fit ngang: kéo để dời tâm, phím mũi tên để chỉnh"
            data-testid="audio-crop"
            style={{ aspectRatio: `${HALF_W} / ${Math.round(frameH)}` }}
            onPointerDown={drag}
            onKeyDown={key}
          >
            <img
              src={url}
              alt="Ảnh của bài nghe"
              draggable={false}
              data-testid="audio-image"
              style={cropCss(crop)}
              onLoad={(e) => measure(e.currentTarget)}
            />
          </div>
          <p className="acc-row">
            <label className="aud-zoom">
              Phóng
              <input
                type="range"
                min={1}
                max={CROP_ZOOM_MAX}
                step={0.05}
                value={crop.zoom}
                disabled={disabled}
                data-testid="audio-crop-zoom"
                onChange={(e) => set({ zoom: zoomIn(Number(e.target.value)) })}
              />
              <span className="aud-time">{Math.round(crop.zoom * 100)} %</span>
            </label>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={disabled || !image.crop}
              data-testid="audio-crop-reset"
              onClick={() => onChange({ fit: 'wide', crop: undefined })}
            >
              Đặt lại
            </button>
          </p>
          <p className="acc-muted">
            Kéo ảnh để dời tâm; bấm vào ảnh rồi cuộn chuột để phóng. Ảnh gốc giữ nguyên.
          </p>
        </>
      ) : (
        <img className="aud-image" src={url} alt="Ảnh của bài nghe" data-testid="audio-image" />
      )}
    </div>
  );
}
