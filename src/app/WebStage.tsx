// Khung xem của Link và HTML (SPEC §11.8): giữa màn xem, "Toàn màn hình", "Xem thử". HTML chạy trong khung cô lập
// (cùng cách `HtmlPlay`); Link không nhúng được nên chỉ hiện địa chỉ và nút mở ở tab mới.
import { openAbove } from '../ui/covered';
import { useEffect, useState } from 'react';
import type { LibApi } from '../core/serverLib';
import { youtubeEmbed } from './linkEmbed';
import './web-stage.css';

/** Mở trang ngoài ở tab mới (không gửi gốc của app, không cho trang đọc cửa sổ gọi). */
const openOut = (url: string) => window.open(url, '_blank', 'noopener,noreferrer');

/** Nội dung đã có địa chỉ: `frame` là đường chạy bài trong khung, `external` là địa chỉ web của nguồn link. */
export function WebFrame({
  kind,
  title,
  url,
  external,
  onEscape,
}: {
  kind: 'link' | 'storyline';
  title: string;
  /** Link: địa chỉ trang. HTML: đường chạy (nguồn gói) hoặc địa chỉ trang (nguồn link). */
  url: string;
  /** Có thì có nút "Mở ở tab mới" (Link, HTML nguồn link). */
  external?: string;
  onEscape?: () => void;
}) {
  // Esc khi không có hộp, menu nào đang mở là thoát màn (trong khung chạy bài, phím là của bài).
  useEffect(() => {
    if (!onEscape) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (openAbove('[aria-modal="true"], [role="alertdialog"], .ops-more__list')) return;
      onEscape();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [onEscape]);
  // Nguồn link là YouTube: chiếu bản nhúng, vì trang xem thường bị YouTube chặn khung (0.12.175).
  // Mục Link là YouTube cũng nhúng ngay trong màn xem (0.13.10); trang khác chặn khung nên giữ thẻ địa chỉ.
  const embed = youtubeEmbed(external ?? (kind === 'link' ? url : null));
  if (kind === 'link' && !embed)
    return (
      <div className="wstage wstage--card" data-testid="web-link">
        <p className="wstage__title">{title}</p>
        <a
          className="wstage__url"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="web-link-url"
        >
          {url}
        </a>
        <p className="acc-muted">Trang web ngoài, mở ở tab mới.</p>
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          data-testid="web-open"
          onClick={() => openOut(url)}
        >
          Mở ở tab mới
        </button>
      </div>
    );
  return (
    <div className="wstage" data-testid="web-html">
      <iframe
        className="wstage__frame"
        title={title}
        src={embed ?? url}
        // Nguồn link giữ gốc của trang (nhiều trang cần lưu trữ cục bộ); bài của app thì không (gốc rỗng, §16c).
        sandbox={`allow-scripts allow-forms allow-popups allow-pointer-lock allow-modals${external || kind === 'link' ? ' allow-same-origin' : ''}`}
        referrerPolicy={
          embed ? 'strict-origin-when-cross-origin' : external ? 'no-referrer' : undefined
        }
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
        data-testid="web-frame"
      />
      {(external || kind === 'link') && (
        <button
          type="button"
          className="ui-btn ui-btn--line wstage__ext"
          data-testid="web-open"
          onClick={() => openOut(external ?? url)}
        >
          Mở ở tab mới
        </button>
      )}
    </div>
  );
}

/** Bản đang dùng của một mục Link, HTML (đọc mục theo mã). */
export function WebStage({ lib, id, onEscape }: { lib: LibApi; id: string; onEscape: () => void }) {
  const [got, setGot] = useState<
    { kind: 'link' | 'storyline'; title: string; url: string; external?: string } | string | null
  >(null);
  useEffect(() => {
    let off = false;
    void lib.item(id).then(
      (it) => {
        if (off) return;
        if (it.kind === 'link') {
          setGot(it.url ? { kind: 'link', title: it.title, url: it.url } : 'Bài này chưa có link.');
        } else
          setGot(
            it.launchUrl
              ? {
                  kind: 'storyline',
                  title: it.title,
                  url: it.launchUrl,
                  external: it.url ?? undefined,
                }
              : 'Bài này chưa có nội dung.',
          );
      },
      (e: Error) => !off && setGot(e.message),
    );
    return () => {
      off = true;
    };
  }, [lib, id]);
  if (typeof got === 'string')
    return (
      <p className="acc-warn" role="alert" data-testid="web-error">
        Không mở được: {got}
      </p>
    );
  if (!got) return <p className="acc-muted rview__wait">Đang mở…</p>;
  return <WebFrame {...got} onEscape={onEscape} />;
}
