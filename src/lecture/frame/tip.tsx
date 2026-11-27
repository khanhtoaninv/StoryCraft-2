// Tên của nút chỉ có icon trong khung tương tác (SPEC §11.7): hiện khi rê chuột, khi dùng bàn phím, hoặc khi
// nhấn giữ trên màn cảm ứng (không rê được). Nút đặt lớp `lt-tipped`, nhận `longPress` và chứa `<Tip>`.
import type { Theme } from '../../core/types';
import { colorOf, fontFamily } from '../theme';

export function Tip({ theme, u, text }: { theme: Theme; u: number; text: string }) {
  return (
    <span
      className="lt-tip"
      aria-hidden="true"
      style={{
        background: colorOf(theme, 'ink'),
        color: colorOf(theme, 'card'),
        fontFamily: fontFamily(theme.tokens.font.body),
        fontSize: 24 * u,
        padding: `${6 * u}px ${14 * u}px`,
        borderRadius: 999,
      }}
    >
      {text}
    </span>
  );
}
