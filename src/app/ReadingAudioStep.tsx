// Bước 2 của Reading (SPEC §11.7): một âm cho cả bài ("Tạo âm" hoặc "Tải âm lên"), tự lấy mốc thời gian, nghe thử,
// sửa mốc đầu câu. Đổi chữ thì báo "Âm không còn khớp"; app không tự tạo lại âm.
import { useRef, useState } from 'react';
import {
  sentenceAt,
  sentencesOf,
  sentenceTimes,
  spokenKey,
  type FileRef,
} from '../core/readingKit';
import { joinMp3, speechParts } from '../core/speechJoin';
import { STT_MAX_BYTES } from '../core/stt';
import { TTS_VOICES } from '../core/tts';
import { toast } from '../ui/overlay';
import { ACCEPT, kindOfFile } from './libUpload';
import { ask, clock, Running } from './partsEdit';
import { guard } from './resourceActions';
import type { ReadingStep } from './readingDraft';

export function ReadingAudioStep({
  lib,
  id,
  draft,
  setDraft,
  service,
  ready,
  locked,
  fileUrl,
  put,
  voice,
  setVoice,
}: ReadingStep) {
  const { busy, setBusy, call, cancel } = service;
  const idle = busy === null;
  const audio = draft.audio;
  const list = sentencesOf(draft.blocks);
  const spoken = spokenKey(draft.blocks);
  const times = sentenceTimes(list, audio);
  const unsure = times ? times.filter((t) => !t.ok).length : 0;
  const stale = !!audio && audio.spoken !== spoken;
  const player = useRef<HTMLAudioElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [now, setNow] = useState(-1);
  const [open, setOpen] = useState(false);
  const [part, setPart] = useState('');
  /** Tệp lần lấy mốc gần nhất không xong. */
  const [failed, setFailed] = useState<string | null>(null);
  const tooBig = !!audio && audio.file.size > STT_MAX_BYTES;

  const getTimes = (f: FileRef) => {
    if (f.size > STT_MAX_BYTES)
      return toast('Tệp âm lớn hơn 25 MB: không lấy được mốc. Âm vẫn được giữ.', 'warn');
    setFailed(null);
    const key = spoken;
    call(
      'times',
      async (signal) => {
        try {
          return await lib.readingTimes(id, f, signal);
        } catch (e) {
          if (!signal.aborted) setFailed(f.hash);
          throw e;
        }
      },
      (r) =>
        setDraft((d) => {
          if (d.audio?.file.hash !== f.hash) return d;
          return { ...d, audio: { file: d.audio.file, spoken: key, heard: r.words } };
        }),
    );
  };
  const confirmReplace = async () =>
    !audio || (await ask('Thay âm đang có?', 'Âm và mốc thời gian hiện tại được thay.', 'Thay âm'));

  const make = async () => {
    const parts = speechParts(draft.blocks);
    if (!parts.length) return toast('Chưa có chữ để tạo âm.', 'warn');
    if (!(await confirmReplace())) return;
    const key = spoken;
    call(
      'audio',
      async (signal) => {
        // Một phần lỗi thì ném ra, âm đang có không đổi.
        const made: Uint8Array[] = [];
        for (const [i, text] of parts.entries()) {
          setPart(parts.length > 1 ? ` phần ${i + 1}/${parts.length}` : '');
          const blob = await lib.readingSpeech(id, text, voice, signal);
          made.push(new Uint8Array(await blob.arrayBuffer()));
        }
        const bytes = joinMp3(made);
        return put(new File([bytes as BlobPart], 'reading.mp3', { type: 'audio/mpeg' }));
      },
      (f) => {
        setDraft((d) => ({ ...d, audio: { file: f, spoken: key } }));
        getTimes(f);
      },
    );
  };
  const upload = (f: File) =>
    void guard(async () => {
      if (kindOfFile(f) !== 'audio') throw new Error('Chọn tệp âm thanh (MP3, M4A, WAV, OGG).');
      if (!(await confirmReplace())) return;
      setBusy('file');
      let ref: FileRef;
      try {
        ref = await put(f);
      } finally {
        setBusy(null);
      }
      setDraft((d) => ({ ...d, audio: { file: ref, spoken } }));
      if (ready) getTimes(ref);
    });

  const play = (t: number) => {
    const el = player.current;
    if (!el) return;
    el.currentTime = t;
    void el.play().catch(() => undefined);
  };
  /** Đặt mốc đầu câu `i` (không lùi qua đầu câu trước, không vượt đầu câu sau). */
  const setStart = (i: number, t: number) => {
    if (!times) return;
    const min = i > 0 ? times[i - 1].t0 : 0;
    const max = times[i + 1]?.t0 ?? Number.POSITIVE_INFINITY;
    const at = Math.round(Math.min(max, Math.max(min, t)) * 100) / 100;
    setDraft((d) =>
      d.audio ? { ...d, audio: { ...d.audio, fix: { ...d.audio.fix, [list[i].key]: at } } } : d,
    );
  };
  const goUnsure = () => {
    setOpen(true);
    const i = times?.findIndex((t) => !t.ok) ?? -1;
    if (i < 0 || !times) return;
    play(times[i].t0);
    requestAnimationFrame(() =>
      document.querySelector(`[data-time="${i}"]`)?.scrollIntoView({ block: 'center' }),
    );
  };

  return (
    <div className="rd-audio">
      <p className="acc-row">
        <label>
          Giọng đọc{' '}
          <select
            className="ui-input"
            value={voice}
            data-testid="reading-voice"
            onChange={(e) => setVoice(e.target.value)}
          >
            {TTS_VOICES.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          disabled={!idle || !ready}
          data-testid="reading-make-audio"
          onClick={() => void make()}
        >
          Tạo âm
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle}
          data-testid="reading-upload-audio"
          onClick={() => file.current?.click()}
        >
          {busy === 'file' ? 'Đang tải…' : 'Tải âm lên'}
        </button>
        <input
          ref={file}
          type="file"
          hidden
          accept={ACCEPT.audio}
          data-testid="reading-audio-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) upload(f);
          }}
        />
        {busy === 'audio' && (
          <Running tid="reading" text={`Đang tạo âm${part}…`} onCancel={cancel} />
        )}
      </p>
      <p className="acc-muted">Bài dài hơn 4096 ký tự: app tạo từng phần rồi ghép thành một tệp.</p>
      {!audio && <p className="acc-muted">Bài chưa có âm.</p>}
      {audio && (
        <>
          <audio
            ref={player}
            className="rd-player"
            controls
            preload="metadata"
            src={fileUrl(audio.file)}
            data-testid="reading-player"
            onTimeUpdate={(e) =>
              setNow(times ? sentenceAt(times, e.currentTarget.currentTime) : -1)
            }
          />
          {stale && (
            <div className="rd-warn" role="status" data-testid="reading-stale">
              <b>Âm không còn khớp</b>
              <span className="aud-grow">Chữ của bài đã đổi so với lúc tạo âm.</span>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={!idle || !ready}
                data-testid="reading-remake"
                onClick={() => void make()}
              >
                Tạo lại âm
              </button>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid="reading-keep"
                onClick={() =>
                  setDraft((d) => (d.audio ? { ...d, audio: { ...d.audio, spoken } } : d))
                }
              >
                Giữ âm cũ
              </button>
            </div>
          )}
          <p className="acc-row" data-testid="reading-times">
            {busy === 'times' ? (
              <Running tid="reading" text="Đang lấy mốc thời gian…" onCancel={cancel} />
            ) : times ? (
              <>
                <b>
                  Đã khớp {times.length - unsure}/{times.length} câu
                </b>
                {unsure > 0 && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line rd-unsure"
                    data-testid="reading-unsure"
                    onClick={goUnsure}
                  >
                    {unsure} câu cần kiểm tra
                  </button>
                )}
              </>
            ) : (
              <span>
                {tooBig
                  ? 'Tệp âm lớn hơn 25 MB: không lấy được mốc. Bài phát được nhưng chưa tô chữ.'
                  : failed === audio.file.hash
                    ? 'Chưa lấy được mốc, âm vẫn giữ.'
                    : audio.heard
                      ? 'Âm và chữ lệch quá nhiều nên chưa tô chữ được.'
                      : 'Chưa có mốc thời gian: bài phát được nhưng chưa tô chữ.'}
              </span>
            )}
            {busy !== 'times' && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={!idle || !ready || tooBig}
                data-testid="reading-retime"
                onClick={() => getTimes(audio.file)}
              >
                {failed === audio.file.hash ? 'Thử lại' : 'Lấy mốc lại'}
              </button>
            )}
          </p>
          <p className="acc-muted">
            Âm tải lên: sửa chữ cho đúng lời đọc rồi bấm "Lấy mốc lại". Bấm câu để nghe.
          </p>
          <div className="rd-listen" data-testid="reading-listen">
            {draft.blocks.map((_, b) => (
              <p key={b} data-h={draft.blocks[b].h}>
                {list.map((s, i) =>
                  s.block !== b ? null : (
                    <button
                      key={i}
                      type="button"
                      className="rd-sentence"
                      data-now={now === i ? '1' : undefined}
                      data-unsure={times && !times[i].ok ? '1' : undefined}
                      disabled={!times}
                      onClick={() => times && play(times[i].t0)}
                    >
                      {s.text}
                    </button>
                  ),
                )}
              </p>
            ))}
          </div>
          {times && (
            <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
              <summary data-testid="reading-time-list">Câu và thời gian ({list.length})</summary>
              <ol className="rd-times">
                {list.map((s, i) => (
                  <li key={i} data-time={i} data-unsure={!times[i].ok ? '1' : undefined}>
                    <button
                      type="button"
                      className="aud-time aud-time--go"
                      aria-label={`Nghe câu ${i + 1}`}
                      onClick={() => play(times[i].t0)}
                    >
                      {clock(times[i].t0)}
                    </button>
                    <span>{s.text}</span>
                    <span className="acc-row">
                      {[-0.5, 0.5].map((step) => (
                        <button
                          key={step}
                          type="button"
                          className="ui-btn ui-btn--line"
                          disabled={locked}
                          aria-label={`Câu ${i + 1}: mốc ${step > 0 ? 'muộn' : 'sớm'} hơn 0,5 giây`}
                          onClick={() => setStart(i, times[i].t0 + step)}
                        >
                          {step > 0 ? '+0,5 s' : '−0,5 s'}
                        </button>
                      ))}
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        disabled={locked}
                        onClick={() => setStart(i, player.current?.currentTime ?? times[i].t0)}
                      >
                        Lấy vị trí đang phát
                      </button>
                    </span>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </>
      )}
    </div>
  );
}
