// Khung nổi script của Audio trên phiếu PDF (SPEC §10.4, §11.7 "PDF"): nền tối 80 %, bấm dòng phát từ đó, A− A+,
// toàn màn hình, Esc đóng. Dòng đang đọc tô đậm theo giờ.
import { useEffect, useRef, useState } from 'react';
import type { AudioScript } from '../core/types';
import { Icon } from '../ui/Icon';

/** Chữ thuần của một dòng script (bỏ thẻ). */
export const lineText = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();

export function PdfScript({
  script,
  time,
  onSeek,
  onClose,
}: {
  script: AudioScript;
  time: number;
  onSeek: (t: number) => void;
  onClose: () => void;
}) {
  const [scale, setScale] = useState(1);
  const [full, setFull] = useState(false);
  const active = script.lines.findIndex((l) => time >= l.t0 && time < l.t1);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    list.current?.querySelector('[data-active="1"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return (
    <div
      className={full ? 'pf-script pf-script--full' : 'pf-script'}
      role="dialog"
      aria-label="Script"
      data-testid="pdf-script"
    >
      <div className="pf-script__head">
        <b>Script</b>
        <button
          type="button"
          className="ui-btn ui-btn--soft"
          onClick={() => setScale((s) => Math.max(0.7, s - 0.15))}
        >
          A−
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--soft"
          onClick={() => setScale((s) => Math.min(2.2, s + 0.15))}
        >
          A+
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--soft"
          aria-label="Toàn màn hình"
          onClick={() => setFull((v) => !v)}
        >
          <Icon name="fullscreen" />
        </button>
        <button type="button" className="ui-btn ui-btn--soft" aria-label="Đóng" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <ol ref={list} className="pf-script__list" style={{ fontSize: `${scale}em` }}>
        {script.lines.map((l, i) => (
          <li key={i} data-active={i === active ? '1' : '0'}>
            <button type="button" onClick={() => onSeek(l.t0)}>
              {lineText(l.html)}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
