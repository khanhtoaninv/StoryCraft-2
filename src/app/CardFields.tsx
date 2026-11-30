// Ô sửa nội dung thẻ dùng chung của icon Thông tin (Ảnh tương tác) và của điểm tham quan (Map tour), SPEC §11.7:
// ảnh / video, tiêu đề, nội dung có định dạng, âm đọc tiêu đề và nội dung. Xóa thì hỏi; chỉ gọi dịch vụ khi bấm.
import { useRef, useState } from 'react';
import {
  AUDIO_STATE_NAME,
  audioState,
  IMAGE_MIME,
  PIN_VIDEO_MAX,
  speechText,
  TITLE_MAX,
  youtubeOf,
  type PinInfo,
  type PinMedia,
} from '../core/imageKit';
import type { LibApi } from '../core/serverLib';
import { TTS_DEFAULT_VOICE, TTS_MAX_CHARS, TTS_VOICES, speechFileName } from '../core/tts';
import type { Theme } from '../core/types';
import { toast } from '../ui/overlay';
import { keepLocal } from './imageDraft';
import { uploadBlob } from './libUpload';
import { Badge } from './OpsKit';
import { ask, Running, type useService } from './partsEdit';
import { guard } from './resourceActions';
import { RichField } from './RichField';
import './imageEdit.css';

const MEDIA: { id: 'none' | PinMedia['type']; name: string }[] = [
  { id: 'none', name: 'Không có' },
  { id: 'image', name: 'Ảnh' },
  { id: 'video', name: 'Video tải lên' },
  { id: 'youtube', name: 'YouTube' },
];

export function CardFields<K extends string>({
  lib,
  itemId,
  owner,
  info,
  patch,
  theme,
  ready,
  locked,
  service,
  tid,
  labels = ['Title', 'Content'],
  noun = 'icon',
  select,
}: {
  lib: LibApi;
  itemId: string;
  /** Mã icon / điểm đang sửa (đổi thì dựng lại ô chữ). */
  owner: string;
  info: PinInfo;
  patch: (p: Partial<PinInfo>) => void;
  theme: Theme;
  /** Dịch vụ AI dùng được (Admin đã nhập khóa). */
  ready: boolean;
  locked: boolean;
  service: ReturnType<typeof useService<K | 'file' | 'audio'>>;
  /** Đầu mã kiểm thử. */
  tid: string;
  /** Nhãn ô tiêu đề và ô nội dung. */
  labels?: [string, string];
  /** Tên thứ đang sửa, dùng trong lời hỏi. */
  noun?: string;
  /** Chọn loại media bằng ô chọn kèm nút "Chọn tệp…" (Map tour) thay cho hàng nút. */
  select?: boolean;
}) {
  const media = info.media ?? null;
  /** Loại đang chọn ở ô chọn mà tệp chưa tải. */
  const [pending, setPending] = useState<'image' | 'video' | null>(null);
  const kind = pending ?? media?.type ?? 'none';
  const picker = useRef<HTMLInputElement>(null);
  const want = useRef<'image' | 'video'>('image');
  const [voice, setVoice] = useState(info.audio?.voice || TTS_DEFAULT_VOICE);
  const idle = service.busy === null && !locked;

  /** Có gì để mất khi bỏ media đang có. */
  const holds = !!media && (media.type !== 'youtube' || !!media.url.trim());
  const dropAsk = () =>
    holds
      ? ask('Bỏ media đang có?', `Ảnh hoặc video của ${noun} sẽ được gỡ.`, 'Bỏ')
      : Promise.resolve(true);
  const choose = (type: 'image' | 'video') => {
    want.current = type;
    const input = picker.current!;
    input.accept = type === 'image' ? '.png,.jpg,.jpeg,.gif,.webp' : '.mp4,.webm,.mov';
    input.click();
  };
  const pickKind = async (id: (typeof MEDIA)[number]['id']) => {
    // Ảnh, video chỉ thay media cũ khi tệp mới đã tải xong (hỏi lúc đó). Bấm lại nút đang chọn là đổi tệp.
    if (id === 'image' || id === 'video') {
      if (select) setPending(id === media?.type ? null : id);
      else choose(id);
      return;
    }
    setPending(null);
    if (id === (media?.type ?? 'none')) return;
    if (!(await dropAsk())) return;
    patch({ media: id === 'youtube' ? { type: 'youtube', url: '' } : null });
  };
  const upload = (f: File) =>
    void guard(async () => {
      const type = want.current;
      const ext = (/\.([a-z0-9]+)$/i.exec(f.name)?.[1] ?? '').toLowerCase();
      if (type === 'video') {
        if (!f.type.startsWith('video/') && !['mp4', 'webm', 'mov'].includes(ext))
          throw new Error('Chọn tệp video (MP4, WEBM, MOV).');
        if (f.size > PIN_VIDEO_MAX) throw new Error('Video tải lên tối đa 50 MB.');
      }
      service.setBusy('file');
      try {
        const file = await uploadBlob(lib, f);
        if (type === 'image' && !IMAGE_MIME.includes(file.mime))
          throw new Error('Chỉ nhận ảnh PNG, JPG, GIF, WebP.');
        if (holds && !(await dropAsk())) return;
        keepLocal(file.hash, f);
        setPending(null);
        patch({ media: { type, file } });
      } finally {
        service.setBusy(null);
      }
    });

  const text = speechText(info);
  const state = audioState(info);
  const makeAudio = async () => {
    if (info.audio && !(await ask('Thay âm đang có?', 'Âm cũ được thay bằng âm mới.', 'Thay âm')))
      return;
    service.call(
      'audio',
      async (signal) => {
        const raw = await lib.itemSpeech(itemId, text, voice, signal);
        const f = new File([raw], speechFileName(text), { type: 'audio/mpeg' });
        const file = await uploadBlob(lib, f);
        keepLocal(file.hash, f);
        return file;
      },
      (file) => {
        patch({ audio: { file, voice, text } });
        toast('Đã tạo âm. Bấm "Lưu" để dùng khi dạy.');
      },
    );
  };

  return (
    <>
      <div className="ops-field">
        <span className="ops-field__label">Ảnh / Video</span>
        {select && (
          <div className="acc-row">
            <select
              className="ui-input img-voice"
              aria-label="Ảnh / Video"
              value={kind}
              disabled={!idle}
              data-testid={`${tid}-media`}
              onChange={(e) => void pickKind(e.target.value as (typeof MEDIA)[number]['id'])}
            >
              {MEDIA.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            {(kind === 'image' || kind === 'video') && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={!idle}
                data-testid={`${tid}-upload`}
                onClick={() => choose(kind)}
              >
                Chọn tệp…
              </button>
            )}
            {!pending && media && media.type !== 'youtube' && (
              <span className="acc-muted" data-testid={`${tid}-file`}>
                {media.file.name}
              </span>
            )}
          </div>
        )}
        <div className="acc-row" role="group" aria-label="Ảnh / Video" hidden={select}>
          {(select ? [] : MEDIA).map((m) => (
            <button
              key={m.id}
              type="button"
              className="ui-btn ui-btn--line img-choice"
              aria-pressed={(media?.type ?? 'none') === m.id}
              disabled={!idle}
              title={
                media && media.type !== 'youtube' && media.type === m.id
                  ? `${media.file.name} · bấm để đổi tệp`
                  : undefined
              }
              data-testid={`${tid}-media-${m.id}`}
              onClick={() => void pickKind(m.id)}
            >
              {m.name}
            </button>
          ))}
        </div>
        {service.busy === 'file' && <span role="status">Đang tải…</span>}
        <input
          ref={picker}
          type="file"
          hidden
          data-testid={`${tid}-media-file`}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) upload(f);
          }}
        />
      </div>
      {!pending && media?.type === 'youtube' && (
        <label className="ops-field">
          <span className="ops-field__label">Link YouTube</span>
          <input
            className="ui-input"
            maxLength={500}
            placeholder="https://youtu.be/…"
            value={media.url}
            disabled={locked}
            data-testid={`${tid}-youtube`}
            onChange={(e) => patch({ media: { type: 'youtube', url: e.target.value } })}
          />
          {media.url.trim() && !youtubeOf(media.url) && (
            <span className="aud-error">Link YouTube chưa đúng.</span>
          )}
        </label>
      )}
      <label className="ops-field">
        <span className="ops-field__label">{labels[0]}</span>
        <input
          className="ui-input"
          maxLength={TITLE_MAX}
          value={info.title}
          disabled={locked}
          data-testid={`${tid}-title`}
          onChange={(e) => patch({ title: e.target.value })}
        />
      </label>
      <div className="ops-field">
        <span className="ops-field__label">{labels[1]}</span>
        <RichField
          key={owner}
          value={info.content}
          theme={theme}
          disabled={locked}
          onChange={(content) => patch({ content })}
        />
      </div>
      <div className="ops-field">
        <span className="ops-field__label">Âm đọc tiêu đề và nội dung</span>
        <div className="acc-row">
          <select
            className="ui-input img-voice"
            aria-label="Giọng đọc"
            value={voice}
            disabled={!idle}
            data-testid={`${tid}-voice`}
            onChange={(e) => setVoice(e.target.value)}
          >
            {TTS_VOICES.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
          {service.busy === 'audio' ? (
            <Running tid={`${tid}-audio`} text="Đang tạo âm…" onCancel={service.cancel} />
          ) : (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={!idle || !ready || !text || text.length > TTS_MAX_CHARS}
              title={text ? undefined : `Cần có ${labels[0]} hoặc ${labels[1]}`}
              data-testid={`${tid}-gen-audio`}
              onClick={() => void makeAudio()}
            >
              Gen
            </button>
          )}
          <span data-testid={`${tid}-audio-state`}>
            <Badge tone={state === 'ok' ? 'ok' : state === 'stale' ? 'warn' : 'muted'}>
              {AUDIO_STATE_NAME[state]}
            </Badge>
          </span>
          {info.audio && (
            <button
              type="button"
              className="ui-btn ui-btn--danger-line"
              disabled={!idle}
              data-testid={`${tid}-audio-remove`}
              onClick={() =>
                void ask('Xóa âm?', `Khi dạy, ${noun} không còn nút "Nghe".`, 'Xóa âm').then(
                  (ok) => ok && patch({ audio: null }),
                )
              }
            >
              Xóa âm…
            </button>
          )}
        </div>
        {!ready && (
          <span className="acc-muted">Admin chưa nhập khóa dịch vụ nên chưa tạo âm được.</span>
        )}
        {text.length > TTS_MAX_CHARS && (
          <span className="aud-error">
            Chữ dài {text.length} ký tự, dịch vụ đọc tối đa {TTS_MAX_CHARS}.
          </span>
        )}
      </div>
    </>
  );
}
