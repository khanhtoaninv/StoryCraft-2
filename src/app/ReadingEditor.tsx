// Màn sửa Reading (SPEC §11.7): bốn thẻ bước "1 Bài đọc · 2 Âm · 3 Trình bày, từ mới · 4 Quiz". Mọi thay đổi nằm
// trong bản nháp của màn sửa, một nút "Lưu" ghi tất cả; AI chỉ chạy khi bấm.
import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { hasBody } from '../core/readingKit';
import type { LibApi, ReadingView } from '../core/serverLib';
import { TTS_DEFAULT_VOICE } from '../core/tts';
import { useAccount } from './accountState';
import { wantsSource } from './editEntry';
import { Card } from './OpsKit';
import { useService } from './partsEdit';
import { ReadingAudioStep } from './ReadingAudioStep';
import {
  putFile,
  urlOf,
  type ReadingDraft,
  type ReadingJob,
  type ReadingStep,
} from './readingDraft';
import { ReadingQuizStep } from './ReadingQuizStep';
import { ReadingSourceStep, type Rewrite } from './ReadingSourceStep';
import { ReadingTextStep } from './ReadingTextStep';
import './reading-edit.css';

const STEPS = ['1 Bài đọc', '2 Âm', '3 Trình bày, từ mới', '4 Quiz'];
/** Bước và bản chuyển cấp đang chờ của từng mục: giữ qua lần dựng lại màn sau khi Lưu. */
const kept = new Map<string, { step: number; rewrite: Rewrite | null }>();

export function ReadingEditor({
  lib,
  id,
  view,
  draft,
  setDraft,
  locked,
}: {
  lib: LibApi;
  id: string;
  view: ReadingView;
  draft: ReadingDraft;
  setDraft: Dispatch<SetStateAction<ReadingDraft>>;
  locked: boolean;
}) {
  const account = useAccount();
  const user = account.status === 'in' ? account.me.user.id : '';
  const service = useService<ReadingJob>(user);
  const [step, setStep] = useState(() => (wantsSource(id) ? 0 : (kept.get(id)?.step ?? 0)));
  const [voice, setVoice] = useState<string>(TTS_DEFAULT_VOICE);
  /** Bản chuyển cấp đang chờ xác nhận (không lưu). */
  const [rewrite, setRewrite] = useState<Rewrite | null>(() => kept.get(id)?.rewrite ?? null);
  useEffect(() => {
    kept.set(id, { step, rewrite });
  }, [id, step, rewrite]);
  /** Đường xem trước của tệp vừa tải lên trong lần mở này. */
  const [urls] = useState(() => new Map<string, string>());
  const ready = !!view.services?.ready;
  const body = hasBody(draft.blocks);
  const shared: ReadingStep = {
    lib,
    id,
    draft,
    setDraft,
    service,
    ready,
    locked,
    fileUrl: urlOf(id, urls),
    put: putFile(lib, urls),
    voice,
    setVoice,
  };
  const at = body ? step : 0;
  return (
    <Card title="Bài đọc, âm, từ mới, quiz" testId="reading-editor" className="aud-editor">
      <nav className="rd-steps" aria-label="Các bước soạn">
        {STEPS.map((name, i) => (
          <button
            key={name}
            type="button"
            className="rd-step"
            aria-current={at === i ? 'step' : undefined}
            disabled={i > 0 && !body}
            title={i > 0 && !body ? 'Cần có bài đọc' : undefined}
            data-testid={`reading-step-${i + 1}`}
            onClick={() => setStep(i)}
          >
            {name}
          </button>
        ))}
      </nav>
      {view.services && !ready && (
        <p className="acc-muted" data-testid="reading-no-key">
          Admin chưa nhập khóa dịch vụ nên chưa dùng được các nút tạo bằng AI.
        </p>
      )}
      {at === 0 && <ReadingSourceStep {...shared} rewrite={rewrite} setRewrite={setRewrite} />}
      {at === 1 && <ReadingAudioStep {...shared} />}
      {at === 2 && <ReadingTextStep {...shared} />}
      {at === 3 && <ReadingQuizStep {...shared} />}
    </Card>
  );
}
