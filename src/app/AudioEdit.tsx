// Màn sửa một mục Audio (SPEC §11.7, §11.8): phần riêng của Audio trong khung sửa chung (`DraftEdit`).
import { audioQuestionError } from '../core/audioKit';
import type { AudioDraftView, LibApi } from '../core/serverLib';
import { audioDraft, draftData, type AudioDraft } from './audioDraft';
import { AudioEditor } from './AudioEditor';
import { AudioPreview } from './AudioPreview';
import { DraftEdit, type DraftKind } from './DraftEdit';

const AUDIO: DraftKind<AudioDraftView, AudioDraft> = {
  live: (lib, id) => lib.audio(id),
  draft: (v) => ({ ...audioDraft(v), file: v.file }),
  body: (d) => ({ file: d.file, data: draftData(d) }),
  missing: (d) => {
    const bad = d.quiz.findIndex((q) => audioQuestionError(q));
    return bad < 0
      ? null
      : { title: `Câu ${bad + 1} chưa đủ`, error: audioQuestionError(d.quiz[bad])! };
  },
  Editor: AudioEditor,
  Preview: AudioPreview,
  headed: true,
};

export function AudioEdit({ lib, id }: { lib: LibApi; id: string }) {
  return <DraftEdit kind={AUDIO} lib={lib} id={id} />;
}
