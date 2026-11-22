// Khung chung của các màn tài khoản (mốc 11): thanh trên, yêu cầu đăng nhập, hộp hiện link mời.
import type { ReactNode } from 'react';
import type { Me } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { Version } from '../ui/Version';
import { useAccount } from './accountState';
import { AccountBar } from './AccountBar';
import './account.css';

export function Shell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="acc" data-testid="account-page">
      <header className="topbar acc__top">
        <a className="topbar__title acc__brand" href="#" title="Về danh sách course">
          StoryCraft
        </a>
        <Version />
        <span className="topbar__spacer" />
        <AccountBar />
      </header>
      <main className="acc__main">
        <h1 className="acc__h">{title}</h1>
        {children}
      </main>
    </div>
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
