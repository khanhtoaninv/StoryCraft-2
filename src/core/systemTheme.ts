// Theme chung của hệ thống (SPEC §7.6): "theme chung + bản sao theme của bài → theme để vẽ". Màu, phông, hình
// khối theo theme chung. Cỡ chữ: bài mới (thang `type`) theo theme chung; dữ liệu bài cũ (chưa có `type`, dùng
// S / M / L / XL) giữ cỡ cũ. Chỉnh riêng nằm ở đối tượng nên không bị đụng. Hàm thuần.
import type { Course, Theme } from './types';

export function renderTheme(system: Theme, own: Theme | undefined): Theme {
  const out = structuredClone(system);
  if (own?.tokens && !own.tokens.type) {
    delete out.tokens.type;
    if (own.tokens.text) out.tokens.text = structuredClone(own.tokens.text);
  }
  return out;
}

/** Bài để vẽ và xuất: bản sao theme được thay bằng theme để vẽ; không có theme chung thì giữ nguyên bài. */
export function withSystemTheme<T extends Course>(course: T, system: Theme | null): T {
  if (!system) return course;
  const theme = renderTheme(system, course.theme);
  return JSON.stringify(theme) === JSON.stringify(course.theme) ? course : { ...course, theme };
}
