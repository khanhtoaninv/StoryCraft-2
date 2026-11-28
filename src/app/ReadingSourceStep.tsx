// Bước 1 của Reading (SPEC §11.7): bài gốc, Nguồn, ước lượng cấp, chuyển cấp, và chọn bài đọc.
import { useEffect, useRef, useState } from 'react';
import {
  bodyText,
  countWords,
  hasBody,
  marksIn,
  sentencesOf,
  SOURCE_MAX,
  syncVocab,
  TARGETS,
  TEXT_MAX,
  textToBlocks,
  type TargetLevel,
} from '../core/readingKit';
import { newId } from '../core/ids';
import { toast } from '../ui/overlay';
import { takeSourceFocus } from './editEntry';
import { ask, Running } from './partsEdit';
import type { ReadingStep } from './readingDraft';

/** Bản chuyển cấp chờ xác nhận: chữ nhiều dòng, sửa được. */
export interface Rewrite {
  level: TargetLevel;
  text: string;
}

function stats(text: string) {
  const blocks = textToBlocks(text);
  const body = sentencesOf(blocks.filter((b) => !b.h));
  const words = countWords(bodyText(blocks.filter((b) => !b.h)));
  return { words, per: body.length ? Math.round(words / body.length) : 0 };
}

export function ReadingSourceStep({
  lib,
  id,
  draft,
  setDraft,
  service,
  ready,
  rewrite,
  setRewrite,
}: ReadingStep & { rewrite: Rewrite | null; setRewrite: (v: Rewrite | null) => void }) {
  const { busy, call, cancel } = service;
  const idle = busy === null;
  const [level, setLevel] = useState<TargetLevel>(rewrite?.level ?? 'A2');
  const source = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (takeSourceFocus(id)) source.current?.focus();
  }, [id]);
  const original = draft.original.trim();

  const estimate = () =>
    call(
      'level',
      (signal) => lib.readingLevel(id, draft.original, signal),
      (r) => setDraft((d) => ({ ...d, level: r.level })),
    );
  const convert = (to: TargetLevel) =>
    call(
      'rewrite',
      (signal) => lib.readingRewrite(id, draft.original, to, signal),
      (r) => setRewrite({ level: to, text: r.text }),
    );

  /** Đặt bài đọc; đang có bài thì hỏi, nêu rõ phần bị ảnh hưởng. */
  const use = async (text: string, bodyLevel: string | undefined) => {
    const blocks = textToBlocks(text);
    if (!blocks.length) return toast('Bài đang trống.', 'warn');
    if (bodyText(blocks).length > TEXT_MAX)
      return toast(`Bài đọc tối đa ${TEXT_MAX} ký tự.`, 'warn');
    if (hasBody(draft.blocks)) {
      const hidden = draft.blocks.some((b) =>
        marksIn(b.runs.map((r) => r.t).join('')).some((m) => m.kind === 'hidden'),
      );
      const effects = [
        draft.audio ? 'Âm sẽ không còn khớp.' : '',
        draft.vocab.length || hidden ? 'Từ mới, từ ẩn của bản cũ bị bỏ.' : '',
        draft.quiz.some((q) => q.evidence?.length) ? 'Câu dẫn chứng cần chọn lại.' : '',
        draft.quiz.length ? 'Câu hỏi được giữ.' : '',
      ].filter(Boolean);
      const ok = await ask(
        'Thay bài đọc đang có?',
        effects.join(' ') || 'Bài đọc hiện tại được thay.',
        'Thay bài đọc',
      );
      if (!ok) return;
    }
    setDraft((d) => ({
      ...d,
      blocks,
      bodyLevel,
      vocab: syncVocab(blocks, [], () => newId('v')),
    }));
    setRewrite(null);
    toast('Đã đặt bài đọc. Xem ở bước 3, rồi bấm "Lưu".');
  };

  const target = rewrite ? TARGETS.find((t) => t.level === rewrite.level)! : null;
  const now = rewrite ? stats(rewrite.text) : null;
  return (
    <div className="rd-two">
      <section className="rd-pane" aria-label="Bài gốc">
        <p className="acc-row">
          <b>Bài gốc</b>
          <span className="acc-muted">{countWords(draft.original)} từ</span>
          <span className="aud-grow" />
          {draft.level && (
            <span className="rd-level" data-testid="reading-level">
              {draft.level} · ước lượng
            </span>
          )}
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!idle || !ready || !original}
            data-testid="reading-estimate"
            onClick={estimate}
          >
            {draft.level ? 'Đánh giá lại' : 'Đánh giá'}
          </button>
          {busy === 'level' && <Running tid="reading" text="Đang đánh giá…" onCancel={cancel} />}
        </p>
        <label className="acc-field">
          <span>Nguồn (bắt buộc khi chia sẻ)</span>
          <input
            ref={source}
            className="ui-input"
            maxLength={SOURCE_MAX}
            placeholder="Tên báo, địa chỉ bài báo, ngày đăng"
            value={draft.source}
            data-testid="reading-source"
            onChange={(e) => setDraft((d) => ({ ...d, source: e.target.value }))}
          />
        </label>
        <textarea
          className="ui-input rd-original"
          aria-label="Chữ bài gốc"
          placeholder="Dán bài gốc tiếng Anh vào đây"
          maxLength={TEXT_MAX}
          value={draft.original}
          data-testid="reading-original"
          onChange={(e) => setDraft((d) => ({ ...d, original: e.target.value, level: undefined }))}
        />
        <div className="rd-levels" role="radiogroup" aria-label="Chuyển sang cấp (số từ)">
          {TARGETS.map((t) => (
            <button
              key={t.level}
              type="button"
              role="radio"
              aria-checked={level === t.level}
              className="rd-levelpick"
              data-testid={`reading-to-${t.level.replace(' ', '')}`}
              onClick={() => setLevel(t.level)}
            >
              <b>{t.level}</b>
              <span>{t.show}</span>
            </button>
          ))}
        </div>
        <p className="acc-row">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!idle || !ready || !original}
            data-testid="reading-convert"
            onClick={() => convert(level)}
          >
            Chuyển cấp
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!idle || !original}
            data-testid="reading-use-original"
            onClick={() => void use(draft.original, draft.level)}
          >
            Không chuyển, dùng bài gốc
          </button>
          {busy === 'rewrite' && (
            <Running tid="reading" text="Đang chuyển cấp…" onCancel={cancel} />
          )}
        </p>
      </section>
      <section className="rd-pane" aria-label="Bản chuyển cấp">
        {rewrite && target && now ? (
          <>
            <p className="acc-row">
              <b>Bản chuyển {rewrite.level}</b>
              <span className="rd-wait">Chờ xác nhận</span>
              <span className="aud-grow" />
              <span className="acc-muted" data-testid="reading-rewrite-stats">
                {now.words} / {target.show} từ · trung bình {now.per} từ mỗi câu
              </span>
            </p>
            {now.words < target.words[0] && (
              <p className="aud-error" role="status">
                Bản chuyển đạt {now.words} từ, ít hơn mức của cấp {rewrite.level}: bài gốc không đủ
                thông tin, app không thêm điều ngoài bài.
              </p>
            )}
            <textarea
              className="ui-input rd-original"
              aria-label="Chữ bản chuyển, sửa được"
              value={rewrite.text}
              data-testid="reading-rewrite-text"
              // Chữ ngoài bản nháp: Ctrl+Z do trình duyệt xử lý.
              data-own-undo
              onChange={(e) => setRewrite({ ...rewrite, text: e.target.value })}
            />
            <p className="acc-muted">
              Dòng bắt đầu bằng # là tên bài, ## là tiêu đề nhỏ. Chỉ dùng thông tin có trong bài
              gốc.
            </p>
            <p className="acc-row">
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={!idle || !ready || !original}
                data-testid="reading-reconvert"
                onClick={() => convert(rewrite.level)}
              >
                Chuyển lại
              </button>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={!idle}
                data-testid="reading-use-rewrite"
                onClick={() => void use(rewrite.text, rewrite.level)}
              >
                Dùng làm bài đọc
              </button>
            </p>
          </>
        ) : (
          <>
            <p className="acc-row">
              <b>Bài đọc hiện tại</b>
              {hasBody(draft.blocks) && (
                <span className="acc-muted">{countWords(bodyText(draft.blocks))} từ</span>
              )}
            </p>
            {hasBody(draft.blocks) ? (
              <>
                <div className="rd-current" data-testid="reading-current">
                  {draft.blocks.map((b, i) => (
                    <p key={i} data-h={b.h}>
                      {b.runs.map((r) => r.t).join('')}
                    </p>
                  ))}
                </div>
                <p className="acc-muted">Sửa chữ và trình bày ở bước 3.</p>
              </>
            ) : (
              <p className="acc-muted">
                Chưa có bài đọc. Dán bài gốc rồi bấm "Chuyển cấp" hoặc "Không chuyển, dùng bài gốc".
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
