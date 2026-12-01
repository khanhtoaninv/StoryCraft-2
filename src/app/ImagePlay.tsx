// Khung tương tác của một mục Hình ảnh (SPEC §11.7 "Ảnh tương tác"): "Dạy", xem trước, mở từ buổi và Giáo trình
// đều vào đây (`#/im/<mục>`). App dựng course tạm trong bộ nhớ (không lưu) rồi chạy bằng trình dạy.
import type { ImageInteractive } from '../core/imageKit';
import { readingFileUrl, type LibApi } from '../core/serverLib';
import { imageCourse } from '../lecture/frame/imageFrame';
import { DEFAULT_THEME } from '../lecture/theme';
import { InteractivePlay } from './InteractivePlay';
import { mapStyleUrl, ratioOfImage } from './imageSources';
import { systemTheme } from './systemTheme';

async function build(lib: LibApi, id: string) {
  const v = await lib.image(id);
  const [ratio, mapUrl, theme] = await Promise.all([
    ratioOfImage(v.image.url),
    mapStyleUrl(),
    systemTheme(),
  ]);
  return imageCourse(
    {
      id: v.id,
      title: v.title,
      imageUrl: v.image.url,
      ratio,
      fileUrl: (f) => readingFileUrl(v.id, f.hash),
      mapUrl,
      data: v.data as ImageInteractive,
    },
    theme ?? DEFAULT_THEME,
  );
}

export function ImagePlay(props: { id: string; embedded?: boolean; onExit?: () => void }) {
  return <InteractivePlay {...props} frame="image" name="Ảnh" build={build} />;
}
