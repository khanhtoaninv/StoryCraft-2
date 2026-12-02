// Khung tương tác của một mục Map tour (SPEC §11.7 "Map tour"): "Dạy", xem trước, mở từ buổi và Giáo trình đều vào
// đây (`#/mt/<mục>`). App dựng course tạm trong bộ nhớ (không lưu) rồi chạy bằng trình dạy.
import { readingFileUrl, type LibApi } from '../core/serverLib';
import { mapTourCourse } from '../lecture/frame/mapTourFrame';
import { DEFAULT_THEME } from '../lecture/theme';
import { InteractivePlay } from './InteractivePlay';
import { mapStyleUrl } from './imageSources';
import { systemTheme } from './systemTheme';

/** Course tạm của bản đang dùng (dạy, màn xem). */
export async function buildMapTour(lib: LibApi, id: string) {
  const v = await lib.mapTour(id);
  const [mapUrl, theme] = await Promise.all([mapStyleUrl(), systemTheme()]);
  return mapTourCourse(
    {
      id: v.id,
      title: v.title,
      fileUrl: (f) => readingFileUrl(v.id, f.hash),
      mapUrl,
      data: v.data,
    },
    theme ?? DEFAULT_THEME,
  );
}

export function MapTourPlay(props: { id: string; embedded?: boolean; onExit?: () => void }) {
  return <InteractivePlay {...props} frame="maptour" name="Map tour" build={buildMapTour} />;
}
