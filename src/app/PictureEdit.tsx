// Ảnh trên khung sửa (SPEC §11.8 "Khối dùng chung: ảnh trong khung"): bấm là chọn; nháy đúp (hoặc Enter khi đang
// chọn) vào chế độ chỉnh: kéo hoặc phím mũi tên để dời, lăn chuột hoặc phím + / − để phóng. Ngoài chế độ này kéo
// ảnh không dời. Một lần kéo, một đợt lăn là một bước hoàn tác.
import { useLayoutEffect, useRef, useState } from 'react';
import type { ImageCrop } from '../core/audioKit';
import type { FrameRect } from '../lecture/frame/types';
import { cropCss } from '../lecture/ObjectView';
import { useCropFrame, zoomIn } from './cropFrame';

/** Bước phóng của phím + / − và nút trên quick menu. */
export const ZOOM_STEP = 0.1;

export function PictureEdit({
  url,
  crop,
  rect,
  radius,
  selected,
  cropping,
  locked,
  onPick,
  onCrop,
  onChange,
}: {
  url: string;
  crop: ImageCrop;
  rect: FrameRect;
  radius: number;
  selected: boolean;
  /** Đang chỉnh ảnh. */
  cropping: boolean;
  locked: boolean;
  onPick: () => void;
  /** Vào chế độ chỉnh. */
  onCrop: () => void;
  onChange: (next: ImageCrop) => void;
}) {
  const box = useRef<HTMLButtonElement>(null);
  const [size, setSize] = useState<{ url: string; w: number; h: number } | null>(null);
  /** Ảnh đang kéo, chưa thả. */
  const [dragged, setDragged] = useState<ImageCrop | null>(null);
  const active = cropping && !locked;
  const frame = useCropFrame({
    box,
    natural: size?.url === url ? size : null,
    crop,
    disabled: !active,
    onChange,
    onEnd: { preview: setDragged, commit: onChange },
  });
  // Cuộn chuột và phím chỉ nhận khi khung ảnh đang được chọn; "Xong" thì tiêu điểm ở lại ảnh.
  const was = useRef(false);
  useLayoutEffect(() => {
    if (cropping || (was.current && selected)) box.current?.focus({ preventScroll: true });
    was.current = cropping;
  }, [cropping, selected]);
  return (
    <>
      <button
        ref={box}
        type="button"
        className="lt-btn lt-editpic"
        data-testid="edit-picture"
        data-on={selected ? '1' : undefined}
        data-crop={active ? '1' : undefined}
        aria-label={
          active
            ? 'Đang chỉnh ảnh: kéo hoặc phím mũi tên để dời, lăn chuột hoặc phím + − để phóng, Esc để xong'
            : 'Ảnh: bấm để chọn, nháy đúp để phóng và dời'
        }
        style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h, borderRadius: radius }}
        onClick={(e) => {
          if (active) return;
          // Enter / Space trên ảnh đang chọn: vào chế độ chỉnh.
          if (selected && e.detail === 0 && !locked) onCrop();
          else onPick();
        }}
        onDoubleClick={() => !locked && !active && onCrop()}
        onPointerDown={frame.onPointerDown}
        onKeyDown={(e) => {
          if (!active || frame.onArrow(e)) return;
          if (!['+', '=', '-'].includes(e.key) || e.ctrlKey || e.metaKey) return;
          e.preventDefault();
          const step = e.key === '-' ? -ZOOM_STEP : ZOOM_STEP;
          onChange({ ...crop, zoom: zoomIn(crop.zoom + step) });
        }}
      >
        <img
          src={url}
          alt="Ảnh của bài nghe"
          draggable={false}
          data-testid="audio-image"
          style={cropCss(dragged ?? crop)}
          onLoad={(e) => {
            const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
            if (w && h) setSize({ url, w, h });
          }}
        />
      </button>
      {active && (
        <span
          className="lt-edithintbar"
          data-testid="crop-hint"
          style={{ left: rect.x + 20, width: rect.w - 40, top: rect.y + rect.h - 72 }}
        >
          Kéo để dời, lăn chuột để phóng. Esc để xong.
        </span>
      )}
    </>
  );
}
