// Bảng chọn mẫu Block (SPEC §2.9): mỗi mẫu có hình thu nhỏ vẽ bố cục để chọn cho đúng.
import { useEffect, useRef, type DragEvent } from 'react';
import type { Template } from '../core/types';
import { IconButton } from '../ui/IconButton';
import { BLOCK_TEMPLATES, type BlockTemplate } from './commands';

/** Các ô của hình thu nhỏ trong khung 44 × 30: [x, y, rộng, cao, loại]. */
type Cell = [number, number, number, number, ('img' | 'text')?];
const THUMBS: Record<BlockTemplate, Cell[]> = {
  empty: [],
  col1: [[4, 4, 36, 22]],
  col2: [
    [4, 4, 17, 22],
    [23, 4, 17, 22],
  ],
  col3: [
    [4, 4, 10.6, 22],
    [16.7, 4, 10.6, 22],
    [29.4, 4, 10.6, 22],
  ],
  row2: [
    [4, 4, 17, 22],
    [23, 4, 17, 22],
  ],
  imageText: [
    [4, 4, 12, 22, 'img'],
    [18, 6, 20, 4, 'text'],
    [18, 13, 22, 2.5, 'text'],
    [18, 18, 16, 2.5, 'text'],
  ],
  grid2: [
    [4, 4, 17, 10],
    [23, 4, 17, 10],
    [4, 16, 17, 10],
    [23, 16, 17, 10],
  ],
  grid3: [
    [4, 4, 10.6, 10],
    [16.7, 4, 10.6, 10],
    [29.4, 4, 10.6, 10],
    [4, 16, 10.6, 10],
    [16.7, 16, 10.6, 10],
    [29.4, 16, 10.6, 10],
  ],
  list: [
    [4, 5, 36, 4, 'text'],
    [4, 13, 36, 4, 'text'],
    [4, 21, 36, 4, 'text'],
  ],
};
/** Mẫu theo hàng: vẽ thêm khung hàng bao quanh các ô. */
const ROW_FRAME: Partial<Record<BlockTemplate, boolean>> = { row2: true, imageText: true };

function Thumb({ id }: { id: BlockTemplate }) {
  return (
    <svg className="bp-thumb" viewBox="0 0 44 30" aria-hidden="true">
      <rect className="bp-thumb__frame" x="1" y="1" width="42" height="28" rx="2" />
      {ROW_FRAME[id] && <rect className="bp-thumb__row" x="2.5" y="2.5" width="39" height="25" />}
      {THUMBS[id].map(([x, y, w, h, kind], i) => (
        <rect
          key={i}
          className={`bp-thumb__cell${kind ? ` bp-thumb__cell--${kind}` : ''}`}
          x={x}
          y={y}
          width={w}
          height={h}
          rx={kind === 'text' ? 1 : 1.5}
        />
      ))}
    </svg>
  );
}

export function BlockPicker({
  mine,
  dragMime,
  onPick,
  onPickMine,
  onDeleteMine,
  onClose,
}: {
  /** Mẫu của tôi (Block người dùng đã lưu). */
  mine: Template[];
  dragMime: string;
  onPick: (id: BlockTemplate) => void;
  onPickMine: (id: string) => void;
  onDeleteMine: (id: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Giữ onClose trong ref để đăng ký phím một lần: nếu đăng ký lại mỗi lần vẽ, phím Esc có thể làm
  // giao diện vẽ lại ngay trong lúc đang phát sự kiện và mất lượt xử lý của bảng này.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const close = (e: Event) => !ref.current?.contains(e.target as Node) && closeRef.current();
    const key = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', key);
    };
  }, []);
  const drag = (value: string) => ({
    draggable: true,
    onDragStart: (e: DragEvent) => {
      e.dataTransfer.setData(dragMime, value);
      e.dataTransfer.effectAllowed = 'copy';
    },
    onDragEnd: onClose,
  });
  return (
    <div
      className="ui-pop bp"
      role="menu"
      aria-label="Mẫu Block"
      ref={ref}
      data-testid="block-picker"
    >
      <div className="bp-grid">
        {BLOCK_TEMPLATES.map((t) => (
          <button
            key={t.id}
            type="button"
            role="menuitem"
            className="bp-item"
            aria-label={t.label}
            title={`${t.label} (bấm để chèn giữa khung, hoặc kéo vào khung)`}
            data-tpl={t.id}
            {...drag(`block:${t.id}`)}
            onClick={() => {
              onClose();
              onPick(t.id);
            }}
          >
            <Thumb id={t.id} />
            <span className="bp-item__name">{t.label}</span>
          </button>
        ))}
      </div>
      <div className="bp-mine">
        <b className="bp-mine__title">Mẫu của tôi</b>
        {mine.length === 0 && (
          <p className="empty">Chưa có. Chọn một Block rồi bấm "Lưu vào Mẫu của tôi" ở Panel.</p>
        )}
        {mine.map((t) => (
          <div key={t.id} className="bp-mine__row">
            <button
              type="button"
              role="menuitem"
              className="ui-menu__item"
              aria-label={`Mẫu của tôi: ${t.name}`}
              {...drag(`template:${t.id}`)}
              onClick={() => {
                onClose();
                onPickMine(t.id);
              }}
            >
              {t.name}
            </button>
            <IconButton
              icon="trash"
              label={`Xóa mẫu: ${t.name}`}
              onClick={() => {
                onClose();
                onDeleteMine(t.id);
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
