// Phần DOM dùng chung của ô soạn bài đọc và ảnh minh họa trong ô (SPEC §11.7). Ô soạn là một vùng
// `contentEditable`: phần tử con là đoạn văn, xen các nút giữ chỗ ảnh (`data-pic`, không sửa chữ được).

export const isHolder = (n: Node): n is HTMLElement =>
  n instanceof HTMLElement && n.dataset.pic !== undefined;

/** Các đoạn văn của ô, bỏ nút giữ chỗ ảnh. */
export const blockNodes = (root: Node): ChildNode[] =>
  [...root.childNodes].filter((n) => !isHolder(n));

export interface DropSlot {
  /** Số đoạn đứng trước chỗ thả. */
  after: number;
  /** Thứ tự trong các ảnh cùng chỗ. */
  index: number;
  /** Vị trí vạch báo (tọa độ màn). */
  y: number;
}

/** Chỗ thả gần con trỏ nhất khi kéo ảnh `skip` giữa các đoạn. */
export function dropSlot(root: HTMLElement, y: number, skip: string): DropSlot {
  const kids = [...root.children].filter(
    (k): k is HTMLElement => k instanceof HTMLElement && k.dataset.pic !== skip,
  );
  const boxes = kids.map((k) => k.getBoundingClientRect());
  let n = 0;
  while (n < kids.length && boxes[n].top + boxes[n].height / 2 < y) n++;
  const after = kids.slice(0, n).filter((k) => !isHolder(k)).length;
  let index = 0;
  while (index < n && isHolder(kids[n - 1 - index])) index++;
  const line = n > 0 ? boxes[n - 1].bottom : (boxes[0]?.top ?? root.getBoundingClientRect().top);
  return { after, index, y: line };
}

/** Số đoạn bắt đầu phía trên điểm thả tệp: ảnh vào dưới đoạn đang ở dưới con trỏ. */
export const afterAt = (root: HTMLElement, y: number) =>
  blockNodes(root).filter((n) => n instanceof Element && n.getBoundingClientRect().top < y).length;

/** Kích thước gốc của một tệp ảnh. */
export async function sizeOf(file: Blob): Promise<{ w: number; h: number }> {
  try {
    const bitmap = await createImageBitmap(file);
    const size = { w: bitmap.width, h: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    throw new Error('Không đọc được ảnh này.');
  }
}
