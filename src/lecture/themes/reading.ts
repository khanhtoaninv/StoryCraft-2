// Token `reading.*` của bài đọc Reading (SPEC §7.2, §11.7): nền câu đang đọc (vàng), nền câu dẫn chứng (xanh lá),
// chữ từ mới (xanh biển). Mặc định ở `reading.json`; theme ghi đè được.
import type { Theme } from '../../core/types';
import base from './reading.json';

export function readingColors(theme: Theme) {
  return { ...base, ...theme.tokens.reading };
}
