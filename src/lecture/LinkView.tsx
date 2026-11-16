// Mở liên kết trong nội dung khi xem (SPEC §6.12, đợt D–L 6): bấm liên kết thì chọn "Mở trong app" hoặc
// "Mở cửa sổ mới" (người soạn có thể đặt sẵn cách mở cho từng liên kết). Mở trong app: khung nổi phủ
// đúng vùng nội dung, có nút Toàn màn hình (phủ cả màn hình, ra ngoài khung bài học), ✕ / Esc lùi từng
// tầng: toàn màn hình → khung → đóng. Trang cấm nhúng thì trình duyệt để trống: luôn có nút mở cửa sổ mới.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Theme } from '../core/types';
import { safeHref } from './rich';
import { colorOf, fontFamily } from './theme';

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

  const openInApp = (href: string) => {
    // Vùng phủ = khung chứa nội dung (khung bài học); lấy theo màn hình vì khung nổi vẽ ở ngoài cùng.
    const box = (
      hostRef.current?.closest('[data-doc-link-area]') ?? hostRef.current
    )?.getBoundingClientRect();
    if (!box) return;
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
  const btn: CSSProperties = {
    border: `1px solid ${line}`,
    borderRadius: 8,
    background: card,
    color: ink,
    font: 'inherit',
    fontWeight: 600,
    padding: '6px 12px',
    cursor: 'pointer',
  };
  return (
    <div
      ref={hostRef}
      data-doc-links
      onClickCapture={(e) => {
        const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-doc-link]');
        if (!a || a.closest('[contenteditable="true"]')) return;
        const href = safeHref(a.getAttribute('href'));
        if (!href) return;
        e.preventDefault();
        e.stopPropagation();
        // mailto không nhúng được: để trình duyệt xử lý như cửa sổ mới.
        const mode = href.startsWith('mailto:') ? 'new' : a.dataset.open;
        if (mode === 'new') openNew(href);
        else if (mode === 'app') openInApp(href);
        else setMenu({ x: e.clientX, y: e.clientY, href });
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
              <button type="button" style={btn} onClick={() => openNew(open.href)}>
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
            <p className="lt-linkframe__note" style={{ color: colorOf(theme, 'muted') }}>
              Trang để trống nghĩa là trang đó không cho mở trong app: bấm "Mở cửa sổ mới".
            </p>
            <iframe
              title="Liên kết"
              src={open.href}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              referrerPolicy="no-referrer"
            />
          </div>,
          document.body,
        )}
    </div>
  );
}
