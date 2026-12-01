// Thân mục Info ở panel màn sửa Hình ảnh (SPEC §11.7, §11.8): Tên icon, ảnh / video, Title, Content, âm đọc.
import { useRef } from 'react';
import {
  AUDIO_STATE_NAME,
  audioState,
  IMAGE_MIME,
  NAME_MAX,
  PIN_VIDEO_MAX,
  speechText,
  TITLE_MAX,
  youtubeOf,
  type PinInfo,
  type PinMedia,
} from '../core/imageKit';
import type { SetPin } from '../core/imageSet';
import { speechFileName, TTS_DEFAULT_VOICE, TTS_MAX_CHARS, TTS_VOICES } from '../core/tts';
import type { Theme } from '../core/types';
import { IconButton } from '../ui/IconButton';
import { uploadBlob } from './libUpload';
import { keepLocal } from './localFiles';
import { Badge } from './OpsKit';
import { ask, Clearable, Running } from './partsEdit';
import { guard } from './resourceActions';
import { RichField } from './RichField';
import type { SetWork } from './useSetWork';

const MEDIA: { id: 'none' | PinMedia['type']; name: string }[] = [
  { id: 'none', name: 'Không có' },
  { id: 'image', name: 'Ảnh' },
  { id: 'video', name: 'Video tải lên' },
  { id: 'youtube', name: 'YouTube' },
];

/** Ô tên icon dùng chung cho Info, Audio, Map. */
export function NameField({ work, pin }: { work: SetWork; pin: SetPin }) {
  const set = (name: string) => work.patchPin(pin.id, (p) => ({ ...p, name }));
  return (
    <label className="ops-field">
      <span className="ops-field__label">Tên icon</span>
      <Clearable on={!!pin.name} onClear={() => set('')}>
        <input
          className="ui-input"
          maxLength={NAME_MAX}
          value={pin.name}
          data-testid="image-pin-name"
          data-set={`${pin.id}:name`}
          onFocus={() => work.focusField(pin.id, 'name')}
          onChange={(e) => set(e.target.value)}
        />
      </Clearable>
    </label>
  );
}

export function SetInfoFields({ work, pin, theme }: { work: SetWork; pin: SetPin; theme: Theme }) {
  const info: PinInfo = pin.info ?? { title: '', content: '' };
  const patch = (p: Partial<PinInfo>) => work.patchInfo(pin.id, p);
  const media = info.media ?? null;
  const kind = media?.type ?? work.wanted[pin.id] ?? 'none';
  const picker = useRef<HTMLInputElement>(null);
  const holds = !!media && (media.type !== 'youtube' || !!media.url.trim());
  const dropAsk = () =>
    holds
      ? ask('Gỡ ảnh / video?', 'Gỡ khỏi icon, tệp gốc giữ nguyên. Hoàn tác được.', 'Gỡ')
      : Promise.resolve(true);
  const choose = (type: 'image' | 'video') => {
    const input = picker.current!;
    input.accept = type === 'image' ? '.png,.jpg,.jpeg,.gif,.webp' : '.mp4,.webm,.mov';
    input.dataset.type = type;
    input.click();
  };
  const pickKind = async (id: (typeof MEDIA)[number]['id']) => {
    if (id === kind) return;
    // Ảnh, video chỉ thay media cũ khi tệp mới đã tải xong.
    if (id === 'image' || id === 'video') {
      work.want(pin.id, id);
      if (media?.type === 'youtube' && !holds) patch({ media: null });
      choose(id);
      return;
    }
    if (!(await dropAsk())) return;
    work.want(pin.id, null);
    patch({ media: id === 'youtube' ? { type: 'youtube', url: '' } : null });
  };
  const upload = (f: File, type: 'image' | 'video') =>
    void guard(async () => {
      const ext = (/\.([a-z0-9]+)$/i.exec(f.name)?.[1] ?? '').toLowerCase();
      if (type === 'video') {
        if (!f.type.startsWith('video/') && !['mp4', 'webm', 'mov'].includes(ext))
          throw new Error('Chọn tệp video (MP4, WEBM, MOV).');
        if (f.size > PIN_VIDEO_MAX) throw new Error('Video tải lên tối đa 50 MB.');
      }
      work.service.setBusy('file');
      try {
        const file = await uploadBlob(work.lib, f);
        if (type === 'image' && !IMAGE_MIME.includes(file.mime))
          throw new Error('Chỉ nhận ảnh PNG, JPG, GIF, WebP.');
        keepLocal(file.hash, f);
        work.want(pin.id, null);
        patch({ media: { type, file } });
      } finally {
        work.service.setBusy(null);
      }
    });

  const text = speechText(info);
  const state = audioState(info);
  const voice = work.voices[pin.id] ?? info.audio?.voice ?? TTS_DEFAULT_VOICE;
  const makeAudio = async () => {
    if (info.audio && !(await ask('Thay âm đang có?', 'Hoàn tác được.', 'Gen lại'))) return;
    work.service.call(
      'audio',
      async (signal) => {
        const raw = await work.lib.itemSpeech(work.id, text, voice, signal);
        const f = new File([raw], speechFileName(text), { type: 'audio/mpeg' });
        const file = await uploadBlob(work.lib, f);
        keepLocal(file.hash, f);
        return file;
      },
      (file) => patch({ audio: { file, voice, text } }),
    );
  };

  return (
    <div className="setp__body">
      <NameField work={work} pin={pin} />
      <label className="ops-field">
        <span className="ops-field__label">Ảnh / Video</span>
        <select
          className="ui-input"
          value={kind}
          disabled={!work.idle}
          data-testid="image-media"
          data-set={`${pin.id}:media`}
          onFocus={() => work.focusField(pin.id, 'media')}
          onChange={(e) => void pickKind(e.target.value as (typeof MEDIA)[number]['id'])}
        >
          {MEDIA.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </label>
      {(kind === 'image' || kind === 'video') && (
        <p className="acc-row">
          {media && media.type !== 'youtube' ? (
            <>
              <span className="setp__file" data-testid="image-media-name">
                {media.file.name}
              </span>
              <IconButton
                icon="close"
                label="Gỡ ảnh / video"
                data-testid="image-media-remove"
                onClick={() =>
                  void dropAsk().then((ok) => {
                    if (!ok) return;
                    work.want(pin.id, null);
                    patch({ media: null });
                  })
                }
              />
            </>
          ) : (
            <span className="acc-muted">Chưa có tệp</span>
          )}
          <span className="aud-grow" />
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!work.idle}
            data-testid="image-media-upload"
            onClick={() => choose(kind)}
          >
            {work.service.busy === 'file' ? 'Đang tải…' : media ? 'Đổi tệp' : 'Chọn tệp'}
          </button>
        </p>
      )}
      <input
        ref={picker}
        type="file"
        hidden
        data-testid="image-media-file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          const type = e.target.dataset.type === 'video' ? 'video' : 'image';
          e.target.value = '';
          if (f) upload(f, type);
        }}
      />
      {media?.type === 'youtube' && (
        <label className="ops-field">
          <span className="ops-field__label">Link YouTube</span>
          <input
            className="ui-input"
            maxLength={500}
            placeholder="https://youtu.be/…"
            value={media.url}
            data-testid="image-youtube"
            onChange={(e) => patch({ media: { type: 'youtube', url: e.target.value } })}
          />
          {media.url.trim() && !youtubeOf(media.url) && (
            <span className="aud-error">Link YouTube chưa đúng.</span>
          )}
        </label>
      )}
      <label className="ops-field">
        <span className="ops-field__label">Title</span>
        <Clearable on={!!info.title} onClear={() => patch({ title: '' })}>
          <input
            className="ui-input"
            maxLength={TITLE_MAX}
            value={info.title}
            data-testid="image-title"
            data-set={`${pin.id}:title`}
            onFocus={() => work.focusField(pin.id, 'title')}
            onChange={(e) => patch({ title: e.target.value })}
          />
        </Clearable>
      </label>
      <div className="ops-field">
        <span className="ops-field__label">Content</span>
        <div
          className="setp__content"
          onFocus={(e) => {
            if ((e.target as HTMLElement).isContentEditable) work.focusField(pin.id, 'content');
          }}
        >
          <RichField
            key={pin.id}
            full
            fieldKey={`${pin.id}:content`}
            value={info.content}
            theme={theme}
            disabled={work.locked}
            onChange={(content) => patch({ content })}
          />
          {!!info.content && (
            <IconButton
              icon="close"
              label="Xoá nội dung Content"
              data-testid="image-content-clear"
              onClick={() => void work.clearContent(pin.id)}
            />
          )}
        </div>
      </div>
      <p className="acc-row">
        <select
          className="ui-input img-voice"
          aria-label="Giọng đọc"
          value={voice}
          disabled={!work.idle}
          data-testid="image-voice"
          onChange={(e) => work.setVoice(pin.id, e.target.value)}
        >
          {TTS_VOICES.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
        {work.service.busy === 'audio' ? (
          <Running tid="image-audio" text="Đang tạo âm…" onCancel={work.service.cancel} />
        ) : (
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!work.idle || !work.ready || !text || text.length > TTS_MAX_CHARS}
            data-testid="image-gen-audio"
            onClick={() => void makeAudio()}
          >
            Gen Voice
          </button>
        )}
      </p>
      <p className="acc-row">
        <span data-testid="image-audio-state">
          <Badge tone={state === 'ok' ? 'ok' : state === 'stale' ? 'warn' : 'muted'}>
            {AUDIO_STATE_NAME[state]}
          </Badge>
        </span>
        {info.audio && (
          <IconButton
            icon="close"
            label="Gỡ âm"
            data-testid="image-audio-remove"
            onClick={() =>
              void ask('Gỡ âm?', 'Hoàn tác được.', 'Gỡ').then((ok) => ok && patch({ audio: null }))
            }
          />
        )}
      </p>
      {!work.ready && (
        <p className="acc-muted">Admin chưa nhập khóa dịch vụ nên chưa tạo âm được.</p>
      )}
      {text.length > TTS_MAX_CHARS && (
        <p className="aud-error">
          Chữ dài {text.length} ký tự, dịch vụ đọc tối đa {TTS_MAX_CHARS}.
        </p>
      )}
    </div>
  );
}
