// Gen Âm của đối tượng Audio trên Panel (SPEC §12.4 bản 1.4; bố cục lại theo kiểm tay 0.6.20–0.6.24 F1, F4):
// nút "Tạo âm…" nằm ngay dưới nút tải âm lên; bấm thì mở khối Script đầu vào, Giọng đọc và nút Gen.
// Gen → OpenAI đọc thành tệp mp3, gán cho nút Audio (tên tệp hiện ở dòng Tệp); chữ đầu vào thành
// script nhập tay của tệp mới (Script trình chiếu nằm riêng ở dưới). Một nút Audio chỉ có một âm:
// tải lên hoặc tạo âm, đổi sang cách kia thì phải gỡ âm đang có (có hỏi).
import { stripMarks } from '../core/scriptMask';
import { useState } from 'react';
import { TTS_DEFAULT_VOICE, TTS_MAX_CHARS, TTS_VOICES } from '../core/tts';
import type { Obj } from '../core/types';
import { plainText } from '../lecture/rich';
import { confirmDialog } from '../ui/overlay';
import { AiLoginNote, useAiAvailable } from './aiUse';
import { store } from './ctx';
import { setProps } from './commands';
import { assetName } from './panelKit';
import {
  cancelScript,
  generateSpeech,
  speechKey,
  useScriptRunning,
  type SpeechTarget,
} from './scriptOps';

/** Chữ ban đầu: script của tệp âm đang gán (nếu có), mỗi dòng một dòng. */
function initialText(src: unknown): string {
  if (typeof src !== 'string' || !src.startsWith('asset:')) return '';
  const lines = store.course.library[src.slice(6)]?.script?.lines ?? [];
  return stripMarks(lines.map((l) => plainText(l.html)).join('\n'));
}

/**
 * Nút Audio đang có âm thì hỏi gỡ âm đó trước khi tải lên / tạo âm mới (một nút một âm).
 * Trả về true khi được phép tiếp tục (chưa có âm, hoặc người dùng đồng ý gỡ).
 */
export async function confirmReplaceAudio(src: unknown, by: 'upload' | 'gen'): Promise<boolean> {
  if (typeof src !== 'string' || !src) return true;
  const r = await confirmDialog({
    title: 'Thay âm đang có?',
    body: `Mỗi chỗ gán âm chỉ có một âm. ${
      by === 'upload' ? 'Tải tệp mới' : 'Tạo âm mới'
    } sẽ gỡ âm đang có (${assetName(src)}) khỏi chỗ này. Tệp cũ vẫn còn trong thư viện; hoàn tác được bằng Ctrl Z.`,
    confirmLabel: by === 'upload' ? 'Gỡ và tải lên' : 'Gỡ và tạo âm',
    danger: true,
  });
  return r.ok;
}

/** Gỡ âm khỏi nút Audio (có hỏi); tệp vẫn ở thư viện. */
export async function removeAudioSrc(o: Obj) {
  const r = await confirmDialog({
    title: 'Gỡ âm khỏi nút Audio?',
    body: `Âm "${assetName(o.config?.src)}" sẽ được gỡ khỏi nút. Tệp vẫn còn trong thư viện; hoàn tác được bằng Ctrl Z.`,
    confirmLabel: 'Gỡ âm',
    danger: true,
  });
  if (!r.ok) return;
  setProps([o.id], { config: { ...o.config, src: null } });
}

/**
 * Khối Tạo âm của một chỗ gán âm. Mặc định là nút Audio (`config.src`); 0.6.26: dùng được cho âm
 * của Hình / Text (`audios`), Content Card và Quiz Card (đường dẫn trong dữ liệu card) qua `target`.
 * `tag` phân biệt các chỗ âm của cùng một đối tượng (trạng thái "đang tạo", hộp mở / đóng).
 */
export function SpeechSection({
  o,
  src = o.config?.src,
  target = { kind: 'config' },
  tag = '',
}: {
  o: Obj;
  src?: unknown;
  target?: SpeechTarget;
  tag?: string;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(() => initialText(src));
  const [voice, setVoice] = useState<string>(TTS_DEFAULT_VOICE);
  const busy = useScriptRunning(speechKey(o.id, tag));
  const ai = useAiAvailable();
  const n = text.trim().length;
  const over = n > TTS_MAX_CHARS;

  const run = async () => {
    if (!(await confirmReplaceAudio(src, 'gen'))) return;
    await generateSpeech(o.id, text, voice, target, tag);
  };

  if (!ai) return <AiLoginNote what="tạo âm từ chữ" />;
  if (!open && !busy)
    return (
      <button
        type="button"
        className="ui-btn ui-btn--line pn-wide"
        data-testid="tts-open"
        onClick={() => {
          setText((t) => t || initialText(src));
          setOpen(true);
        }}
      >
        Tạo âm…
      </button>
    );

  return (
    <div className="pn-speech" data-testid="tts-section">
      <div className="pn-speech__row">
        <h4 className="pn-subhead">Tạo âm</h4>
        <button
          type="button"
          className="pn-link"
          data-testid="tts-close"
          disabled={busy}
          onClick={() => setOpen(false)}
        >
          Đóng
        </button>
      </div>
      <textarea
        className="ui-input pn-text"
        aria-label="Script đầu vào"
        rows={4}
        placeholder="Nhập hoặc dán lời cần đọc…"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="pn-speech__row">
        <select
          className="ui-input"
          aria-label="Giọng đọc"
          title="Giọng đọc (Voice)"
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
            onClick={() => cancelScript(speechKey(o.id, tag))}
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
          Gen
        </button>
      )}
      <p className="pn-note">
        {over
          ? `Chữ dài quá ${TTS_MAX_CHARS} ký tự: hãy chia nhỏ (không gửi đi).`
          : 'Chữ được gửi tới OpenAI qua máy chủ. Gen xong, chữ này thành Script trình chiếu ở dưới.'}
      </p>
    </div>
  );
}
