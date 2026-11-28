// Ảnh minh họa của bài đọc (SPEC §11.7, bước 3): mỗi ảnh một hàng riêng giữa hai đoạn. Chèn từ tệp, Thư viện hoặc AI
// theo mô tả; đổi cỡ, chú thích, chuyển lên xuống, gỡ (hỏi).
import { useRef, useState } from 'react';
import { newId } from '../core/ids';
import {
  blockText,
  CAPTION_MAX,
  IMAGES_MAX,
  PICTURE_SIZE,
  picturesInOrder,
  shiftPicture,
  stripReading,
  type Picture,
  type PictureSize,
} from '../core/readingKit';
import { IconButton } from '../ui/IconButton';
import { toast } from '../ui/overlay';
import { ACCEPT, kindOfFile } from './libUpload';
import { ask, Running } from './partsEdit';
import { guard } from './resourceActions';
import { ReadingImagePick } from './ReadingImagePick';
import type { ReadingStep } from './readingDraft';

async function sizeOf(file: File): Promise<{ w: number; h: number }> {
  try {
    const bitmap = await createImageBitmap(file);
    const size = { w: bitmap.width, h: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    throw new Error('Không đọc được ảnh này.');
  }
}

export function ReadingImages({
  lib,
  id,
  draft,
  setDraft,
  service,
  ready,
  fileUrl,
  put,
  at,
  onDone,
}: ReadingStep & {
  /** Số đoạn đứng trước ảnh đang chèn; null: không chèn. */
  at: number | null;
  onDone: () => void;
}) {
  const { busy, setBusy, call, cancel } = service;
  const idle = busy === null;
  const [picking, setPicking] = useState(false);
  const [description, setDescription] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const images = picturesInOrder(draft.images);

  const insert = (after: number, file: Picture['file'], size: { w: number; h: number }) => {
    setDraft((d) =>
      d.images.length >= IMAGES_MAX
        ? d
        : {
            ...d,
            images: picturesInOrder([
              ...d.images,
              { id: newId('p'), file, ...size, size: 'm', after },
            ]),
          },
    );
    setDescription('');
    onDone();
  };
  const upload = (f: File) =>
    void guard(async () => {
      if (at === null) return;
      if (kindOfFile(f) !== 'image') throw new Error('Chỉ nhận ảnh PNG, JPG, GIF, WebP.');
      setBusy('file');
      try {
        const size = await sizeOf(f);
        insert(at, await put(f), size);
      } finally {
        setBusy(null);
      }
    });
  const draw = () => {
    if (at === null) return;
    const text = description.trim();
    if (!text) return toast('Gõ mô tả ảnh trước.', 'warn');
    call(
      'picture',
      async (signal) => {
        const blob = await lib.readingPicture(id, text, signal);
        const file = new File([blob], 'minh-hoa.webp', { type: 'image/webp' });
        const size = await sizeOf(file);
        return { file: await put(file), size };
      },
      (r) => insert(at, r.file, r.size),
    );
  };
  const patch = (pid: string, v: Partial<Picture>) =>
    setDraft((d) => ({ ...d, images: d.images.map((x) => (x.id === pid ? { ...x, ...v } : x)) }));
  const move = (pid: string, step: -1 | 1) =>
    setDraft((d) => ({ ...d, images: shiftPicture(d.images, pid, step, d.blocks.length) }));
  const remove = async (pid: string) => {
    if (await ask('Gỡ ảnh minh họa?', 'Ảnh và chú thích của ảnh bị gỡ khỏi bài.', 'Gỡ'))
      setDraft((d) => ({ ...d, images: d.images.filter((x) => x.id !== pid) }));
  };
  const place = (after: number) => {
    if (after <= 0) return 'Đầu bài';
    const b = draft.blocks[Math.min(after, draft.blocks.length) - 1];
    const text = b ? stripReading(blockText(b)).trim() : '';
    return `Sau đoạn ${after}: “${text.length > 40 ? `${text.slice(0, 40)}…` : text}”`;
  };

  if (at === null && !images.length) return null;
  return (
    <div className="rd-images" role="group" aria-label="Ảnh minh họa" data-testid="reading-images">
      <b>
        Ảnh minh họa ({images.length} / {IMAGES_MAX})
      </b>
      {at !== null && (
        <div className="rd-add" data-testid="reading-picture-new">
          <p className="acc-row">
            <span>Chèn ảnh · {place(at)}</span>
            <span className="aud-grow" />
            <button type="button" className="ui-btn ui-btn--line" onClick={onDone}>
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
              if (f) upload(f);
            }}
          />
        </div>
      )}
      <ol className="rd-pictures">
        {images.map((p, i) => (
          <li key={p.id} data-testid="reading-picture">
            <img src={fileUrl(p.file)} alt={p.caption ?? `Ảnh minh họa ${i + 1}`} />
            <div>
              <p className="acc-row">
                <span className="acc-muted" data-testid="reading-picture-place">
                  {place(p.after)}
                </span>
                <span className="aud-grow" />
                <IconButton
                  icon="up"
                  label={`Chuyển ảnh ${i + 1} lên`}
                  disabled={i === 0 && p.after === 0}
                  onClick={() => move(p.id, -1)}
                />
                <IconButton
                  icon="down"
                  label={`Chuyển ảnh ${i + 1} xuống`}
                  disabled={i === images.length - 1 && p.after >= draft.blocks.length}
                  onClick={() => move(p.id, 1)}
                />
                <IconButton
                  icon="trash"
                  label={`Gỡ ảnh ${i + 1}`}
                  onClick={() => void remove(p.id)}
                />
              </p>
              <p className="acc-row">
                <select
                  className="ui-input rd-size"
                  aria-label={`Cỡ ảnh ${i + 1}`}
                  value={p.size}
                  data-testid="reading-picture-size"
                  onChange={(e) => patch(p.id, { size: e.target.value as PictureSize })}
                >
                  {Object.entries(PICTURE_SIZE).map(([v, name]) => (
                    <option key={v} value={v}>
                      {name}
                    </option>
                  ))}
                </select>
                <input
                  className="ui-input rd-grow"
                  aria-label={`Chú thích ảnh ${i + 1}`}
                  placeholder="Chú thích (không bắt buộc)"
                  maxLength={CAPTION_MAX}
                  value={p.caption ?? ''}
                  data-testid="reading-picture-caption"
                  onChange={(e) => patch(p.id, { caption: e.target.value })}
                />
              </p>
            </div>
          </li>
        ))}
      </ol>
      {picking && at !== null && (
        <ReadingImagePick
          lib={lib}
          onClose={() => setPicking(false)}
          onPick={(f) => {
            setPicking(false);
            upload(f);
          }}
        />
      )}
    </div>
  );
}
