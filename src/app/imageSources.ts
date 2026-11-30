// Thứ cần đọc trước khi vẽ ảnh tương tác (SPEC §11.7): tỉ lệ ảnh và nguồn bản đồ do Admin đặt.
import { api } from '../core/apiClient';

/** Tỉ lệ rộng / cao của ảnh; không đọc được thì bỏ qua (khung dùng 4:3). */
export const ratioOfImage = (src: string) =>
  new Promise<number | undefined>((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve(img.naturalHeight ? img.naturalWidth / img.naturalHeight : undefined);
    img.onerror = () => resolve(undefined);
    img.src = src;
  });

/** Địa chỉ kiểu bản đồ đang đặt ở Cài đặt › Bản đồ; null (cả khi không đọc được) = nguồn mặc định. */
export async function mapStyleUrl(): Promise<string | null> {
  const r = await api<{ url: string | null }>('GET', '/map');
  return r.ok ? r.data.url : null;
}
