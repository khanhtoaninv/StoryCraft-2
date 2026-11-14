// Mục "Tạo âm từ script" của đối tượng Audio trên Panel (Gen Âm, SPEC §12.4 bản 1.4): nhập / dán chữ,
// chọn giọng, bấm Tạo âm → OpenAI đọc thành tệp mp3, gán cho đối tượng; chữ thành script nhập tay.
import { useState } from 'react';
import { TTS_DEFAULT_VOICE, TTS_MAX_CHARS, TTS_VOICES } from '../core/tts';
import type { Obj } from '../core/types';
import { plainText } from '../lecture/rich';
import { confirmDialog } from '../ui/overlay';
import { store } from './ctx';
import { cancelScript, generateSpeech, speechKey, useScriptRunning } from './scriptOps';

/** Chữ ban đầu: script của tệp âm đang gán (nếu có), mỗi dòng một dòng. */
function initialText(src: unknown): string {
  if (typeof src !== 'string' || !src.startsWith('asset:')) return '';
  const lines = store.course.library[src.slice(6)]?.script?.lines ?? [];
  return lines.map((l) => plainText(l.html)).join('\n');
}

export function SpeechSection({ o }: { o: Obj }) {
  const src = o.config?.src;
  const [text, setText] = useState(() => initialText(src));
  const [voice, setVoice] = useState<string>(TTS_DEFAULT_VOICE);
  const busy = useScriptRunning(speechKey(o.id));
  const n = text.trim().length;
  const over = n > TTS_MAX_CHARS;

  const run = async () => {
    if (typeof src === 'string' && src) {
      const r = await confirmDialog({
        title: 'Thay âm đang có?',
        body: 'Âm mới sẽ thay âm đang gán cho nút Audio. Tệp cũ vẫn còn trong thư viện; hoàn tác được bằng Ctrl Z.',
        confirmLabel: 'Tạo và thay',
      });
      if (!r.ok) return;
    }
    await generateSpeech(o.id, text, voice);
  };

  return (
    <div className="pn-speech" data-testid="tts-section">
      <h4 className="pn-subhead">Tạo âm từ script</h4>
      <textarea
        className="ui-input pn-text"
        aria-label="Chữ để tạo âm"
        rows={4}
        placeholder="Nhập hoặc dán lời cần đọc…"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="pn-speech__row">
        <select
          className="ui-input"
          aria-label="Giọng đọc"
          value={voice}
          onChange={(e) => setVoice(e.target.value)}
        >
          {TTS_VOICES.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
        <span
          className="pn-speech__count"
          data-testid="tts-count"
          data-over={over ? '1' : undefined}
        >
          {n} / {TTS_MAX_CHARS}
        </span>
      </div>
      {busy ? (
        <div className="pn-speech__row">
          <span className="pn-static" role="status">
            Đang tạo âm…
          </span>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => cancelScript(speechKey(o.id))}
          >
            Hủy
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="ui-btn ui-btn--primary pn-wide"
          data-testid="tts-generate"
          disabled={!n || over}
          title={over ? `Tối đa ${TTS_MAX_CHARS} ký tự` : undefined}
          onClick={() => void run()}
        >
          Tạo âm
        </button>
      )}
      <p className="pn-note">
        {over
          ? `Chữ dài quá ${TTS_MAX_CHARS} ký tự: hãy chia nhỏ (không gửi đi).`
          : 'Chữ được gửi tới OpenAI (dùng khóa ở mục Script). Có âm rồi bấm Tạo script để chữ chạy theo âm.'}
      </p>
    </div>
  );
}
