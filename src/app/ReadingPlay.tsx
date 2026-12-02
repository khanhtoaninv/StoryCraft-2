// Khung tương tác của một mục Reading (SPEC §11.7): "Dạy", xem trước, mở từ buổi và Giáo trình đều vào đây
// (`#/rd/<mục>`). App dựng course tạm trong bộ nhớ (không lưu) rồi chạy bằng trình dạy.
import { readingFileUrl, type LibApi } from '../core/serverLib';
import { readingCourse } from '../lecture/frame/readingFrame';
import { DEFAULT_THEME } from '../lecture/theme';
import { InteractivePlay } from './InteractivePlay';
import { systemTheme } from './systemTheme';

/** Course tạm của bản đang dùng (dạy, màn xem). */
export async function buildReading(lib: LibApi, id: string) {
  const v = await lib.reading(id);
  return readingCourse(
    {
      id: v.id,
      title: v.title,
      data: v.data,
      fileUrl: (f) => readingFileUrl(id, f.hash),
    },
    (await systemTheme()) ?? DEFAULT_THEME,
  );
}

export function ReadingPlay(props: { id: string; embedded?: boolean; onExit?: () => void }) {
  return <InteractivePlay {...props} frame="reading" name="Reading" build={buildReading} />;
}
