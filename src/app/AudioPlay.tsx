// Khung tương tác của một mục Audio (SPEC §11.7): "Dạy", xem trước, mở từ buổi và Giáo trình đều vào đây
// (`#/au/<mục>`). App dựng course tạm trong bộ nhớ (không lưu) rồi chạy bằng trình dạy.
import type { LibApi } from '../core/serverLib';
import { audioCourse } from '../lecture/frame/audioFrame';
import { DEFAULT_THEME } from '../lecture/theme';
import { InteractivePlay } from './InteractivePlay';
import { systemTheme } from './systemTheme';

/** Tỉ lệ rộng / cao của ảnh; không đọc được thì bỏ qua (khung dùng 4:3). */
export const ratioOf = (src: string) =>
  new Promise<number | undefined>((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve(img.naturalHeight ? img.naturalWidth / img.naturalHeight : undefined);
    img.onerror = () => resolve(undefined);
    img.src = src;
  });

/** Course tạm của bản đang dùng (dạy, xem trước, màn xem). */
export async function buildAudio(lib: LibApi, id: string) {
  const v = await lib.audio(id);
  return audioCourse(
    {
      id: v.id,
      title: v.title,
      audioUrl: v.audio.url,
      imageUrl: v.imageUrl,
      imageRatio: v.imageUrl ? await ratioOf(v.imageUrl) : undefined,
      data: v.data,
    },
    (await systemTheme()) ?? DEFAULT_THEME,
  );
}

export function AudioPlay(props: { id: string; embedded?: boolean; onExit?: () => void }) {
  return <InteractivePlay {...props} frame="audio" name="Audio" build={buildAudio} />;
}
