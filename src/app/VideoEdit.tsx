// Màn sửa một mục Video (SPEC §11.7, §11.8): phần riêng của Video trong khung sửa chung (`DraftEdit`). Giữ bố
// cục hai cột của app (quy tắc riêng: không sửa trên khung "Xem thử").
import { audioQuestionError } from '../core/audioKit';
import type { LibApi, VideoDraftView } from '../core/serverLib';
import { cueGroups } from '../core/videoKit';
import { DraftEdit, type DraftKind } from './DraftEdit';
import { videoData, videoDraft, type VideoDraft } from './videoDraft';
import { VideoEditor } from './VideoEditor';
import { VideoPreview } from './VideoPreview';

/** Tên của câu theo chỗ đang hiện trên màn: số trong thẻ mốc, trong danh sách chưa có mốc, hoặc trong quiz. */
function nameOf(d: VideoDraft, id: string) {
  if (d.quizMode === 'cue') {
    for (const g of cueGroups(d)) {
      const k = g.questions.findIndex((q) => q.id === id);
      if (k >= 0) return `Mốc ${g.no}, câu ${k + 1}`;
    }
    const loose = d.quiz.filter((q) => !d.cues.some((c) => c.id === q.cue));
    return `Câu ${loose.findIndex((q) => q.id === id) + 1} chưa chọn mốc`;
  }
  return `Câu ${d.quiz.findIndex((q) => q.id === id) + 1}`;
}

const VIDEO: DraftKind<VideoDraftView, VideoDraft> = {
  live: (lib, id) => lib.video(id),
  draft: videoDraft,
  body: (d) => ({ file: d.file, data: videoData(d) }),
  missing: (d) => {
    if (!d.file)
      return { title: 'Chưa có video', error: 'Tải video lên rồi mới áp dụng được bài.' };
    const bad = d.quiz.find((q) => audioQuestionError(q));
    return bad ? { title: `${nameOf(d, bad.id)} chưa đủ`, error: audioQuestionError(bad)! } : null;
  },
  noPreview: (d) => (d.file ? null : 'Tải video lên để dạy thử'),
  Editor: VideoEditor,
  Preview: VideoPreview,
  headed: true,
};

export function VideoEdit({ lib, id }: { lib: LibApi; id: string }) {
  return <DraftEdit kind={VIDEO} lib={lib} id={id} />;
}
