// Thân các thẻ Audio, Quiz, Map ở panel màn sửa Hình ảnh (SPEC §11.7, §11.8); thẻ Info ở `SetInfoFields`. Nút tạo
// bằng dịch vụ ngoài chỉ ghi chữ.
import { useLayoutEffect, useRef } from 'react';
import {
  AUDIO_MIN_OPTIONS,
  LEVEL_NAME,
  OPTION_COUNT,
  SUGGEST_COUNTS,
  TYPE_NAME,
  type QuestionType,
  type SuggestLevel,
} from '../core/audioKit';
import { removeOption, markAnswer, questionOf, setQuestion } from '../core/imageOps';
import {
  emptySound,
  pinLabel,
  pinsOfKind,
  quizMissing,
  setTexts,
  soundStale,
  type SetPin,
} from '../core/imageSet';
import type { MapBox } from '../core/mapKit';
import { TTS_DEFAULT_VOICE, TTS_MAX_CHARS, TTS_VOICES } from '../core/tts';
import type { Theme } from '../core/types';
import { pinColors } from '../lecture/ImageStage';
import { MapView } from '../lecture/map/MapView';
import { IconButton } from '../ui/IconButton';
import { ask, Clearable, clock, Running } from './partsEdit';
import { NameField, SetInfoFields } from './SetInfoFields';
import { SetAdd, SetItem } from './SetPanel';
import { MapControls, type MapPick } from './SetMap';
import type { SetWork } from './useSetWork';

const NO_KEY = 'Admin chưa nhập khóa dịch vụ.';

function Button(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { tid: string }) {
  const { tid, ...rest } = props;
  return (
    <button type="button" className="ui-btn ui-btn--line img-choice" data-testid={tid} {...rest} />
  );
}

/** Ô chữ của mọi dòng đã có mốc giờ: Enter ngắt dòng; Backspace ở đầu ô gộp với dòng trên. */
function Cells({ work, pin }: { work: SetWork; pin: SetPin }) {
  const lines = pin.sound?.lines ?? [];
  const list = useRef<HTMLOListElement>(null);
  const caret = useRef<{ i: number; at: number } | null>(null);
  useLayoutEffect(() => {
    list.current?.querySelectorAll('textarea').forEach((el) => {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight + 2}px`;
    });
    const c = caret.current;
    const el = c && list.current?.querySelectorAll('textarea')[c.i];
    if (!c || !el) return;
    caret.current = null;
    el.focus();
    el.setSelectionRange(c.at, c.at);
  });
  return (
    <>
      <ol className="aud-cells" ref={list} data-testid="image-cells">
        {lines.map((l, i) => (
          <li key={i} data-on={work.sel.field === `line:${i}` ? '1' : undefined}>
            <span className="aud-time">{l.t1 > l.t0 ? clock(l.t0) : '—'}</span>
            <textarea
              className="ui-input"
              rows={1}
              aria-label={`Dòng ${i + 1}`}
              value={l.html}
              data-testid="image-cell"
              data-set={`${pin.id}:line:${i}`}
              onFocus={() => work.focusField(pin.id, `line:${i}`)}
              onChange={(e) => work.setLine(pin.id, i, e.target.value.replace(/\n/g, ' '))}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                const el = e.currentTarget;
                const from = el.selectionStart;
                const to = el.selectionEnd;
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (!from || from >= el.value.length) return;
                  caret.current = { i: i + 1, at: 0 };
                  work.splitAt(pin.id, i, el.value.slice(0, from), el.value.slice(to));
                } else if (e.key === 'Backspace' && i && !from && !to) {
                  e.preventDefault();
                  caret.current = { i: i - 1, at: lines[i - 1].html.length };
                  work.mergeUp(pin.id, i);
                }
              }}
            />
          </li>
        ))}
      </ol>
      <p className="acc-muted">Enter ngắt dòng; Backspace ở đầu dòng gộp với dòng trên.</p>
    </>
  );
}

function SoundFields({ work, pin }: { work: SetWork; pin: SetPin }) {
  const s = pin.sound ?? emptySound();
  const picker = useRef<HTMLInputElement>(null);
  const paste = work.pasted[pin.id] ?? null;
  const voice = work.voices[pin.id] ?? (s.voice || TTS_DEFAULT_VOICE);
  const busy = work.service.busy;
  const fileRow = s.file && (
    <p className="acc-row">
      <span className="setp__file" data-testid="image-sound-name">
        {s.file.name}
      </span>
      <IconButton
        icon="close"
        label="Gỡ âm"
        data-testid="image-sound-remove"
        onClick={() => void work.dropSound(pin.id)}
      />
    </p>
  );
  const running = (busy === 'audio' || busy === 'script') && (
    <p className="acc-row">
      <Running tid="image-sound" text="Đang xử lý…" onCancel={work.service.cancel} />
    </p>
  );
  return (
    <div className="setp__body">
      <NameField work={work} pin={pin} />
      <p className="acc-row">
        <Button
          tid="image-sound-upload"
          aria-pressed={s.mode === 'upload'}
          disabled={!work.idle}
          onClick={() => picker.current?.click()}
        >
          {busy === 'file' ? 'Đang tải…' : 'Tải Audio'}
        </Button>
        <Button
          tid="image-sound-gen"
          aria-pressed={s.mode === 'gen'}
          disabled={!work.idle}
          onClick={() => void work.toGen(pin.id)}
        >
          Gen Audio
        </Button>
      </p>
      <input
        ref={picker}
        type="file"
        hidden
        accept="audio/*,.mp3,.m4a,.wav,.ogg"
        data-testid="image-sound-file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) work.loadSound(pin.id, f);
        }}
      />
      {!work.ready && <p className="acc-muted">{NO_KEY}</p>}
      {s.mode === 'upload' && s.file && (
        <>
          {fileRow}
          <h4 className="acc-h3">Script</h4>
          <p className="acc-row">
            {s.lines.length ? (
              <Button tid="image-script-remove" onClick={() => void work.dropScript(pin.id)}>
                Xoá script
              </Button>
            ) : (
              <Button
                tid="image-script-auto"
                disabled={!work.idle || !work.ready}
                onClick={() => void work.makeScript(pin.id, 'auto')}
              >
                Tạo script tự động
              </Button>
            )}
            <Button
              tid="image-script-paste"
              aria-pressed={paste !== null}
              disabled={!work.idle || !work.ready}
              onClick={() => work.setPaste(pin.id, paste === null ? '' : null)}
            >
              Dán chữ có sẵn
            </Button>
          </p>
          {running}
          {paste !== null ? (
            <div className="setp__body" data-own-undo>
              <textarea
                className="ui-input ops-note-input"
                aria-label="Chữ dán"
                placeholder="Dán chữ vào đây"
                value={paste}
                data-testid="image-paste"
                onChange={(e) => work.setPaste(pin.id, e.target.value)}
              />
              <p className="acc-row">
                <Button
                  tid="image-align"
                  disabled={!work.idle || !paste.trim()}
                  onClick={() => void work.makeScript(pin.id, 'paste')}
                >
                  Canh thời gian theo âm
                </Button>
              </p>
            </div>
          ) : s.lines.length ? (
            <Cells work={work} pin={pin} />
          ) : (
            <p className="acc-muted">Chưa có script.</p>
          )}
        </>
      )}
      {s.mode === 'gen' && (
        <>
          <label className="ops-field">
            <span className="ops-field__label">Script</span>
            <textarea
              className="ui-input ops-note-input"
              maxLength={TTS_MAX_CHARS}
              placeholder="Nhập chữ cần đọc"
              value={s.text}
              data-testid="image-sound-text"
              data-set={`${pin.id}:text`}
              onFocus={() => work.focusField(pin.id, 'text')}
              onChange={(e) => {
                const text = e.target.value;
                work.patchSound(pin.id, (x) => ({ ...x, text }));
              }}
            />
          </label>
          <p className="acc-row">
            <select
              className="ui-input img-voice"
              aria-label="Giọng đọc"
              value={voice}
              disabled={!work.idle}
              data-testid="image-sound-voice"
              onChange={(e) => work.setVoice(pin.id, e.target.value)}
            >
              {TTS_VOICES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
            <Button
              tid="image-sound-make"
              disabled={!work.idle || !work.ready || !s.text.trim()}
              onClick={() => void work.makeSound(pin.id)}
            >
              Gen
            </Button>
          </p>
          {running}
          {s.file ? (
            <>
              {fileRow}
              {soundStale(s) && <p className="aud-error">Âm không còn khớp với Script.</p>}
              <h4 className="acc-h3">Dòng đã canh thời gian</h4>
              <Cells work={work} pin={pin} />
            </>
          ) : (
            <p className="acc-muted">Chưa có âm.</p>
          )}
        </>
      )}
    </div>
  );
}

function QuizItem({ work, pin }: { work: SetWork; pin: SetPin }) {
  const { draft, sel } = work;
  const q = questionOf(draft, pin.id);
  const open = sel.open.includes(pin.id);
  const label = pinLabel(draft, pin);
  const many = work.qtype === 'many';
  const marks = q ? [q.answer].flat() : [];
  const options = q?.options ?? Array<string>(OPTION_COUNT).fill('');
  const missing = quizMissing(draft, pin.id);
  const set = (patch: Parameters<typeof setQuestion>[2]) =>
    work.apply((d) => setQuestion(d, pin.id, patch));
  return (
    <section
      className="setp__item"
      data-item={pin.id}
      data-testid="image-question"
      data-on={sel.pin === pin.id ? '1' : undefined}
    >
      <div className="setp__head">
        <button
          type="button"
          className="setp__qtwist"
          aria-expanded={open}
          aria-label={`Thu, thả ${label}`}
          data-testid="image-pin-row"
          onClick={() => work.toggleOpen(pin.id)}
        >
          <span aria-hidden="true">{open ? '▾' : '▸'}</span> {label}
        </button>
        <Clearable on={!!q?.q} onClear={() => set({ q: '' })}>
          <input
            className="ui-input"
            aria-label={`Câu hỏi ${label}`}
            placeholder="Câu hỏi"
            value={q?.q ?? ''}
            data-testid="image-q"
            data-set={`${pin.id}:q`}
            onFocus={() => work.focusField(pin.id, 'q')}
            onChange={(e) => set({ q: e.target.value })}
          />
        </Clearable>
        <IconButton
          icon="trash"
          label={`Xóa ${label}`}
          data-testid="image-pin-remove"
          onClick={() => void work.removePin(pin.id)}
        />
      </div>
      {open && (
        <>
          {options.map((o, k) => (
            <label key={k} className="aud-option">
              <input
                type={many ? 'checkbox' : 'radio'}
                name={`answer-${pin.id}`}
                aria-label={`${label}: ${'ABCD'[k]} là đáp án đúng`}
                checked={marks.includes(k)}
                onChange={() => work.apply((d) => markAnswer(d, pin.id, k))}
              />
              <span>{'ABCD'[k]}</span>
              <Clearable
                on={!!o}
                onClear={() => set({ options: options.map((x, j) => (j === k ? '' : x)) })}
              >
                <input
                  className="ui-input"
                  aria-label={`${label}, đáp án ${'ABCD'[k]}`}
                  value={o}
                  data-testid="image-opt"
                  data-set={`${pin.id}:opt:${k}`}
                  onFocus={() => work.focusField(pin.id, `opt:${k}`)}
                  onChange={(e) =>
                    set({ options: options.map((x, j) => (j === k ? e.target.value : x)) })
                  }
                />
              </Clearable>
              <IconButton
                icon="trash"
                label={`Xóa đáp án ${'ABCD'[k]} của ${label}`}
                disabled={options.length <= AUDIO_MIN_OPTIONS}
                data-testid="image-opt-drop"
                onClick={() =>
                  void ask(
                    `Xóa đáp án ${'ABCD'[k]}?`,
                    'Các đáp án sau dồn lên.',
                    'Xóa đáp án',
                  ).then((ok) => ok && work.apply((d) => removeOption(d, pin.id, k)))
                }
              />
            </label>
          ))}
          {options.length < OPTION_COUNT && (
            <p className="acc-row">
              <Button tid="image-opt-add" onClick={() => set({ options: [...options, ''] })}>
                + Thêm đáp án
              </Button>
            </p>
          )}
        </>
      )}
      {missing && <p className="aud-error">Chưa đủ: {missing.toLowerCase()}</p>}
    </section>
  );
}

function QuizTop({ work }: { work: SetWork }) {
  const source = !!setTexts(work.draft).length;
  return (
    <>
      <div className="setp__quiz">
        <select
          className="ui-input"
          aria-label="Số câu"
          value={work.count}
          data-testid="image-count"
          onChange={(e) => work.setCount(Number(e.target.value))}
        >
          {SUGGEST_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n} câu
            </option>
          ))}
        </select>
        <select
          className="ui-input"
          aria-label="Độ khó"
          value={work.level}
          data-testid="image-level"
          onChange={(e) => work.setLevel(e.target.value as SuggestLevel)}
        >
          {(Object.keys(LEVEL_NAME) as SuggestLevel[]).map((k) => (
            <option key={k} value={k}>
              {LEVEL_NAME[k]}
            </option>
          ))}
        </select>
        <select
          className="ui-input"
          aria-label="Dạng câu (cả bài)"
          value={work.qtype}
          data-testid="image-qtype"
          onChange={(e) => void work.setQtype(e.target.value as QuestionType)}
        >
          {(Object.keys(TYPE_NAME) as QuestionType[]).map((k) => (
            <option key={k} value={k}>
              {TYPE_NAME[k]}
            </option>
          ))}
        </select>
      </div>
      <p className="acc-row">
        {work.service.busy === 'quiz' ? (
          <Running tid="image-quiz" text="Đang tạo câu hỏi…" onCancel={work.service.cancel} />
        ) : (
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!work.idle || !work.ready || !source}
            data-testid="image-suggest"
            onClick={() => void work.suggest()}
          >
            Gen Quiz
          </button>
        )}
      </p>
      {!work.ready ? (
        <p className="acc-muted">{NO_KEY}</p>
      ) : (
        !source && <p className="acc-muted">Gen Quiz cần chữ ở một icon Info.</p>
      )}
    </>
  );
}

function MapTab({
  work,
  theme,
  mapUrl,
  pick,
}: {
  work: SetWork;
  theme: Theme;
  mapUrl: string | null;
  pick: MapPick;
}) {
  const maps = pinsOfKind(work.picture, 'map');
  const target = work.sel.mapPick;
  const current = maps.find((p) => p.id === target);
  const head = (p: SetPin) => (
    <>
      <div className="setp__head">
        <b className="aud-grow">Map</b>
        <IconButton
          icon="trash"
          label="Bỏ bản đồ"
          data-testid="image-pin-remove"
          onClick={() => void work.removePin(p.id)}
        />
      </div>
      <NameField work={work} pin={p} />
    </>
  );
  if (target)
    return (
      <div className="setp__body">
        {current && head(current)}
        <MapControls pick={pick} onCancel={() => work.pickMap(null)} onUse={work.useMap} />
      </div>
    );
  if (!maps.length)
    return (
      <div className="setp__body">
        <p className="acc-muted">Chưa chọn vị trí.</p>
        <p className="acc-row">
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            data-testid="image-place"
            onClick={() => work.pickMap('new')}
          >
            Chọn vị trí
          </button>
        </p>
      </div>
    );
  // Bài cũ có thể có nhiều bản đồ trên một ảnh: giữ đủ, sửa và xóa được.
  return (
    <>
      {maps.map((p) => {
        const view: MapBox | null = p.map?.view ?? null;
        return (
          <section className="setp__item" key={p.id} data-item={p.id} data-testid="image-item">
            {head(p)}
            <span className="ops-field__label">Xem trước (đúng như khi dạy)</span>
            {view ? (
              <div className="setp__map">
                <MapView
                  key={JSON.stringify([view, p.map?.country])}
                  still
                  styleUrl={mapUrl}
                  view={view}
                  marker={p.map?.marker}
                  country={p.map?.country}
                  markerColor={pinColors(theme).kinds.quiz.bg}
                />
              </div>
            ) : (
              <p className="acc-muted">Chưa chọn vị trí.</p>
            )}
            <span className="acc-muted">
              {p.map?.marker ? `Ghim: ${p.map.marker.lat}, ${p.map.marker.lng}` : 'Không có ghim'}
            </span>
            <p className="acc-row">
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                data-testid="image-place"
                onClick={() => work.pickMap(p.id)}
              >
                {view ? 'Sửa vị trí, tầm nhìn' : 'Chọn vị trí'}
              </button>
            </p>
          </section>
        );
      })}
    </>
  );
}

export function SetKinds({
  work,
  theme,
  mapUrl,
  pick,
}: {
  work: SetWork;
  theme: Theme;
  mapUrl: string | null;
  pick: MapPick;
}) {
  const tab = work.sel.tab;
  if (tab === 'map') return <MapTab work={work} theme={theme} mapUrl={mapUrl} pick={pick} />;
  const list = pinsOfKind(work.picture, tab);
  return (
    <>
      {tab === 'quiz' && <QuizTop work={work} />}
      {!list.length && (
        <p className="acc-muted">
          Ảnh này chưa có {tab === 'quiz' ? 'câu hỏi' : tab === 'info' ? 'Info' : 'Audio'}.
        </p>
      )}
      {list.map((p) =>
        tab === 'quiz' ? (
          <QuizItem key={p.id} work={work} pin={p} />
        ) : (
          <SetItem key={p.id} work={work} pin={p}>
            {tab === 'info' ? (
              <SetInfoFields work={work} pin={p} theme={theme} />
            ) : (
              <SoundFields work={work} pin={p} />
            )}
          </SetItem>
        ),
      )}
      <SetAdd work={work} kind={tab} />
    </>
  );
}
