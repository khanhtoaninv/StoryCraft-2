// Token `caption.*` của phụ đề CC trên video (SPEC §7.2, §12.4). Mặc định: chữ trắng, viền và bóng đen, nền chữ
// đang đọc màu vàng (chữ trên nền vàng giữ trắng viền đen).
import type { Theme } from '../../core/types';

export function captionOf(theme: Theme) {
  const c = theme.tokens.caption ?? {};
  return { text: c.text ?? '#FFFFFF', edge: c.edge ?? '#000000', mark: c.mark ?? '#FFD400' };
}
