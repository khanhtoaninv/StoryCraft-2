// Kéo thả đổi chỗ các dòng trong danh sách của Panel PDF (thay các nút Lên / Xuống).
import { useRef, useState, type DragEvent } from 'react';

/** Đổi chỗ phần tử `from` tới vị trí `to` của mảng (bản mới). */
export function arrayMove<T>(list: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length)
    return [...list];
  const next = [...list];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x!);
  return next;
}

/** Thuộc tính cho mỗi dòng: kéo dòng `i` thả lên dòng `j` thì gọi `onMove(i, j)`. */
export function useDragRows(onMove: (from: number, to: number) => void) {
  const from = useRef<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  return (i: number, enabled = true) =>
    !enabled
      ? {}
      : {
          draggable: true,
          'data-drag': '1',
          'data-over': over === i ? '1' : undefined,
          onDragStart: (e: DragEvent) => {
            from.current = i;
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', String(i));
          },
          onDragOver: (e: DragEvent) => {
            if (from.current === null) return;
            e.preventDefault();
            setOver(i);
          },
          onDragLeave: () => setOver((o) => (o === i ? null : o)),
          onDrop: (e: DragEvent) => {
            e.preventDefault();
            const f = from.current;
            from.current = null;
            setOver(null);
            if (f !== null && f !== i) onMove(f, i);
          },
          onDragEnd: () => {
            from.current = null;
            setOver(null);
          },
        };
}
