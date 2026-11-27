// Khung tương tác của một mục Video (SPEC §11.7): "Dạy", xem trước, mở từ buổi và Giáo trình đều vào đây
// (`#/vd/<mục>`). App dựng course tạm trong bộ nhớ (không lưu) rồi chạy bằng trình dạy.
import { videoCourse } from '../lecture/frame/videoFrame';
import { DEFAULT_THEME } from '../lecture/theme';
import type { LibApi } from '../core/serverLib';
import { InteractivePlay } from './InteractivePlay';
import { systemTheme } from './systemTheme';

/** Tỉ lệ rộng / cao của video đọc từ phần đầu tệp; không đọc được thì bỏ qua (khung dùng 16:9). */
const ratioOf = (src: string) =>
  new Promise<number | undefined>((resolve) => {
    const el = document.createElement('video');
    const done = (v?: number) => {
      clearTimeout(timer);
      el.onloadedmetadata = el.onerror = null;
      el.removeAttribute('src');
      el.load();
      resolve(v);
    };
    const timer = setTimeout(() => done(), 8000);
    el.preload = 'metadata';
    el.onloadedmetadata = () => done(el.videoHeight ? el.videoWidth / el.videoHeight : undefined);
    el.onerror = () => done();
    el.src = src;
  });

async function build(lib: LibApi, id: string) {
  const v = await lib.video(id);
  return videoCourse(
    {
      id: v.id,
      title: v.title,
      videoUrl: v.video.url,
      coverUrl: v.imageUrl,
      ratio: await ratioOf(v.video.url),
      data: v.data,
    },
    (await systemTheme()) ?? DEFAULT_THEME,
  );
}

export function VideoPlay(props: { id: string; embedded?: boolean; onExit?: () => void }) {
  return <InteractivePlay {...props} frame="video" name="Video" build={build} />;
}
