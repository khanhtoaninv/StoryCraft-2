// Ô sửa icon đang chọn (SPEC §11.7 "Ảnh: màn sửa"): Tên icon và nội dung theo loại. Thông tin: ảnh / video,
// Title, Content, âm. Quiz: câu nhập tay hoặc "AI Gen" từ chữ của mọi icon Thông tin. Map: xem trước, chọn vị trí.
// Mọi thao tác xóa đều hỏi (§8.8); app chỉ gọi dịch vụ khi người dùng bấm.
import { useRef, useState } from 'react';
import { LEVEL_NAME, MAX_QUESTIONS, SUGGEST_COUNTS, type SuggestLevel } from '../core/audioKit';
import {
  AUDIO_STATE_NAME,
  audioState,
  IMAGE_MIME,
  infoTexts,
  NAME_MAX,
  PIN_VIDEO_MAX,
  speechText,
  TITLE_MAX,
  youtubeOf,
  type ImagePin,
  type PinInfo,
  type PinMap,
  type PinMedia,
} from '../core/imageKit';
import { newId } from '../core/ids';
import type { LibApi } from '../core/serverLib';
import { TTS_DEFAULT_VOICE, TTS_MAX_CHARS, TTS_VOICES, speechFileName } from '../core/tts';
import type { Theme } from '../core/types';
import { MapView } from '../lecture/map/MapView';
import { colorOf } from '../lecture/theme';
import { toast } from '../ui/overlay';
import { keepLocal, type DraftImageQuestion, type ImageDraft } from './imageDraft';
import { uploadBlob } from './libUpload';
import { Badge } from './OpsKit';
import { ask, blankQuestion, QuestionFields, Running, type useService } from './partsEdit';
import { guard } from './resourceActions';
import { RichField } from './RichField';

export type ImageBusy = 'file' | 'audio' | 'quiz';

export interface PinFormProps {
  lib: LibApi;
  itemId: string;
  draft: ImageDraft;
  /** Đổi cả bản nháp (đọc bản mới nhất). */
  setDraft: (f: (d: ImageDraft) => ImageDraft) => void;
  pin: ImagePin;
  theme: Theme;
  mapUrl: string | null;
  /** Dịch vụ AI dùng được (Admin đã nhập khóa). */
  ready: boolean;
  locked: boolean;
  service: ReturnType<typeof useService<ImageBusy>>;
  /** Mở màn chọn vị trí. */
  onPickPlace: () => void;
  gen: { count: number; level: SuggestLevel };
  setGen: (g: { count: number; level: SuggestLevel }) => void;
}

/** Sửa một icon theo mã (kết quả về sau khi người dùng đã đổi chỗ khác). */
export const changePin = (d: ImageDraft, id: string, f: (p: ImagePin) => ImagePin): ImageDraft => ({
  ...d,
  pins: d.pins.map((p) => (p.id === id ? f(p) : p)),
});

export function ImagePinForm(props: PinFormProps) {
  const { pin, setDraft, locked } = props;
  return (
    <>
      <label className="ops-field">
        <span className="ops-field__label">Tên icon</span>
        <input
          className="ui-input"
          maxLength={NAME_MAX}
          value={pin.name}
          data-testid="image-pin-name"
          disabled={locked}
          onChange={(e) => {
            const name = e.target.value;
            setDraft((d) => changePin(d, pin.id, (p) => ({ ...p, name })));
          }}
        />
      </label>
      {pin.kind === 'info' && <InfoFields {...props} />}
      {pin.kind === 'quiz' && <QuizFields {...props} />}
      {pin.kind === 'map' && <MapFields {...props} />}
    </>
  );
}

const MEDIA: { id: 'none' | PinMedia['type']; name: string }[] = [
  { id: 'none', name: 'Không có' },
  { id: 'image', name: 'Ảnh' },
  { id: 'video', name: 'Video tải lên' },
  { id: 'youtube', name: 'YouTube' },
];

function InfoFields({ lib, itemId, pin, setDraft, theme, ready, locked, service }: PinFormProps) {
  const info = pin.info ?? { title: '', content: '' };
  const media = info.media ?? null;
  const patch = (p: Partial<PinInfo>) =>
    setDraft((d) =>
      changePin(d, pin.id, (x) => ({
        ...x,
        info: { ...(x.info ?? { title: '', content: '' }), ...p },
      })),
    );
  const picker = useRef<HTMLInputElement>(null);
  const want = useRef<'image' | 'video'>('image');
  const [voice, setVoice] = useState(info.audio?.voice || TTS_DEFAULT_VOICE);
  const idle = service.busy === null && !locked;

  /** Có gì để mất khi bỏ media đang có. */
  const holds = !!media && (media.type !== 'youtube' || !!media.url.trim());
  const dropAsk = () =>
    holds
      ? ask('Bỏ media đang có?', 'Ảnh hoặc video của icon sẽ được gỡ.', 'Bỏ')
      : Promise.resolve(true);
  const choose = (type: 'image' | 'video') => {
    want.current = type;
    const input = picker.current!;
    input.accept = type === 'image' ? '.png,.jpg,.jpeg,.gif,.webp' : '.mp4,.webm,.mov';
    input.click();
  };
  const pickKind = async (id: (typeof MEDIA)[number]['id']) => {
    if (id === (media?.type ?? 'none')) return;
    // Ảnh, video chỉ thay media cũ khi tệp mới đã tải xong (hỏi lúc đó).
    if (id === 'image' || id === 'video') return choose(id);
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
        if (f.size > PIN_VIDEO_MAX) throw new Error('Video của icon tối đa 50 MB.');
      }
      service.setBusy('file');
      try {
        const file = await uploadBlob(lib, f);
        if (type === 'image' && !IMAGE_MIME.includes(file.mime))
          throw new Error('Chỉ nhận ảnh PNG, JPG, GIF, WebP.');
        if (holds && !(await dropAsk())) return;
        keepLocal(file.hash, f);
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
        <div className="acc-row" role="group" aria-label="Ảnh / Video">
          {MEDIA.map((m) => (
            <button
              key={m.id}
              type="button"
              className="ui-btn ui-btn--line img-choice"
              aria-pressed={(media?.type ?? 'none') === m.id}
              disabled={!idle}
              data-testid={`image-media-${m.id}`}
              onClick={() => void pickKind(m.id)}
            >
              {m.name}
            </button>
          ))}
        </div>
        {media && media.type !== 'youtube' && (
          <div className="acc-row">
            <span data-testid="image-media-name">{media.file.name}</span>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={!idle}
              onClick={() => choose(media.type as 'image' | 'video')}
            >
              Đổi tệp…
            </button>
          </div>
        )}
        {service.busy === 'file' && <span role="status">Đang tải…</span>}
        <input
          ref={picker}
          type="file"
          hidden
          data-testid="image-media-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) upload(f);
          }}
        />
      </div>
      {media?.type === 'youtube' && (
        <label className="ops-field">
          <span className="ops-field__label">Link YouTube</span>
          <input
            className="ui-input"
            maxLength={500}
            placeholder="https://youtu.be/…"
            value={media.url}
            disabled={locked}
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
        <input
          className="ui-input"
          maxLength={TITLE_MAX}
          value={info.title}
          disabled={locked}
          data-testid="image-title"
          onChange={(e) => patch({ title: e.target.value })}
        />
      </label>
      <div className="ops-field">
        <span className="ops-field__label">Content</span>
        <RichField
          key={pin.id}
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
            data-testid="image-voice"
            onChange={(e) => setVoice(e.target.value)}
          >
            {TTS_VOICES.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
          {service.busy === 'audio' ? (
            <Running tid="image-audio" text="Đang tạo âm…" onCancel={service.cancel} />
          ) : (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={!idle || !ready || !text || text.length > TTS_MAX_CHARS}
              title={text ? undefined : 'Cần có Title hoặc Content'}
              data-testid="image-gen-audio"
              onClick={() => void makeAudio()}
            >
              Gen
            </button>
          )}
          <span data-testid="image-audio-state">
            <Badge tone={state === 'ok' ? 'ok' : state === 'stale' ? 'warn' : 'muted'}>
              {AUDIO_STATE_NAME[state]}
            </Badge>
          </span>
          {info.audio && (
            <button
              type="button"
              className="ui-btn ui-btn--danger-line"
              disabled={!idle}
              data-testid="image-audio-remove"
              onClick={() =>
                void ask('Xóa âm?', 'Icon không còn nút "Nghe" khi dạy.', 'Xóa âm').then(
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

function QuizFields({
  lib,
  itemId,
  draft,
  pin,
  setDraft,
  ready,
  locked,
  service,
  gen,
  setGen,
}: PinFormProps) {
  const mine = draft.quiz.filter((q) => q.pin === pin.id);
  const texts = infoTexts(draft);
  const idle = service.busy === null && !locked;
  const full = draft.quiz.length >= MAX_QUESTIONS;
  const change = (id: string, p: Partial<DraftImageQuestion>) =>
    setDraft((d) => ({ ...d, quiz: d.quiz.map((q) => (q.id === id ? { ...q, ...p } : q)) }));
  const drop = async (q: DraftImageQuestion, no: number) => {
    if (!(await ask(`Xóa câu Q${no}?`, q.q || 'Câu chưa có nội dung.'))) return;
    setDraft((d) => ({ ...d, quiz: d.quiz.filter((x) => x.id !== q.id) }));
  };
  const overLimit = () =>
    toast(`Tối đa ${MAX_QUESTIONS} câu mỗi ảnh. Bớt câu hoặc chọn ít câu hơn.`, 'error');
  /** Không có `one`: thay mọi câu của icon, câu cũ chỉ bị thay khi câu mới đã về. */
  const suggest = async (one?: DraftImageQuestion) => {
    if (!one) {
      if (draft.quiz.length - mine.length + gen.count > MAX_QUESTIONS) return overLimit();
      if (
        mine.length &&
        !(await ask(
          `Thay ${mine.length} câu của icon này?`,
          `Tạo ${gen.count} câu mới, mức ${LEVEL_NAME[gen.level]}. Câu cũ được thay khi câu mới về.`,
          'Thay',
        ))
      )
        return;
    }
    service.call(
      'quiz',
      (signal) =>
        lib.imageSuggest(
          itemId,
          {
            texts,
            count: one ? 1 : gen.count,
            level: gen.level,
            type: draft.qtype,
            avoid: draft.quiz.map((q) => q.q).filter(Boolean),
          },
          signal,
        ),
      (r) => {
        const made: DraftImageQuestion[] = r.questions.map((q) => ({
          id: q.id,
          q: q.q,
          options: q.options,
          answer: q.answer,
          pin: pin.id,
          draft: true,
        }));
        if (!made.length) return;
        setDraft((d) => {
          // Icon hoặc câu đã bị xóa trong lúc chờ thì bỏ kết quả.
          if (!d.pins.some((p) => p.id === pin.id)) return d;
          if (one)
            return {
              ...d,
              quiz: d.quiz.map((x) => (x.id === one.id ? { ...made[0], id: one.id } : x)),
            };
          const rest = d.quiz.filter((q) => q.pin !== pin.id);
          if (rest.length + made.length > MAX_QUESTIONS) {
            overLimit();
            return d;
          }
          return { ...d, quiz: [...rest, ...made] };
        });
        toast('Câu gợi ý là bản nháp: xem lại rồi bấm "Lưu".');
      },
    );
  };
  return (
    <>
      <ol className="aud-quiz">
        {mine.map((q, i) => (
          <li key={q.id} data-testid="image-question">
            <QuestionFields
              tid="image"
              q={q}
              no={i + 1}
              head={`Q${i + 1}`}
              type={draft.qtype}
              draft={q.draft}
              lines={[]}
              onChange={(p) => change(q.id, p)}
              onDrop={() => void drop(q, i + 1)}
              onRegen={() => void suggest(q)}
              regenOff={!idle || !ready || !texts.length}
            />
          </li>
        ))}
      </ol>
      <p className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={full || locked}
          title={full ? `Tối đa ${MAX_QUESTIONS} câu mỗi ảnh` : undefined}
          data-testid="image-add-question"
          onClick={() =>
            setDraft((d) =>
              d.quiz.length >= MAX_QUESTIONS
                ? d
                : {
                    ...d,
                    quiz: [...d.quiz, { ...blankQuestion(d.qtype), id: newId('q'), pin: pin.id }],
                  },
            )
          }
        >
          + Câu hỏi
        </button>
      </p>
      <div className="acc-row">
        <select
          className="ui-input img-voice"
          aria-label="Số câu"
          value={gen.count}
          data-testid="image-count"
          onChange={(e) => setGen({ ...gen, count: Number(e.target.value) })}
        >
          {SUGGEST_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n} câu
            </option>
          ))}
        </select>
        <select
          className="ui-input img-voice"
          aria-label="Độ khó"
          value={gen.level}
          data-testid="image-level"
          onChange={(e) => setGen({ ...gen, level: e.target.value as SuggestLevel })}
        >
          {(Object.keys(LEVEL_NAME) as SuggestLevel[]).map((k) => (
            <option key={k} value={k}>
              {LEVEL_NAME[k]}
            </option>
          ))}
        </select>
        {service.busy === 'quiz' ? (
          <Running tid="image-quiz" text="Đang tạo câu hỏi…" onCancel={service.cancel} />
        ) : (
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!idle || !ready || !texts.length}
            title={texts.length ? undefined : 'Chưa có chữ ở icon Thông tin'}
            data-testid="image-ai"
            onClick={() => void suggest()}
          >
            AI Gen
          </button>
        )}
      </div>
      <p className="acc-muted">
        {!ready
          ? 'Admin chưa nhập khóa dịch vụ nên chưa gợi ý câu hỏi được.'
          : texts.length
            ? 'Từ chữ của mọi icon Thông tin. Câu mới là Nháp, bấm Lưu là dùng khi dạy.'
            : 'Chưa có chữ ở icon Thông tin.'}
      </p>
    </>
  );
}

function MapFields({ pin, theme, mapUrl, locked, onPickPlace }: PinFormProps) {
  const map: PinMap = pin.map ?? { view: null };
  return (
    <>
      <div className="ops-field">
        <span className="ops-field__label">Xem trước (đúng như khi dạy)</span>
        {map.view ? (
          <div className="img-minimap">
            <MapView
              key={JSON.stringify(map.view)}
              still
              styleUrl={mapUrl}
              view={map.view}
              marker={map.marker}
              markerColor={colorOf(theme, 'accent', 'primary')}
            />
          </div>
        ) : (
          <p className="acc-muted">Chưa chọn vị trí.</p>
        )}
        <span className="acc-muted">
          {map.marker ? `Ghim: ${map.marker.lat}, ${map.marker.lng}` : 'Không có ghim'}
        </span>
      </div>
      <p className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          disabled={locked}
          data-testid="image-place"
          onClick={onPickPlace}
        >
          {map.view ? 'Sửa vị trí, tầm nhìn' : 'Chọn vị trí'}
        </button>
      </p>
    </>
  );
}
