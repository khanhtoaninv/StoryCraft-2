// Kiểu và hàm dùng chung của màn sửa PDF (SPEC §11.7 "PDF"): ngữ cảnh truyền cho panel, tìm mục theo id.
import type { LibApi } from '../core/serverLib';
import type { PdfData, PdfMedia, PdfPage, PdfRegion, PdfView, Rect, SizeKey } from '../core/pdfKit';
import type { PdfFile } from './pdfRender';

export type Tool = 'select' | 'fill' | 'ring' | 'cover' | 'link' | 'paint' | 'view' | 'image';
export type Tab = 'ans' | 'view' | 'media' | 'pages';

export const TOOLS: { id: Tool; name: string; key: string; hint: string }[] = [
  {
    id: 'select',
    name: 'Chọn',
    key: 'V',
    hint: 'Bấm để chọn, kéo để dời; kéo trên chỗ trống để chọn nhiều.',
  },
  {
    id: 'fill',
    name: 'Điền',
    key: 'F',
    hint: 'Bấm chỗ trống hoặc kéo khung, rồi gõ đáp án (Enter / Tab sang ô kế).',
  },
  {
    id: 'ring',
    name: 'Đánh dấu',
    key: 'R',
    hint: 'Bấm một từ hoặc kéo khung quanh đáp án đúng (khoanh, ✓, gạch chân).',
  },
  {
    id: 'cover',
    name: 'Che',
    key: 'C',
    hint: 'Bấm một dòng hoặc kéo khung phủ che; khi dạy bấm hoặc Space để mở ra.',
  },
  { id: 'link', name: 'Nối', key: 'N', hint: 'Kéo từ điểm đầu tới điểm cuối của đường nối.' },
  {
    id: 'paint',
    name: 'Tô màu',
    key: 'T',
    hint: 'Kéo khung để tô; màu đổi ở thanh nhanh. Tô bằng nhân nên vẫn thấy chữ bên dưới.',
  },
  {
    id: 'view',
    name: 'Vùng nhìn',
    key: 'W',
    hint: 'Kéo khung hoặc bấm một đoạn chữ để tạo vùng nhìn (khi dạy bấm Phóng để phóng vùng).',
  },
  {
    id: 'image',
    name: 'Ảnh',
    key: 'H',
    hint: 'Kéo khung hotspot: khi dạy bấm vào thì phóng to ảnh.',
  },
];

export type Item =
  { kind: 'view'; v: PdfView } | { kind: 'region'; v: PdfRegion } | { kind: 'media'; v: PdfMedia };

export const itemsOf = (p: PdfPage): Item[] => [
  ...p.views.map((v) => ({ kind: 'view' as const, v })),
  ...p.regions.map((v) => ({ kind: 'region' as const, v })),
  ...p.media.map((v) => ({ kind: 'media' as const, v })),
];
export const findItem = (p: PdfPage, id: string): Item | undefined =>
  itemsOf(p).find((i) => i.v.id === id);

/** Áp một hàm lên mục có `id` (theo loại), trả trang mới. */
export type Flagged = Rect & { id: string; lock?: boolean; hide?: boolean };
export function mapItem(p: PdfPage, id: string, f: <T extends Flagged>(x: T) => T): PdfPage {
  return {
    ...p,
    views: p.views.map((x) => (x.id === id ? f(x) : x)),
    regions: p.regions.map((x) => (x.id === id ? f(x) : x)),
    media: p.media.map((x) => (x.id === id ? f(x) : x)),
  };
}

export interface EditCtx {
  lib: LibApi;
  itemId: string;
  file: PdfFile;
  data: PdfData;
  pi: number;
  page: PdfPage;
  setPi: (i: number) => void;
  sel: string[];
  setSel: (ids: string[]) => void;
  tab: Tab;
  setTab: (t: Tab) => void;
  editing: string | null;
  setEditing: (id: string | null) => void;
  /** Mọi thay đổi dữ liệu đi qua đây (Hoàn tác lấy lại được). */
  change: (f: (d: PdfData) => PdfData) => void;
  upPage: (f: (p: PdfPage) => PdfPage, at?: number) => void;
  remove: (ids: string[]) => void;
  size: SizeKey;
  /** Tìm chỗ trống / bảng khối chữ cho trang đang sửa. */
  blocks: Rect[];
}
