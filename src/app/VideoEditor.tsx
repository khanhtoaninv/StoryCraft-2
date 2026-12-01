// Vùng sửa của mục Video (SPEC §11.7, §11.8): hai cột. Trái: tệp video, thanh mốc, kiểu quiz, câu hỏi. Phải: ảnh
// bìa, Caption và CC. Mọi phần đều tùy chọn, chỉ tải / tạo khi người dùng bấm; thay đổi nằm trong bản đang sửa.
import { useEffect, useRef, useState } from 'react';
import type { VideoDraftView } from '../core/serverLib';
import { IconButton } from '../ui/IconButton';
import { useAccount } from './accountState';
import type { DraftEditorProps } from './DraftEdit';
import { ACCEPT, kindOfFile, uploadBlob } from './libUpload';
import { ask, useService } from './partsEdit';
import { guard } from './resourceActions';
import { VideoCaptionBox } from './VideoCaptionBox';
import { draftFileUrl, type VideoDraft } from './videoDraft';
import { clearVideo, hasVideoParts } from './videoOps';
import { VideoQuizEditor } from './VideoQuizEditor';
import { useVideoSync } from './videoSync';

type Props = DraftEditorProps<VideoDraftView, VideoDraft>;
export type VideoService = ReturnType<typeof useService<'file' | 'cover' | 'script' | 'quiz'>>;

/** Hai cột dùng chung một vị trí phát và mốc đang chọn. */
function Columns(
  props: Props & {
    ready: boolean;
    service: VideoService;
    videoUrl: string | null;
    /** Tệp video đang soạn, còn trên máy (vừa chọn ở lần mở này). */
    local: File | null;
    onPick: () => void;
    onRemove: () => void;
    cover: React.ReactNode;
  },
) {
  const [video, play] = useVideoSync(props.draft, props.setDraft);
  return (
    <div className="vid-cols">
      <VideoQuizEditor {...props} videoRef={video} play={play} />
      <div className="vid-right">
        {props.cover}
        <VideoCaptionBox {...props} play={play} />
      </div>
    </div>
  );
}

export function VideoEditor(props: Props) {
  const { lib, id, view, draft, setDraft, locked, listening } = props;
  const account = useAccount();
  const user = account.status === 'in' ? account.me.user.id : '';
  const service = useService<'file' | 'cover' | 'script' | 'quiz'>(user);
  const { busy, setBusy } = service;
  const videoInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLFieldSetElement>(null);

  // Video xem trước: tệp đã chọn ở lần mở này (còn trên máy, kể cả khi Hoàn tác quay lại) hoặc tệp của bản
  // đang sửa trên máy chủ.
  const [picked, setPicked] = useState<ReadonlyMap<string, { file: File; url: string }>>(
    () => new Map(),
  );
  const urls = useRef<string[]>([]);
  useEffect(() => {
    const made = urls.current;
    return () => made.forEach((u) => URL.revokeObjectURL(u));
  }, []);
  const hash = draft.file?.hash ?? null;
  const mine = hash ? picked.get(hash) : undefined;
  const videoUrl = !hash ? null : (mine?.url ?? draftFileUrl(id, hash));
  // "Xem thử" mở hoặc đang rời màn: dừng video.
  useEffect(() => {
    if (!listening) root.current?.querySelector('video')?.pause();
  }, [listening]);

  const ready = !!view.services?.ready;
  const idle = busy === null;

  // ----- Tệp video, ảnh bìa -----
  const loadVideo = (f: File) =>
    void guard(async () => {
      if (kindOfFile(f) !== 'video') throw new Error('Chọn tệp video (MP4, WebM, MOV).');
      if (
        hasVideoParts(draft) &&
        !(await ask(
          'Đổi tệp video?',
          'Ảnh bìa, Caption, CC, mốc và quiz đi theo tệp cũ bị bỏ khỏi bản đang sửa. Có thể hoàn tác.',
          'Đổi tệp',
        ))
      )
        return;
      setBusy('file');
      try {
        const file = await uploadBlob(lib, f);
        const url = URL.createObjectURL(f);
        urls.current.push(url);
        setPicked((m) => new Map(m).set(file.hash, { file: f, url }));
        setDraft((d) => ({ ...clearVideo(d), file, qtype: 'one' }));
      } finally {
        setBusy(null);
      }
    });
  const removeVideo = async () => {
    if (
      !(await ask(
        'Gỡ video?',
        'Video, ảnh bìa, Caption, CC, mốc và quiz bị bỏ khỏi bản đang sửa. Có thể hoàn tác.',
        'Gỡ video',
      ))
    )
      return;
    setDraft((d) => ({ ...clearVideo(d), file: null, qtype: 'one' }));
  };
  const pickCover = (f: File) =>
    void guard(async () => {
      if (kindOfFile(f) !== 'image') throw new Error('Chỉ nhận ảnh PNG, JPG, GIF, WebP.');
      setBusy('cover');
      try {
        const cover = await uploadBlob(lib, f);
        const coverUrl = URL.createObjectURL(f);
        setDraft((d) => ({ ...d, cover, coverUrl }));
      } finally {
        setBusy(null);
      }
    });
  const removeCover = async () => {
    if (!draft.cover) return;
    if (
      await ask(
        'Gỡ ảnh bìa?',
        'Ảnh bìa về khung hình đầu của video. Có thể hoàn tác.',
        'Gỡ ảnh bìa',
      )
    )
      setDraft((d) => ({ ...d, cover: null, coverUrl: null }));
  };

  const cover = (
    <section className="vid-panel" aria-label="Ảnh bìa">
      <h3 className="acc-h3">Ảnh bìa</h3>
      <div className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line vid-choice"
          aria-pressed={!!draft.file && !draft.cover}
          disabled={!idle || !draft.file}
          data-testid="video-cover-first"
          onClick={() => void removeCover()}
        >
          Frame đầu
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line vid-choice"
          aria-pressed={!!draft.cover}
          disabled={!idle || !draft.file}
          data-testid="video-cover-pick"
          onClick={() => coverInput.current?.click()}
        >
          {busy === 'cover' ? 'Đang tải…' : 'Tải ảnh bìa'}
        </button>
        {draft.cover && (
          <span className="vid-coverfile">
            <span data-testid="video-cover-name">{draft.cover.name}</span>
            <IconButton
              icon="close"
              label="Gỡ ảnh bìa"
              className="vid-del"
              data-testid="video-cover-remove"
              onClick={() => void removeCover()}
            />
          </span>
        )}
      </div>
    </section>
  );

  return (
    <div className="vid-edit" data-testid="video-editor">
      <fieldset
        ref={root}
        className="edit-lock vid-lock"
        disabled={locked}
        data-testid="edit-fields"
      >
        <Columns
          // Đổi tệp thì mốc đang chọn, video xem trước làm lại từ đầu.
          key={hash ?? 'none'}
          {...props}
          ready={ready}
          service={service}
          videoUrl={videoUrl}
          local={mine?.file ?? null}
          onPick={() => videoInput.current?.click()}
          onRemove={() => void removeVideo()}
          cover={cover}
        />
      </fieldset>
      <input
        ref={videoInput}
        type="file"
        hidden
        accept={ACCEPT.video}
        data-testid="video-replace-file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) loadVideo(f);
        }}
      />
      <input
        ref={coverInput}
        type="file"
        hidden
        accept={ACCEPT.image}
        data-testid="video-cover-file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) pickCover(f);
        }}
      />
    </div>
  );
}
