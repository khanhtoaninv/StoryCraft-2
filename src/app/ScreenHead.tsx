// Thanh đầu chung của các màn tài nguyên (SPEC §11.8 "Vận hành: thanh đầu và đường dẫn"): "← Thoát" luôn ở góc
// trái (lùi một bước; không còn bước nào thì mờ nhưng giữ chỗ), đường dẫn (cấp cha bấm được, cấp cuối đậm), lệnh
// của màn ở bên phải. Esc làm như "Thoát" sau khi mọi lớp đang mở (hộp, menu, ô đang gõ) đã đóng.
import { covered, openAbove } from '../ui/covered';
import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from '../ui/Icon';
import { Version } from '../ui/Version';
import { useDropTarget } from './LibFolders';
import './ops.css';

export interface Crumb {
  label: string;
  href?: string;
  onGo?: () => void;
  /** Cấp nhận kéo thả mục (thư mục). */
  onDrop?: (ids: string[]) => void;
  testId?: string;
}

/** Lớp đang mở: Esc thuộc về nó. */
const LAYERS =
  '[aria-modal="true"], [role="dialog"], [role="alertdialog"], [role="menu"], .ops-more__list';
const TYPING = 'input, textarea, select, [contenteditable="true"]';
const noDrop = () => undefined;

function Parent({ c }: { c: Crumb }) {
  const drop = useDropTarget(c.onDrop ?? noDrop);
  const props = {
    className: `shead__crumb${c.onDrop && drop.over ? ' is-over' : ''}`,
    'data-testid': c.testId,
    ...(c.onDrop ? drop.props : {}),
  };
  if (c.href)
    return (
      <a href={c.href} {...props}>
        {c.label}
      </a>
    );
  return (
    <button type="button" onClick={c.onGo} {...props}>
      {c.label}
    </button>
  );
}

export function ScreenHead({
  back,
  backTest = 'head-back',
  esc = true,
  crumbs,
  leaf,
  leafTest,
  navTest,
  testId = 'screen-head',
  version = false,
  center,
  children,
}: {
  /** Lùi một bước; null: đang ở cấp đầu (hoặc đang bận). */
  back: (() => void) | null;
  backTest?: string;
  /** Tắt khi nơi gọi tự xử lý Esc (hộp giữa màn, lớp xem thử). */
  esc?: boolean;
  crumbs: Crumb[];
  /** Cấp cuối: chữ, hoặc ô tên ở màn sửa. */
  leaf: ReactNode;
  leafTest?: string;
  navTest?: string;
  testId?: string;
  /** Màn không còn thanh trên: số phiên bản nằm ở cuối thanh đầu. */
  version?: boolean;
  /** Nhóm menu giữa thanh đầu (Reading: 1. Bài đọc, 2. Trình bày, 3. In / PDF), tâm đặt theo trục màn thao tác. */
  center?: ReactNode;
  /** Lệnh của màn (bên phải). */
  children?: ReactNode;
}) {
  const go = useRef(back);
  const head = useRef<HTMLElement>(null);
  useEffect(() => {
    go.current = back;
  });
  useEffect(() => {
    if (!esc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !go.current) return;
      // Xét lớp đang mở trước khi lớp đó tự đóng (nghe ở pha bắt).
      if (covered(head.current) || openAbove(LAYERS)) return;
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (el?.matches(TYPING)) {
        el.blur();
        return;
      }
      // Chờ mọi nơi nghe khác xử lý xong: nơi nào đã dùng phím thì thôi.
      setTimeout(() => {
        if (!e.defaultPrevented) go.current?.();
      }, 0);
    };
    addEventListener('keydown', onKey, true);
    return () => removeEventListener('keydown', onKey, true);
  }, [esc]);
  return (
    <header ref={head} className={center ? 'shead shead--ax' : 'shead'} data-testid={testId}>
      <button
        type="button"
        className="ui-btn ui-btn--line"
        data-testid={backTest}
        disabled={!back}
        title={back ? 'Thoát (Esc)' : 'Đang ở cấp đầu'}
        onClick={() => back?.()}
      >
        <Icon name="chevronLeft" />
        Thoát
      </button>
      <span className="shead__sep" aria-hidden="true" />
      <nav className="shead__path" aria-label="Đường dẫn" data-testid={navTest}>
        {crumbs.map((c, i) => (
          <span key={`${i}:${c.label}`} className="shead__seg">
            <Parent c={c} />
            <span aria-hidden="true">›</span>
          </span>
        ))}
        <span className="shead__leaf" aria-current="page" data-testid={leafTest}>
          {leaf}
        </span>
      </nav>
      {center && <span className="shead__grow" />}
      {center && (
        <nav className="shead__center" aria-label="Các màn của bài" data-testid="head-menu">
          {center}
        </nav>
      )}
      {children}
      {version && <Version />}
    </header>
  );
}
