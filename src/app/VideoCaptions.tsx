// Thẻ "Phụ đề CC" của màn sửa Video (SPEC §12.4): cùng một bản chữ với thẻ Script, ngắt cụm riêng. Enter ngắt cụm
// tại con trỏ, Backspace ở đầu cụm nối với cụm trước trong cùng câu (không nối qua hai câu). Sửa chữ ở đây giữ
// nguyên chỗ ngắt của câu.
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  breakChunk,
  breaksOf,
  chunksOf,
  joinChunk,
  lineTokens,
  type VideoLine,
} from '../core/videoKit';
import { clock } from './partsEdit';

/** Ô đang gõ: câu, từ đầu cụm và chữ đang hiện (giữ dấu cách vừa gõ). */
interface Typing {
  line: number;
  from: number;
  value: string;
}

export function VideoCaptions({
  lines,
  onChange,
}: {
  lines: VideoLine[];
  onChange: (next: VideoLine[]) => void;
}) {
  const box = useRef<HTMLOListElement>(null);
  const [typing, setTyping] = useState<Typing | null>(null);
  const [caret, setCaret] = useState<{ key: string; at: number } | null>(null);
  useEffect(() => {
    if (!caret) return;
    const el = box.current?.querySelector<HTMLInputElement>(`[data-chunk="${caret.key}"]`);
    el?.focus();
    el?.setSelectionRange(caret.at, caret.at);
  }, [caret]);
  const put = (i: number, line: VideoLine) => onChange(lines.map((l, k) => (k === i ? line : l)));

  /** Thay chữ của một cụm; chỗ ngắt phía sau dời theo số từ thêm / bớt. */
  const write = (i: number, from: number, to: number, value: string) => {
    setTyping({ line: i, from, value });
    const words = lineTokens(value);
    // Xóa hết chữ: chờ gõ tiếp, rời ô mới bỏ cụm.
    if (!words.length) return;
    commit(i, from, to, words);
  };
  const commit = (i: number, from: number, to: number, words: string[]) => {
    const line = lines[i];
    const all = lineTokens(line.html);
    const delta = words.length - (to - from);
    const next = [...all.slice(0, from), ...words, ...all.slice(to)];
    const cc = breaksOf(line).flatMap((b) => (b <= from ? [b] : b >= to ? [b + delta] : []));
    put(i, { ...line, html: next.join(' '), cc });
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>, i: number, from: number) => {
    const el = e.currentTarget;
    const at = el.selectionStart ?? 0;
    if (e.key === 'Enter') {
      e.preventDefault();
      const word = from + lineTokens(el.value.slice(0, at)).length;
      const next = breakChunk(lines[i], word);
      if (next === lines[i]) return;
      setTyping(null);
      put(i, next);
      setCaret({ key: `${i}:${word}`, at: 0 });
    } else if (e.key === 'Backspace' && from > 0 && at === 0 && el.selectionEnd === 0) {
      e.preventDefault();
      const prev = [0, ...breaksOf(lines[i]).filter((b) => b < from)].at(-1)!;
      const end = lineTokens(lines[i].html).slice(prev, from).join(' ').length;
      setTyping(null);
      put(i, joinChunk(lines[i], from));
      setCaret({ key: `${i}:${prev}`, at: end });
    }
  };

  return (
    <ol className="aud-lines vid-captions" data-testid="video-captions" ref={box}>
      {lines.map((l, i) => {
        const words = lineTokens(l.html);
        return (
          <li key={i} className="vid-captions__line">
            <span className="aud-time">{l.t1 > l.t0 ? clock(l.t0) : '—'}</span>
            <span className="vid-captions__chunks">
              {chunksOf(l).map(([from, to], k) => {
                const mine = typing?.line === i && typing.from === from;
                return (
                  <input
                    key={from}
                    className="ui-input"
                    aria-label={`Câu ${i + 1}, cụm phụ đề ${k + 1}`}
                    data-chunk={`${i}:${from}`}
                    data-testid="video-chunk"
                    value={mine ? typing.value : words.slice(from, to).join(' ')}
                    onKeyDown={(e) => onKey(e, i, from)}
                    onChange={(e) => write(i, from, to, e.target.value)}
                    onBlur={() => {
                      if (!mine) return;
                      setTyping(null);
                      if (!lineTokens(typing.value).length) commit(i, from, to, []);
                    }}
                  />
                );
              })}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
