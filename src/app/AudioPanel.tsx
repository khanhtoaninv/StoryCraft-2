// Panel của màn sửa Audio (SPEC §11.8 "Audio: theo §11.8"): ba thẻ Âm thanh · Ảnh · Quiz, có đủ mọi thuộc tính và
// lệnh. Trong thẻ, từ trên xuống: nút của phần, mục đang chọn, danh sách. Script: ô chữ của mọi dòng.
import { useEffect, useLayoutEffect, useRef } from 'react';
import {
  audioQuestionError,
  AUDIO_MIN_OPTIONS,
  CROP_ZOOM_MAX,
  MAX_QUESTIONS,
} from '../core/audioKit';
import { lineCell, type LineCommands } from './audioLines';
import * as ops from './audioOps';
import { clock, QuestionFields, QuizSettings, Running } from './partsEdit';
import type { AudioWork } from './useAudioWork';

const NO_KEY = 'Admin chưa nhập khóa dịch vụ nên chưa tạo script, gợi ý câu hỏi được.';

function Button({
  tid,
  danger,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { tid: string; danger?: boolean }) {
  return (
    <button
      type="button"
      className={danger ? 'ui-btn ui-btn--danger-line' : 'ui-btn ui-btn--line'}
      data-testid={tid}
      {...rest}
    />
  );
}

function List({
  items,
  at,
  tid,
  onPick,
}: {
  items: { key: string; text: string; warn?: string | null }[];
  at: number;
  tid: string;
  onPick: (i: number) => void;
}) {
  return (
    <>
      <h3 className="acc-h3">Danh sách ({items.length})</h3>
      <ol className="aud-list">
        {items.map((x, i) => (
          <li key={x.key}>
            <button
              type="button"
              className="aud-item"
              aria-current={i === at}
              data-testid={tid}
              title={x.warn ?? undefined}
              onClick={() => onPick(i)}
            >
              <span>
                {i + 1}. {x.text || '(chưa có chữ)'}
              </span>
              {x.warn && <span className="aud-item__warn">Chưa đủ</span>}
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}

/** Ô chữ của mọi dòng: bấm dòng trên khung thì ô tương ứng sáng; Enter ngắt, Backspace ở đầu ô gộp. */
function Cells({ work, cmd }: { work: AudioWork; cmd: LineCommands }) {
  const { lines, sel } = work;
  const list = useRef<HTMLOListElement>(null);
  // Ô cao vừa nội dung.
  useLayoutEffect(() => {
    list.current?.querySelectorAll('textarea').forEach((el) => {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight + 2}px`;
    });
  });
  // Chọn một dòng (hay sau một lệnh): cuộn tới ô, đặt con trỏ nếu được yêu cầu.
  useEffect(() => {
    const caret = cmd.takeCaret();
    const el = lineCell(caret?.line ?? sel.line);
    if (!el) return;
    if (caret) {
      el.focus({ preventScroll: true });
      el.setSelectionRange(caret.from, caret.to);
    }
    if (!sel.file) el.scrollIntoView({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work.moves]);
  return (
    <ol className="aud-cells" ref={list} data-testid="audio-cells">
      {lines.map((l, i) => (
        <li key={i} data-on={!sel.file && i === sel.line ? '1' : undefined}>
          <span className="aud-time">{l.t1 > l.t0 ? clock(l.t0) : '—'}</span>
          <textarea
            className="ui-input"
            rows={1}
            aria-label={`Dòng ${i + 1}`}
            data-row={i}
            data-testid="audio-cell"
            value={l.html}
            onFocus={() => {
              if (sel.file || sel.line !== i) work.select({ line: i, file: false, quick: false });
            }}
            onChange={(e) => work.apply((d) => ops.setLine(d, i, e.target.value))}
            onKeyDown={(e) => {
              const el = e.currentTarget;
              if (e.nativeEvent.isComposing) return;
              if (e.key === 'Enter') {
                e.preventDefault();
                cmd.split(el);
              } else if (e.key === 'Backspace' && i > 0 && !el.selectionStart && !el.selectionEnd) {
                e.preventDefault();
                cmd.merge(i);
              }
            }}
          />
          {!l.html.trim() && <p className="aud-error">Dòng trống: bỏ khi áp dụng.</p>}
        </li>
      ))}
    </ol>
  );
}

function SoundTab({ work, cmd }: { work: AudioWork; cmd: LineCommands }) {
  const { lines, sel, paste, draft } = work;
  return (
    <>
      <div className="aud-block" data-on={sel.file ? '1' : undefined}>
        <h3 className="acc-h3">{sel.file ? 'Đang chọn: tệp âm' : 'Tệp âm'}</h3>
        <p className="acc-row">
          <b className="aud-grow" data-testid="audio-file-name">
            {work.fileName}
          </b>
          <Button tid="audio-replace" disabled={!work.idle} onClick={work.openAudioDialog}>
            {work.busy === 'file' ? 'Đang tải…' : 'Đổi tệp'}
          </Button>
        </p>
      </div>
      <h3 className="acc-h3">Script</h3>
      {work.busy === 'script' ? (
        <p className="acc-row">
          <Running tid="audio" text="Đang tạo script…" onCancel={work.cancel} />
        </p>
      ) : (
        <p className="acc-row">
          {draft.script ? (
            <Button
              tid="audio-script-remove"
              danger
              disabled={!work.idle}
              onClick={() => void work.removeScript()}
            >
              Xoá script
            </Button>
          ) : (
            <Button
              tid="audio-script-auto"
              disabled={!work.idle || !work.ready}
              onClick={() => void work.makeScript('auto')}
            >
              Tạo script tự động
            </Button>
          )}
          <Button
            tid="audio-script-paste"
            disabled={!work.idle || !work.ready}
            aria-expanded={paste !== null}
            onClick={() => work.setPaste(paste === null ? '' : null)}
          >
            Dán chữ có sẵn
          </Button>
        </p>
      )}
      {work.noKey && (
        <p className="acc-muted" data-testid="audio-no-stt">
          {NO_KEY}
        </p>
      )}
      {paste !== null ? (
        <>
          <p className="acc-muted">Dán chữ vào ô trên khung, rồi canh thời gian.</p>
          <Button
            tid="audio-paste-go"
            disabled={!work.idle || !work.ready || !paste.trim()}
            onClick={() => void work.makeScript('paste')}
          >
            Canh thời gian theo âm
          </Button>
        </>
      ) : !lines.length ? (
        <p className="acc-muted">Chưa có script.</p>
      ) : (
        <Cells work={work} cmd={cmd} />
      )}
    </>
  );
}

function ImageTab({ work }: { work: AudioWork }) {
  const { draft } = work;
  const crop = ops.cropOf(draft);
  return (
    <div data-intake-to='[data-testid="audio-image-file"]'>
      <p className="acc-row">
        <Button tid="audio-image-pick" disabled={!work.idle} onClick={work.openImageDialog}>
          {work.busy === 'image' ? 'Đang tải…' : 'Tải ảnh'}
        </Button>
        {draft.image && (
          <Button
            tid="audio-image-remove"
            danger
            disabled={!work.idle}
            onClick={() => void work.removeImage()}
          >
            Gỡ ảnh
          </Button>
        )}
      </p>
      {!draft.image ? (
        <p className="acc-muted">
          Chưa có ảnh. Một ảnh đại diện cho bài nghe. Thả hoặc dán ảnh vào đây cũng được.
        </p>
      ) : (
        <>
          <h3 className="acc-h3">Đang chọn: {draft.image.name}</h3>
          <label className="aud-zoom">
            Phóng
            <input
              type="range"
              min={1}
              max={CROP_ZOOM_MAX}
              step={0.05}
              value={crop.zoom}
              data-testid="audio-crop-zoom"
              onChange={(e) => work.apply((d) => ops.setCrop(d, { zoom: Number(e.target.value) }))}
            />
            <span className="aud-time">{Math.round(crop.zoom * 100)} %</span>
          </label>
          <p className="acc-row">
            <Button
              tid="audio-crop-reset"
              disabled={ops.isCentered(draft)}
              onClick={() => work.apply((d) => ops.setCrop(d, { x: 50, y: 50, zoom: 1 }))}
            >
              Đặt lại
            </Button>
          </p>
          <p className="acc-muted">
            Ảnh luôn vừa ngang khung, không nhỏ hơn khung. Nháy đúp ảnh trên khung để phóng và dời.
            Ảnh gốc giữ nguyên.
          </p>
        </>
      )}
    </div>
  );
}

function QuizTab({ work }: { work: AudioWork }) {
  const { draft, quiz, sel, lines } = work;
  const q = quiz[sel.qi];
  return (
    <>
      <p className="acc-row">
        <Button
          tid="audio-add-question"
          disabled={quiz.length >= MAX_QUESTIONS}
          onClick={work.addQuestion}
        >
          + Thêm câu
        </Button>
      </p>
      <div className="aud-suggest aud-settings">
        <QuizSettings
          tid="audio"
          count={work.count}
          setCount={work.setCount}
          level={work.level}
          setLevel={work.setLevel}
          type={draft.qtype}
          onType={(t) => void work.setType(t)}
        />
      </div>
      <p className="acc-row">
        {work.busy === 'quiz' ? (
          <Running tid="audio" text="Đang tạo câu hỏi…" onCancel={work.cancel} />
        ) : (
          <Button
            tid="audio-suggest"
            disabled={!work.idle || !draft.script || !work.ready}
            title={draft.script ? undefined : 'Cần có script'}
            onClick={() => void work.suggest()}
          >
            Gợi ý câu hỏi từ script
          </Button>
        )}
      </p>
      {work.noKey && <p className="acc-muted">{NO_KEY}</p>}
      {!q ? (
        <p className="acc-muted">Chưa có câu hỏi nào.</p>
      ) : (
        <>
          <div className="aud-one" data-testid="audio-selected">
            <QuestionFields
              key={q.id}
              tid="audio"
              q={q}
              no={sel.qi + 1}
              type={draft.qtype}
              lines={lines}
              onChange={(p) =>
                work.apply((d) => ({
                  ...d,
                  quiz: d.quiz.map((x) => (x.id === q.id ? { ...x, ...p } : x)),
                }))
              }
              onDrop={() => void work.removeQuestion(sel.qi)}
              onRegen={draft.script && work.ready ? () => void work.suggest(q) : undefined}
              regenOff={!work.idle}
              error={audioQuestionError(q)}
              clearable
              marked={sel.opt}
              onFocusField={(opt) => {
                if (opt !== sel.opt) work.select({ opt, quick: false });
              }}
              minOptions={AUDIO_MIN_OPTIONS}
              onAddOption={() => work.addOption(sel.qi)}
              onDropOption={(k) => void work.removeOption(sel.qi, k)}
            />
          </div>
          <List
            tid="audio-question"
            at={sel.qi}
            items={quiz.map((x) => ({ key: x.id, text: x.q, warn: audioQuestionError(x) }))}
            onPick={(i) => work.select({ qi: i, opt: null, quick: false })}
          />
        </>
      )}
    </>
  );
}

export function AudioPanel({ work, cmd }: { work: AudioWork; cmd: LineCommands }) {
  if (work.sel.tab === 'image') return <ImageTab work={work} />;
  if (work.sel.tab === 'quiz') return <QuizTab work={work} />;
  return <SoundTab work={work} cmd={cmd} />;
}
