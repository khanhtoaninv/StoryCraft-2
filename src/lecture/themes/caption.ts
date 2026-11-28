// Token `caption.*` của phụ đề CC trên video (SPEC §7.2, §12.4). Mặc định ở `caption.json`: chữ trắng, viền và bóng
// đen, nền chữ đang đọc màu vàng (chữ trên nền vàng giữ trắng viền đen).
import type { Theme } from '../../core/types';
import base from './caption.json';

export function captionOf(theme: Theme) {
  return { ...base, ...theme.tokens.caption };
}
