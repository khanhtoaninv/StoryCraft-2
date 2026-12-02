// Màn sửa Reading (SPEC §11.7, §11.8): ba màn "1. Bài đọc · 2. Trình bày · 3. In / PDF" chọn ở menu giữa thanh đầu
// (thanh đầu do màn sửa chung vẽ). Màn 1 giữ các việc soạn bài như cũ; màn 2 là khung dạy sửa tại chỗ với panel ba
// thẻ (Âm thanh, Từ mới, Quiz); màn 3 là các trang in. Mọi thay đổi nằm trong bản đang sửa, tự lưu; AI chỉ chạy
// khi bấm.
import { useState, type Dispatch, type SetStateAction } from 'react';
import type { LibApi, ReadingView } from '../core/serverLib';
import { TTS_DEFAULT_VOICE } from '../core/tts';
import { useAccount } from './accountState';
import { useService } from './partsEdit';
import { ReadingPresent } from './ReadingPresent';
import { ReadingPrint } from './ReadingPrint';
import {
  putFile,
  urlOf,
  type ReadingDraft,
  type ReadingJob,
  type ReadingStep,
} from './readingDraft';
import { ReadingSourceStep, type Preview } from './ReadingSourceStep';
import './reading-edit.css';

/** Màn của bài đọc (menu giữa thanh đầu). */
export type ReadingScreen = 'read' | 'pres' | 'print';

export function ReadingEditor({
  lib,
  id,
  view,
  title,
  draft,
  setDraft,
  locked,
  listening,
  seal,
  screen,
  goPresent,
  urls,
  preview,
  setPreview,
}: {
  lib: LibApi;
  id: string;
  view: ReadingView;
  /** Tên bài đang sửa (ô tên ở thanh đầu). */
  title: string;
  draft: ReadingDraft;
  setDraft: Dispatch<SetStateAction<ReadingDraft>>;
  locked: boolean;
  /** Màn đang nghe phím (không có "Xem thử" phủ lên). */
  listening: boolean;
  seal: () => void;
  screen: ReadingScreen;
  /** Dùng bài xong thì sang "2. Trình bày". */
  goPresent: () => void;
  /** Đường xem trước của tệp vừa tải lên trong lần mở này. */
  urls: Map<string, string>;
  /** Bản soạn đang chờ xác nhận (không lưu). */
  preview: Preview | null;
  setPreview: (p: Preview | null) => void;
}) {
  const account = useAccount();
  const user = account.status === 'in' ? account.me.user.id : '';
  const service = useService<ReadingJob>(user);
  const [voice, setVoice] = useState<string>(TTS_DEFAULT_VOICE);
  const ready = !!view.services?.ready;
  const shared: ReadingStep = {
    lib,
    id,
    draft,
    setDraft,
    service,
    ready,
    locked,
    seal,
    fileUrl: urlOf(id, urls),
    put: putFile(lib, urls),
    voice,
    setVoice,
  };
  return (
    <>
      {view.services && !ready && (
        <p className="rd-note acc-muted" data-testid="reading-no-key">
          Admin chưa nhập khóa dịch vụ nên chưa dùng được các nút tạo bằng AI.
        </p>
      )}
      {screen === 'read' && (
        // Đang lưu thì khóa phần nhập.
        <fieldset className="rd-lock" disabled={locked} data-testid="edit-fields">
          <div className="rd-body" data-testid="reading-editor">
            <ReadingSourceStep
              {...shared}
              preview={preview}
              setPreview={setPreview}
              goText={goPresent}
            />
          </div>
        </fieldset>
      )}
      {screen === 'pres' && <ReadingPresent p={shared} title={title} listening={listening} />}
      {screen === 'print' && <ReadingPrint id={id} title={title} data={draft} embedded />}
    </>
  );
}
