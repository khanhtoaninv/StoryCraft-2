// Màn sửa nội dung của mục Audio (SPEC §11.7, §11.8): khung "Xem thử" ở giữa để chọn, sửa tại chỗ; panel ba thẻ ở
// phải. Ảnh, script, quiz đều tùy chọn và chỉ tải / tạo khi người dùng bấm; mọi thay đổi nằm trong bản đang sửa.
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import type { AudioView, LibApi } from '../core/serverLib';
import type { Theme } from '../core/types';
import { audioCourse } from '../lecture/frame/audioFrame';
import { assetSrc } from '../lecture/ObjectView';
import { DEFAULT_THEME } from '../lecture/theme';
import { Sound } from '../player/media';
import { soundTrack } from '../player/soundTrack';
import type { AudioDraft } from './audioDraft';
import { useLineCommands } from './audioLines';
import { AudioPanel } from './AudioPanel';
import { AudioStageEdit } from './AudioStageEdit';
import { EditShell } from './EditShell';
import { ACCEPT } from './libUpload';
import { systemTheme } from './systemTheme';
import { AUDIO_TABS, useAudioWork } from './useAudioWork';
import './audioEdit.css';

/** Phần "Xem thử" mở sẵn. */
export type PreviewStart = { script?: boolean; quiz?: boolean; page?: number };

interface Props {
  lib: LibApi;
  id: string;
  /** Bản đã lưu. */
  view: AudioView;
  title: string;
  draft: AudioDraft;
  setDraft: Dispatch<SetStateAction<AudioDraft>>;
  locked: boolean;
  /** Màn đang nghe phím (không có "Xem thử" phủ lên, không đang rời màn). */
  listening: boolean;
  /** "Xem thử" đang phủ lên. */
  previewing: boolean;
  onPreviewStart: (start: PreviewStart) => void;
  /** Bấm tên trên khung: sang ô tên ở thanh đầu. */
  onName: () => void;
}

export function AudioEditor(props: Props) {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    let off = false;
    void systemTheme().then((t) => !off && setTheme(t ?? DEFAULT_THEME));
    return () => {
      off = true;
    };
  }, []);
  if (!theme) return <p className="acc-muted rview__wait">Đang mở audio…</p>;
  return <Body {...props} theme={theme} />;
}

function Body({
  lib,
  id,
  view,
  title,
  draft,
  setDraft,
  locked,
  listening,
  previewing,
  onPreviewStart,
  onName,
  theme,
}: Props & { theme: Theme }) {
  const imageInput = useRef<HTMLInputElement>(null);
  const audioInput = useRef<HTMLInputElement>(null);
  const work = useAudioWork({
    lib,
    id,
    view,
    draft,
    setDraft,
    locked,
    imageInput,
    audioInput,
  });
  const file = draft.file?.hash;
  const audioUrl = file
    ? `/api/v1/lib/items/${encodeURIComponent(id)}/file?v=${file.slice(0, 12)}`
    : view.audio.url;
  // Course tạm chỉ có tệp âm: khung và thanh phát lấy từ đây.
  const course = useMemo(
    () => audioCourse({ id, title, audioUrl, data: { v: 1 } }, theme),
    [id, title, audioUrl, theme],
  );
  const [sound] = useState(() => new Sound());
  useEffect(() => () => sound.stop(), [sound]);
  // "Xem thử" mở hoặc đang rời màn: dừng âm.
  useEffect(() => {
    if (!listening) sound.stop();
  }, [listening, sound]);
  const trackOf = useCallback(
    // Địa chỉ đọc theo tệp đang chọn, không theo tên (đổi tên không dừng âm).
    (ref: string, source: string | null) =>
      soundTrack(
        sound,
        (r) => (r === 'asset:au_sound' ? audioUrl : assetSrc(course, r)),
        ref,
        source,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sound, audioUrl],
  );
  const track = useMemo(() => trackOf('asset:au_sound', 'au_bar'), [trackOf]);
  const cmd = useLineCommands(work, track);
  const tab = work.sel.tab;
  useEffect(() => {
    onPreviewStart(
      tab === 'quiz' ? { quiz: true, page: 1 } : tab === 'sound' ? { script: true } : {},
    );
  }, [tab, onPreviewStart]);

  return (
    <>
      <EditShell
        testId="audio-editor"
        tabs={AUDIO_TABS}
        tab={tab}
        onTab={work.setTab}
        locked={locked}
        panel={<AudioPanel work={work} cmd={cmd} />}
      >
        {/* "Xem thử" phủ lên thì bỏ khung sửa: không để hai trình chiếu cùng chạy; cách nhìn vẫn giữ. */}
        {!previewing && (
          <AudioStageEdit
            work={work}
            course={course}
            track={track}
            trackOf={trackOf}
            cmd={cmd}
            listening={listening}
            onName={onName}
          />
        )}
      </EditShell>
      <input
        ref={audioInput}
        type="file"
        hidden
        accept={ACCEPT.audio}
        data-testid="audio-replace-file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) work.replaceAudio(f);
        }}
      />
      <input
        ref={imageInput}
        type="file"
        hidden
        accept={ACCEPT.image}
        data-testid="audio-image-file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) work.loadImage(f);
        }}
      />
    </>
  );
}
