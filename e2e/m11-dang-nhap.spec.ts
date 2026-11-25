// Mốc 11 đợt 2 (0.11.2): đăng nhập người lớn bằng giao diện; thanh trên có tên và "Đăng xuất"; máy dùng
// chung hết phiên khi đóng trình duyệt; "Dùng trên máy" vẫn mở danh sách course như cũ; nhận lời mời.
import { expect, test } from './fixtures';
import { as, freshSchool, PASS } from './m11Kit';

test('đăng nhập bằng giao diện; thanh trên có tên và nút Đăng xuất; đăng xuất về màn đăng nhập', async ({
  page,
}) => {
  const s = await freshSchool();
  await page.goto('/');
  await page.getByTestId('account-login').click();
  await page.getByLabel('Email').fill(s.teacher.email);
  await page.getByLabel('Mật khẩu').fill(PASS);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  // Mốc 12 đợt 7: giáo viên vào thẳng màn Hôm nay; trang tài khoản vẫn mở được.
  await expect(page).toHaveURL(/#\/hom-nay$/);
  await page.goto('/#/tai-khoan');
  await expect(page.getByTestId('account-hub')).toContainText(s.schoolName);
  await expect(page.getByTestId('account-hub')).toContainText('Giáo viên');
  await page.goto('/#/soan'); // phiên 47: địa chỉ gốc đưa người đã đăng nhập về trang đầu theo vai
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.getByTestId('account-bar')).toContainText('Giáo viên');
  await page.getByTestId('account-logout').click();
  await expect(page.getByTestId('login-form')).toBeVisible();
  await page.goto('/#/tai-khoan');
  await expect(page.getByText('Cần đăng nhập để mở trang này.')).toBeVisible();
});

test('sai mật khẩu thì báo lỗi, không vào', async ({ page }) => {
  const s = await freshSchool();
  await page.goto('/#/dang-nhap');
  await page.getByLabel('Email').fill(s.admin.email);
  await page.getByLabel('Mật khẩu').fill('sai-mat-khau');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page.getByRole('alert')).toHaveText(/Email hoặc mật khẩu chưa đúng/);
  await expect(page.getByTestId('login-form')).toBeVisible();
});

test('máy dùng chung: cookie phiên không hạn (hết khi đóng trình duyệt); máy riêng giữ 30 ngày', async ({
  page,
  browser,
}) => {
  const s = await freshSchool();
  const signIn = async (shared: boolean) => {
    await page.goto('/#/dang-nhap');
    await page.getByLabel('Email').fill(s.admin.email);
    await page.getByLabel('Mật khẩu').fill(PASS);
    await page.getByLabel(/Máy dùng chung/).setChecked(shared);
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    // Điều hành vào thẳng trang trường của mình (mốc 12 đợt 7).
    await expect(page).toHaveURL(/#\/truong\//);
    await expect(page.getByTestId('account-bar')).toBeVisible();
    return (await page.context().cookies()).find((c) => c.name === 'sc_sid')!;
  };
  /** "Đóng rồi mở lại trình duyệt": chỉ giữ cookie có hạn. */
  const reopen = async () => {
    const kept = (await page.context().cookies()).filter((c) => c.expires !== -1);
    const ctx = await browser.newContext();
    await ctx.addCookies(kept);
    const p = await ctx.newPage();
    await p.goto('/#/tai-khoan');
    const inside = await p
      .getByTestId('account-hub')
      .waitFor({ timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    await ctx.close();
    return inside;
  };

  const shared = await signIn(true);
  expect(shared.httpOnly).toBe(true);
  expect(shared.sameSite).toBe('Lax');
  expect(shared.expires).toBe(-1);
  expect(await reopen()).toBe(false);

  await page.getByTestId('account-logout').click();
  const own = await signIn(false);
  expect(own.expires).toBeGreaterThan(Date.now() / 1000 + 29 * 24 * 3600);
  expect(await reopen()).toBe(true);
});

test('"Dùng trên máy (không đăng nhập)" mở danh sách course như cũ', async ({ page }) => {
  await page.goto('/#/dang-nhap');
  await page.getByTestId('use-local').click();
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.getByTestId('account-login')).toBeVisible();
});

test('nhận lời mời bằng giao diện: đặt mật khẩu, vào trường với vai trò được mời', async ({
  page,
}) => {
  const s = await freshSchool();
  const qt = await as(s.admin.email);
  const inv = await qt.post(`/schools/${s.sid}/invites`, {
    name: 'Cô Mai',
    email: `mai-${s.sid}@e2e.local`,
    role: 'ops',
  });
  await qt.dispose();
  await page.goto(`/#/moi/${inv.invites[0].token}`);
  // Mốc 12 đợt 1: vai trò bản 3.0 (thay "Người soạn" của bản 2).
  await expect(page.getByTestId('invite-form')).toContainText('Điều hành');
  await page.getByLabel('Họ tên').fill('Cô Mai');
  await page.getByLabel(/Đặt mật khẩu/).fill('mai-matkhau-1');
  await page.getByLabel('Nhập lại mật khẩu').fill('mai-matkhau-1');
  await page.getByRole('button', { name: 'Nhận lời mời' }).click();
  await expect(page.getByTestId('account-hub')).toContainText(s.schoolName);
  await expect(page.getByTestId('account-hub')).toContainText('Điều hành');
  // Link đã dùng thì báo, không cho dùng lại.
  await page.goto(`/#/moi/${inv.invites[0].token}`);
  await expect(page.getByText('Link mời đã được dùng.')).toBeVisible();
});
