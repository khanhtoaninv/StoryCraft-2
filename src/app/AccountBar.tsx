// Ô tài khoản ở thanh trên (mốc 11 đợt 2): chưa đăng nhập thì nút "Đăng nhập"; đã đăng nhập thì tên
// (mở trang tài khoản) và nút "Đăng xuất" luôn hiện (KIEN-TRUC 6.1).
import { logout, useAccount } from './accountState';
import { Avatar, MoreMenu } from './OpsKit';

export function AccountBar() {
  const a = useAccount();
  if (a.status === 'loading') return null;
  if (a.status === 'out')
    return (
      <a className="ui-btn ui-btn--line" href="#/dang-nhap" data-testid="account-login">
        Đăng nhập
      </a>
    );
  return (
    <span className="acc-bar" data-testid="account-bar">
      <a className="acc-bar__name" href="#/tai-khoan" title={a.me.user.email}>
        <Avatar name={a.me.user.name} size={24} src={a.me.user.avatar} />{' '}
        {a.me.user.displayName || a.me.user.name}
      </a>
      <MoreMenu label="Menu thêm" testId="account-menu" icon="menu">
        <a className="ui-btn ui-btn--line" href="#/soan" data-testid="menu-local">
          Course trên máy
        </a>
      </MoreMenu>
      <button
        type="button"
        className="ui-btn ui-btn--line"
        onClick={() => void logout()}
        data-testid="account-logout"
      >
        Đăng xuất
      </button>
    </span>
  );
}
