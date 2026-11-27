// Theme chung của trường (SPEC §7.6, chưa làm): bài giảng và tài nguyên tương tác dựng từ app ăn chung một
// theme do Admin chọn. Hiện trả theme mặc định; khi làm §7.6 chỉ đổi hàm này.
import type { Theme } from '../core/types';
import { BUILTIN_THEMES } from './theme';

export function schoolTheme(): Theme {
  return BUILTIN_THEMES[0];
}
