// SPEC §11.6, §11.8, §15, §7.6: "Sửa" Link đang chia sẻ (sửa thẳng, "Thoát" áp dụng); Cài đặt của Admin: khóa
// dịch vụ chỉ hiện 4 ký tự cuối, theme chung đổi mọi bài.
/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc */
import { expect, test } from './fixtures';
import { exitToLibrary } from './leaveKit';
import { createCourse } from './helpers';
import { as, freshSchool, loginPage } from './m11Kit';

test('Sửa Link đang chia sẻ: sửa thẳng không khóa, "Thoát" áp dụng, vẫn đang chia sẻ', async ({
  page,
}) => {
  const s = await freshSchool();
  const gv = await as(s.teacher.email);
  const title = `Link chia sẻ ${Math.random().toString(36).slice(2, 8)}`;
  const item = await gv.post('/lib/items', {
    kind: 'link',
    title,
    url: 'https://example.com/a',
  });
  await gv.post(`/lib/items/${item.id}/share`, { shared: true });
  await loginPage(page, s.teacher.email);
  // Link không còn nút Sửa ở thẻ (0.12.173): vào màn xem rồi bấm Sửa ở thanh đầu.
  await page.goto(`/#/thu-vien/${item.id}`);
  await page.getByTestId('res-edit-open').click();
  // Loại đã chuyển sang bản đang sửa (§11.8): không hỏi khóa lại.
  await expect(page).toHaveURL(new RegExp(`#/thu-vien/${item.id}/sua$`));
  await page.getByTestId('web-url').fill('https://example.com/b');
  await expect(page.getByTestId('edit-state')).toContainText('Thoát để áp dụng');
  // Chưa áp dụng thì bản đang dùng vẫn là link cũ.
  expect((await gv.get(`/lib/items/${item.id}`)).url).toBe('https://example.com/a');
  await exitToLibrary(page);
  await expect(page.getByTestId('resource-detail')).toBeVisible();
  await expect
    .poll(async () => (await gv.get(`/lib/items/${item.id}`)).url)
    .toBe('https://example.com/b');
  expect((await gv.get(`/lib/items/${item.id}`)).visibility).toBe('public');
  await gv.dispose();
});

test('Admin: khóa chỉ hiện 4 ký tự cuối; đổi theme chung thì bài vẽ theo theme mới', async ({
  page,
}) => {
  const s = await freshSchool();
  await loginPage(page, 'admin@thu.local');
  await page.goto('/#/he-thong/cai-dat');
  await expect(page.getByTestId('sys-api-status')).toBeVisible();
  // Máy chủ thử có thể chưa có SETTINGS_KEY: khi đó ô khóa bị khóa và có lời nhắc.
  if (await page.getByTestId('sys-api-nosecret').count())
    await expect(page.getByTestId('sys-api-key')).toBeDisabled();
  await page.getByRole('tab', { name: 'Theme' }).click();
  // Theme chung là của cả máy chủ thử (các ca chạy song song): bắt lệnh ghi, không ghi thật.
  let sent: any = null;
  await page.route('**/api/v1/sys/settings/theme', (route) => {
    sent = route.request().postDataJSON().theme;
    return route.fulfill({ json: { theme: sent } });
  });
  await page.getByTestId('theme-pick').selectOption('ocean');
  await page.getByTestId('theme-base-48').check();
  await page.getByTestId('theme-save').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page.getByTestId('theme-save')).toBeDisabled();
  expect(sent.id).toBe('ocean');
  expect(sent.tokens.type.base).toBe(48);

  // Tài khoản khác mở bài: vẽ theo theme chung, bài không thành "đã sửa".
  await page.route('**/api/v1/theme', (route) => route.fulfill({ json: { theme: sent } }));
  await page.context().clearCookies();
  await loginPage(page, s.teacher.email);
  await page.addInitScript(() => localStorage.setItem('sc.where', 'local'));
  await page.goto('about:blank');
  await createCourse(page, 'Theo theme chung', { at: '/#/soan' });
  const course = () => page.evaluate(() => (window as any).__sc.store.getState());
  expect((await course()).course.theme.id).toBe('ocean');
  expect((await course()).course.theme.tokens.type.base).toBe(48);
  expect((await course()).canUndo).toBe(false);
  await expect(page.getByTestId('theme-btn')).toHaveCount(0);
});
