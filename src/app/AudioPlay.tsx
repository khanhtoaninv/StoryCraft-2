// Khung tương tác của một mục Audio (SPEC §11.7): "Dạy", xem trước, mở từ buổi và Giáo trình đều vào đây
// (`#/au/<mục>`). App dựng course tạm trong bộ nhớ (không lưu) rồi chạy bằng trình dạy.
import type { LibApi } from '../core/serverLib';
import { audioCourse } from '../lecture/frame/audioFrame';
import { DEFAULT_THEME } from '../lecture/theme';
import { InteractivePlay } from './InteractivePlay';
import { systemTheme } from './systemTheme';

/** Course tạm của bản đang dùng (dạy, xem trước, màn xem). */
export async function buildAudio(lib: LibApi, id: string) {
  const v = await lib.audio(id);
  return audioCourse(
    {
      id: v.id,
      title: v.title,
      audioUrl: v.audio.url,
      imageUrl: v.imageUrl,
      data: v.data,
    },
    (await systemTheme()) ?? DEFAULT_THEME,
  );
}

export function AudioPlay(props: { id: string; embedded?: boolean; onExit?: () => void }) {
  return <InteractivePlay {...props} frame="audio" name="Audio" build={buildAudio} />;
}
