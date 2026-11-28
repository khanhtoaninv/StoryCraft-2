// Mục Ảnh ở màn sửa Audio (SPEC §11.7): chọn kiểu khung Normal / Fit ngang; ở Fit ngang xem trước đúng khung
// trình chiếu, kéo để dời tâm ảnh, phóng 100–250 %. Chỉ ghi tâm và độ phóng vào bản nháp; tệp ảnh giữ nguyên.
import { useRef, useState } from 'react';
import { CENTER_CROP, CROP_ZOOM_MAX, type AudioImage, type ImageCrop } from '../core/audioKit';
import { HALF_W, WIDE_H } from '../lecture/frame/audioFrame';
import { cropCss } from '../lecture/ObjectView';
import { useCropFrame, zoomIn } from './cropFrame';

export function AudioPicture({
  image,
  url,
  disabled,
  onChange,
}: {
  image: AudioImage;
  url: string;
  disabled?: boolean;
  onChange: (p: Pick<AudioImage, 'fit' | 'crop'>) => void;
}) {
  const wide = image.fit === 'wide';
  const crop = image.crop ?? CENTER_CROP;
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ url: string; w: number; h: number } | null>(null);
  const natural = size?.url === url ? size : null;
  const ratio = natural ? natural.w / natural.h : 4 / 3;
  const frameH = Math.min(HALF_W / ratio, WIDE_H);
  const set = (p: Partial<ImageCrop>) => onChange({ fit: 'wide', crop: { ...crop, ...p } });

  const frame = useCropFrame({
    box,
    natural,
    crop,
    disabled: !!disabled,
    onChange: (c) => onChange({ fit: 'wide', crop: c }),
  });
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
            onPointerDown={frame.onPointerDown}
            onKeyDown={frame.onArrow}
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
