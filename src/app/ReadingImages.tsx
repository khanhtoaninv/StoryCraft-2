// Khung "Chèn ảnh" của bài đọc (SPEC §11.7, màn "2. Trình bày"): lấy ảnh từ tệp, Thư viện hoặc AI theo mô tả. Chỉnh ảnh làm
// ngay trên ảnh trong ô soạn (`ReadingPictureEdit.tsx`).
import { useRef, useState } from 'react';
import { blockText, stripReading, type Picture } from '../core/readingKit';
import { toast } from '../ui/overlay';
import { ACCEPT } from './libUpload';
import { Running } from './partsEdit';
import { sizeOf } from './readingDom';
import { ReadingImagePick } from './ReadingImagePick';
import type { ReadingStep } from './readingDraft';

/** Ảnh đã tải lên, chờ chèn vào bài. */
export type NewPicture = Pick<Picture, 'file' | 'w' | 'h'>;

export function ReadingImages({
  lib,
  id,
  draft,
  service,
  ready,
  put,
  at,
  onFile,
  onMade,
  onClose,
}: ReadingStep & {
  /** Số đoạn đứng trước ảnh đang chèn. */
  at: number;
  /** Chèn một tệp ảnh. */
  onFile: (f: File) => void;
  /** Chèn ảnh đã tải lên. */
  onMade: (x: NewPicture) => void;
  onClose: () => void;
}) {
  const { busy, call, cancel } = service;
  const idle = busy === null;
  const [picking, setPicking] = useState(false);
  const [description, setDescription] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const draw = () => {
    const text = description.trim();
    if (!text) return toast('Gõ mô tả ảnh trước.', 'warn');
    call(
      'picture',
      async (signal) => {
        const blob = await lib.readingPicture(id, text, signal);
        const file = new File([blob], 'minh-hoa.webp', { type: 'image/webp' });
        const size = await sizeOf(file);
        return { file: await put(file), ...size };
      },
      onMade,
    );
  };
  const place = () => {
    if (at <= 0) return 'Đầu bài';
    const b = draft.blocks[Math.min(at, draft.blocks.length) - 1];
    const text = b ? stripReading(blockText(b)).trim() : '';
    return `Sau đoạn ${at}: “${text.length > 40 ? `${text.slice(0, 40)}…` : text}”`;
  };

  return (
    <div className="rd-add" role="group" aria-label="Chèn ảnh" data-testid="reading-picture-new">
      <p className="acc-row">
        <span>Chèn ảnh · {place()}</span>
        <span className="aud-grow" />
        <button type="button" className="ui-btn ui-btn--line" onClick={onClose}>
          Hủy
        </button>
      </p>
      <p className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle}
          data-testid="reading-picture-upload"
          onClick={() => input.current?.click()}
        >
          Tải ảnh lên
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle}
          data-testid="reading-picture-library"
          onClick={() => setPicking(true)}
        >
          Thư viện
        </button>
      </p>
      <p className="acc-row">
        <input
          className="ui-input rd-grow"
          aria-label="Mô tả ảnh cho AI"
          placeholder="Mô tả ảnh cần tạo"
          maxLength={500}
          value={description}
          data-testid="reading-picture-description"
          data-own-undo
          onChange={(e) => setDescription(e.target.value)}
        />
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle || !ready || !description.trim()}
          data-testid="reading-picture-draw"
          onClick={draw}
        >
          AI tạo ảnh
        </button>
        {busy === 'picture' && <Running tid="reading" text="Đang tạo ảnh…" onCancel={cancel} />}
      </p>
      <input
        ref={input}
        type="file"
        hidden
        accept={ACCEPT.image}
        data-testid="reading-picture-file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) onFile(f);
        }}
      />
      {picking && (
        <ReadingImagePick
          lib={lib}
          onClose={() => setPicking(false)}
          onPick={(f) => {
            setPicking(false);
            onFile(f);
          }}
        />
      )}
    </div>
  );
}
