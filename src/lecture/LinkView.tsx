// Mở liên kết trong nội dung khi xem (SPEC §6.12, đợt D–L 6; đồng bộ 10): mặc định mở cửa sổ mới; người
// soạn đặt được "Mở trong app" hoặc "Hỏi" cho từng liên kết. Mở trong app: khung nổi phủ
// đúng vùng nội dung, có nút Toàn màn hình (phủ cả màn hình, ra ngoài khung bài học), ✕ / Esc lùi từng
// tầng: toàn màn hình → khung → đóng. Trang cấm nhúng thì trình duyệt để trống: luôn có nút mở cửa sổ mới.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Theme } from '../core/types';
import { roleSize, typeOf } from '../core/typeScale';
import { cleanWikiHtml, linkKind, wikiApiUrl, type LinkKind } from './linkRead';
import { safeHref } from './rich';
import { colorOf, fontFamily } from './theme';

/**
 * Đổi link của trang cho nhúng được sang dạng nhúng (đồng bộ 10, D4.3c): YouTube → /embed, Google Docs /
 * Slides / Sheets / Drive → /preview. Trang khác giữ nguyên.
 */
export function embedHref(href: string): string {
  let u: URL;
  try {
    u = new URL(href);
  } catch {
    return href;
  }
  const host = u.hostname.replace(/^www\./, '').replace(/^m\./, '');
  if (host === 'youtu.be') {
    const id = u.pathname.slice(1).split('/')[0];
    if (id) return `https://www.youtube.com/embed/${id}`;
  }
  if (host === 'youtube.com') {
    const id = u.searchParams.get('v') ?? u.pathname.match(/^\/shorts\/([^/]+)/)?.[1];
    if (id) return `https://www.youtube.com/embed/${id}`;
  }
  if (host === 'docs.google.com' && /^\/forms\/d\/e\/[^/]+\/viewform/.test(u.pathname)) {
    u.searchParams.set('embedded', 'true');
    return u.toString();
  }
  if (host === 'docs.google.com' || host === 'drive.google.com') {
    const m = u.pathname.match(/^(.*\/d\/[^/]+)/);
    if (m) return `${u.origin}${m[1]}/preview`;
  }
  // Các dịch vụ có địa chỉ nhúng chính thức (không cần khóa API).
  if (host === 'vimeo.com') {
    const id = u.pathname.match(/^\/(?:channels\/[^/]+\/)?(\d{5,})/)?.[1];
    if (id) return `https://player.vimeo.com/video/${id}`;
  }
  if (host === 'loom.com') {
    const id = u.pathname.match(/^\/share\/([\w-]+)/)?.[1];
    if (id) return `https://www.loom.com/embed/${id}`;
  }
  if (host === 'dailymotion.com') {
    const id = u.pathname.match(/^\/video\/([\w]+)/)?.[1];
    if (id) return `https://www.dailymotion.com/embed/video/${id}`;
  }
  if (host === 'open.spotify.com' && !u.pathname.startsWith('/embed')) {
    return `https://open.spotify.com/embed${u.pathname}`;
  }
  if (host === 'soundcloud.com' && u.pathname.split('/').filter(Boolean).length >= 2) {
    return `https://w.soundcloud.com/player/?url=${encodeURIComponent(href)}`;
  }
  if (host === 'figma.com' && /^\/(file|design|proto|board)\//.test(u.pathname)) {
    return `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(href)}`;
  }
  if (host === 'canva.com' && /^\/design\/[^/]+\/[^/]+\/(view|watch)/.test(u.pathname)) {
    u.searchParams.set('embed', '');
    return u.toString().replace('embed=', 'embed');
  }
  if ((host === 'google.com' || host === 'maps.google.com') && u.pathname.startsWith('/maps')) {
    const q = u.searchParams.get('q') ?? u.pathname.match(/^\/maps\/place\/([^/]+)/)?.[1];
    if (q)
      return `https://maps.google.com/maps?q=${encodeURIComponent(decodeURIComponent(q))}&output=embed`;
  }
  return href;
}

/** Nội dung lõi của bài Wikimedia: tải qua API công khai, lọc rồi vẽ; lỗi thì báo và để nút mở cửa sổ mới. */
function WikiRead({ host, title, muted }: { host: string; title: string; muted: string }) {
  const [res, setRes] = useState<{ key: string; html: string | null } | null>(null);
  const key = `${host}/${title}`;
  useEffect(() => {
    const ctl = new AbortController();
    fetch(wikiApiUrl(host, title), { signal: ctl.signal, headers: { Accept: 'text/html' } })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((t) => setRes({ key, html: cleanWikiHtml(t, host) }))
      .catch((e: unknown) => {
        if ((e as { name?: string }).name !== 'AbortError') setRes({ key, html: null });
      });
    return () => ctl.abort();
  }, [host, title, key]);
  const mine = res?.key === key ? res : null;
  if (!mine)
    return (
      <p className="lt-linkframe__note" style={{ color: muted }}>
        Đang tải nội dung…
      </p>
    );
  if (mine.html === null)
    return (
      <p className="lt-linkframe__note" role="alert" style={{ color: muted }}>
        Không tải được nội dung bài này: bấm "Mở cửa sổ mới".
      </p>
    );
  return (
    <div
      className="lt-linkframe__read"
      data-testid="doc-link-read"
      // HTML đã lọc qua `cleanWikiHtml`: chỉ còn thẻ chữ, bảng, ảnh, liên kết có địa chỉ đầy đủ.
      dangerouslySetInnerHTML={{
        __html: `<h1>${escapeHtml(title.replace(/_/g, ' '))}</h1>${mine.html}`,
      }}
    />
  );
}
const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Phần thân của khung liên kết theo loại: tệp trực tiếp, bài Wikimedia, hoặc trang nhúng. */
function LinkBody({ kind, muted }: { kind: LinkKind; muted: string }) {
  switch (kind.kind) {
    case 'image':
      return (
        <div className="lt-linkframe__media" data-testid="doc-link-image">
          <img src={kind.src} alt="" referrerPolicy="no-referrer" />
        </div>
      );
    case 'video':
      return (
        <div className="lt-linkframe__media">
          <video src={kind.src} controls playsInline preload="metadata" />
        </div>
      );
    case 'audio':
      return (
        <div className="lt-linkframe__media">
          <audio src={kind.src} controls preload="metadata" />
        </div>
      );
    case 'pdf':
      return (
        <iframe
          title="Liên kết"
          src={`${kind.src.split('#')[0]}#toolbar=0&navpanes=0`}
          sandbox="allow-scripts allow-same-origin"
          referrerPolicy="no-referrer"
        />
      );
    case 'wiki':
      return <WikiRead host={kind.host} title={kind.title} muted={muted} />;
    default:
      return (
        <>
          <p className="lt-linkframe__note" style={{ color: muted }}>
            Trang để trống nghĩa là trang đó không cho mở trong app: bấm "Mở cửa sổ mới".
          </p>
          <iframe
            title="Liên kết"
            src={embedHref(kind.src)}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            referrerPolicy="no-referrer"
          />
        </>
      );
  }
}

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function DocLinkHost({ theme, children }: { theme: Theme; children: ReactNode }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; href: string } | null>(null);
  const [open, setOpen] = useState<{ href: string; rect: Rect; full: boolean } | null>(null);
  // Đợt 26: khung Link cùng thước đọc xa với chữ bài giảng. `k` = số px màn hình trên một đơn vị logic của
  // sân khấu chứa nó (đo theo phép co `scale` của sân khấu); cỡ chữ lấy từ vai trò Nhãn / Phụ của thang.
  const type = typeOf(theme);
  const [k, setK] = useState(1);
  const measureK = () => {
    const el = hostRef.current;
    const r = el?.getBoundingClientRect().width ?? 0;
    const w = el?.offsetWidth ?? 0;
    setK(w > 0 && r > 0 ? r / w : 1);
  };

  const openInApp = (href: string) => {
    // Vùng phủ = khung chứa nội dung (khung bài học); lấy theo màn hình vì khung nổi vẽ ở ngoài cùng.
    const box = (
      hostRef.current?.closest('[data-doc-link-area]') ?? hostRef.current
    )?.getBoundingClientRect();
    if (!box) return;
    measureK();
    setMenu(null);
    setOpen({
      href,
      rect: { left: box.left, top: box.top, width: box.width, height: box.height },
      full: false,
    });
  };
  const openNew = (href: string) => {
    setMenu(null);
    window.open(href, '_blank', 'noopener');
  };

  // Esc lùi từng tầng; chặn để trình dạy không thoát khi khung liên kết đang mở.
  const active = !!open || !!menu;
  useEffect(() => {
    if (!active) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      setMenu(null);
      setOpen((o) => (o?.full ? { ...o, full: false } : null));
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [active]);

  const ink = colorOf(theme, 'ink');
  const card = colorOf(theme, 'card');
  const line = colorOf(theme, 'line');
  const font = fontFamily(theme.tokens.font.body);
  const kk = type ? k : 1;
  const sizeVars = (
    type
      ? {
          '--lk-k': kk,
          '--lk-label': `${roleSize(type, 'label') * kk}px`,
          '--lk-aux': `${roleSize(type, 'aux') * kk}px`,
        }
      : {}
  ) as CSSProperties;
  const btn: CSSProperties = {
    border: `1px solid ${line}`,
    borderRadius: 8 * kk,
    background: card,
    color: ink,
    font: 'inherit',
    fontWeight: 600,
    padding: `${6 * kk}px ${12 * kk}px`,
    cursor: 'pointer',
  };
  return (
    <div
      ref={hostRef}
      data-doc-links
      onClickCapture={(e) => {
        const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-doc-link]');
        if (!a) return;
        // Đang soạn (ô sửa được): chỉ Ctrl / ⌘ + bấm mới mở liên kết (bấm thường là đặt con trỏ).
        if (a.closest('[contenteditable="true"]') && !(e.ctrlKey || e.metaKey)) return;
        const href = safeHref(a.getAttribute('href'));
        if (!href) return;
        e.preventDefault();
        e.stopPropagation();
        // mailto không nhúng được: để trình duyệt xử lý như cửa sổ mới. Đồng bộ 10: mặc định mở cửa sổ mới
        // (phần lớn trang cấm nhúng); "trong app" và "hỏi" là lựa chọn người soạn đặt cho từng liên kết.
        const mode = href.startsWith('mailto:') ? 'new' : (a.dataset.open ?? 'new');
        if (mode === 'app') openInApp(href);
        else if (mode === 'ask') {
          measureK();
          setMenu({ x: e.clientX, y: e.clientY, href });
        } else openNew(href);
      }}
    >
      {children}
      {menu &&
        createPortal(
          <div
            className="lt-linkmenu"
            role="menu"
            aria-label="Cách mở liên kết"
            data-testid="doc-link-menu"
            style={{
              left: menu.x,
              top: menu.y,
              background: card,
              color: ink,
              border: `1px solid ${line}`,
              fontFamily: font,
              ...sizeVars,
            }}
          >
            <button type="button" role="menuitem" style={btn} onClick={() => openInApp(menu.href)}>
              Mở trong app
            </button>
            <button type="button" role="menuitem" style={btn} onClick={() => openNew(menu.href)}>
              Mở cửa sổ mới
            </button>
            <button type="button" role="menuitem" style={btn} onClick={() => setMenu(null)}>
              Thôi
            </button>
          </div>,
          document.body,
        )}
      {open &&
        createPortal(
          <div
            className="lt-linkframe"
            role="dialog"
            aria-label="Liên kết mở trong app"
            data-testid="doc-link-frame"
            data-full={open.full ? '1' : undefined}
            style={{
              ...(open.full
                ? { left: 0, top: 0, width: '100vw', height: '100vh' }
                : {
                    left: open.rect.left,
                    top: open.rect.top,
                    width: open.rect.width,
                    height: open.rect.height,
                  }),
              background: card,
              color: ink,
              fontFamily: font,
              border: open.full ? undefined : `1px solid ${line}`,
              ...sizeVars,
            }}
          >
            <div className="lt-linkframe__bar" style={{ borderBottom: `1px solid ${line}` }}>
              <span className="lt-linkframe__url" title={open.href}>
                {open.href}
              </span>
              <button
                type="button"
                style={btn}
                data-testid="doc-link-full"
                aria-pressed={open.full}
                onClick={() => setOpen({ ...open, full: !open.full })}
              >
                {open.full ? 'Thu về khung' : 'Toàn màn hình'}
              </button>
              <button
                type="button"
                data-testid="doc-link-newwin"
                style={{
                  ...btn,
                  background: colorOf(theme, 'primary'),
                  color: colorOf(theme, 'onPrimary'),
                  borderColor: colorOf(theme, 'primary'),
                }}
                onClick={() => openNew(open.href)}
              >
                Mở cửa sổ mới
              </button>
              <button
                type="button"
                style={btn}
                aria-label={open.full ? 'Thu về khung' : 'Đóng'}
                data-testid="doc-link-close"
                onClick={() => setOpen(open.full ? { ...open, full: false } : null)}
              >
                ✕
              </button>
            </div>
            <LinkBody kind={linkKind(open.href)} muted={colorOf(theme, 'muted')} />
          </div>,
          document.body,
        )}
    </div>
  );
}
