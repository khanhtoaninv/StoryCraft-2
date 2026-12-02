// Khung chung của các màn tài khoản (mốc 11): thanh trên, yêu cầu đăng nhập, hộp hiện link mời.
import { useSyncExternalStore, type ReactNode } from 'react';
import type { Me } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { Version } from '../ui/Version';
import { useAccount } from './accountState';
import { AccountBar } from './AccountBar';
import { go, homeOf } from './accountRoutes';
import { requestCreate } from './createRequest';
import { activeHref, navOf, opsSchoolOf } from './opsNav';
import { useReviewCount } from './reviewCount';
import { RehearsalGuide } from './RehearsalGuide';
import { SideCalendar } from './SideCalendar';
import './ops.css';
import './account.css';

export function Shell({
  title,
  children,
  sub,
  crumbs,
  actions,
  head,
  bare,
}: {
  title: string;
  children: ReactNode;
  /** Dòng phụ dưới tiêu đề. */
  sub?: ReactNode;
  /** Đường dẫn ngược (Lớp › 3A). */
  crumbs?: { label: string; href: string }[];
  /** Nút ở góc phải tiêu đề. */
  actions?: ReactNode;
  /** Thanh đầu chung (§11.8): thay tiêu đề trang; tên trang vẫn giữ cho trình đọc màn. */
  head?: ReactNode;
  /** Màn xem, màn sửa: chỉ còn thanh đầu (không thanh trên, không thanh bên). */
  bare?: boolean;
}) {
  const a = useAccount();
  const hash = useHash();
  const me = a.status === 'in' ? a.me : null;
  const groups = me ? navOf(me, hash) : [];
  const cur = activeHref(groups, hash);
  const waiting = useReviewCount(!!me && (me.user.academic || me.user.sysAdmin), hash);
  const opsSchools = me ? me.schools.filter((s) => s.roles.includes('ops')) : [];
  const sc = me ? opsSchoolOf(me, hash) : null;
  return (
    <div
      className={bare ? 'acc acc--bare' : me ? 'acc acc--nav' : 'acc'}
      data-testid="account-page"
    >
      {!bare && (
        <header className="topbar acc__top">
          <a className="topbar__title acc__brand" href={me ? homeOf(me) : '#'} title="Về trang đầu">
            StoryCraft
          </a>
          <Version />
          <span className="topbar__spacer" />
          <AccountBar />
        </header>
      )}
      {me && !bare && (
        <nav className="ops-nav" aria-label="Điều hướng" data-testid="ops-nav">
          <button
            type="button"
            className="ui-btn ui-btn--primary ops-nav__create"
            data-testid="lib-create"
            onClick={() => {
              if (!location.hash.startsWith('#/kho')) go('#/kho/cua-toi');
              requestCreate();
            }}
          >
            + Tạo
          </button>
          {opsSchools.length > 1 && sc && (
            <select
              className="ui-input ops-nav__school"
              aria-label="Trường đang vận hành"
              value={sc.id}
              onChange={(e) => go(`#/truong/${e.target.value}`)}
            >
              {opsSchools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
          {groups.map((g) => (
            <div key={g.title} className="ops-nav__group">
              <span className="ops-nav__title">
                {g.title === 'Vận hành' && sc && opsSchools.length === 1
                  ? `Vận hành · ${sc.name}`
                  : g.title}
              </span>
              {g.items.map((i) => (
                <a
                  key={i.href}
                  className={i.sub ? 'ops-nav__item ops-nav__item--sub' : 'ops-nav__item'}
                  href={i.href}
                  aria-current={i.href === cur ? 'page' : undefined}
                  data-testid={i.testId}
                >
                  {i.label}
                  {i.count === 'review' && waiting > 0 && (
                    <span className="ops-nav__count" data-testid="nav-review-count">
                      {waiting}
                    </span>
                  )}
                </a>
              ))}
            </div>
          ))}
          {me.schools.some((x) => x.roles.includes('teacher')) && <SideCalendar />}
        </nav>
      )}
      <main className="acc__main">
        {head}
        {head ? (
          <h1 className="ui-sr">{title}</h1>
        ) : (
          <div className="acc__head">
            <div>
              {crumbs && crumbs.length > 0 && (
                <nav className="acc__crumbs" aria-label="Đường dẫn">
                  {crumbs.map((c) => (
                    <span key={c.href}>
                      <a href={c.href}>{c.label}</a> ›
                    </span>
                  ))}
                </nav>
              )}
              <h1 className="acc__h">{title}</h1>
              {sub && <p className="acc__sub">{sub}</p>}
            </div>
            {actions && <div className="acc-row">{actions}</div>}
          </div>
        )}
        {me && !bare && <RehearsalGuide me={me} />}
        {children}
      </main>
    </div>
  );
}

/** Theo dõi địa chỉ hash (để tô mục menu đang mở). */
function useHash(): string {
  return useSyncExternalStore(
    (f) => {
      addEventListener('hashchange', f);
      return () => removeEventListener('hashchange', f);
    },
    () => location.hash,
  );
}

/** Lỗi quyền / không có trang: luôn có nút về trang đầu (quy tắc §2.4). */
export function Denied({ title, message }: { title: string; message?: string }) {
  const a = useAccount();
  return (
    <Shell title={title}>
      <section className="acc-card">
        <p className="acc-msg" data-testid="denied">
          {message ?? 'Bạn không có quyền mở trang này.'}
        </p>
        <span className="acc-row">
          <a
            className="ui-btn ui-btn--primary"
            href={a.status === 'in' ? homeOf(a.me) : '#/dang-nhap'}
          >
            Về trang đầu
          </a>
          <button type="button" className="ui-btn ui-btn--line" onClick={() => history.back()}>
            Quay lại
          </button>
        </span>
      </section>
    </Shell>
  );
}

/** Cần đăng nhập: chưa đăng nhập thì mời đăng nhập. */
export function NeedLogin({ title, children }: { title: string; children: (me: Me) => ReactNode }) {
  const a = useAccount();
  if (a.status === 'loading') return <Shell title={title}>Đang tải…</Shell>;
  if (a.status === 'out')
    return (
      <Shell title={title}>
        <p>
          Cần đăng nhập để mở trang này. <a href="#/dang-nhap">Đăng nhập</a>
        </p>
      </Shell>
    );
  return <>{children(a.me)}</>;
}

/** Hiện link mời để sao chép (chưa gửi email, K9). */
export async function showInviteLinks(list: { name: string; email: string; token: string }[]) {
  const lines = list.map((i) => `${i.name} <${i.email}>: ${location.origin}/#/moi/${i.token}`);
  await confirmDialog({
    title: list.length > 1 ? `Đã tạo ${list.length} link mời` : 'Đã tạo link mời',
    body: 'Gửi link cho từng người (link hết hạn sau 7 ngày, dùng một lần). App chưa gửi email.',
    input: { label: 'Link mời', value: lines.join('\n'), type: 'textarea' },
    confirmLabel: 'Đóng',
    cancelLabel: 'Sao chép',
  }).then(async (r) => {
    if (!r.ok) {
      await navigator.clipboard?.writeText(lines.join('\n')).catch(() => undefined);
      toast('Đã sao chép link mời.');
    }
  });
}
