// Thư mục trong Thư viện (docs/KE-HOACH-THU-MUC-THU-VIEN.md): tạo thư mục ở "Của tôi", chuyển mục bằng menu,
// kéo thả, chọn nhiều; đường dẫn; tìm hiện đường dẫn; xóa thư mục dời mục lên; Chung không có thư mục.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test, type Page } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

const rnd = () => Math.random().toString(36).slice(2, 8);

async function setup(page: Page) {
  const s = await freshSchool();
  const gv = await as(s.teacher.email);
  const mk = async (title: string) =>
    (await gv.post('/lib/items', { kind: 'link', title, url: 'https://example.com/x' })) as any;
  await loginPage(page, s.teacher.email);
  return { s, gv, mk };
}
const card = (page: Page, id: string) => page.locator(`[data-testid="kho-item"][data-id="${id}"]`);

test('tạo thư mục, chuyển mục bằng menu, mở thư mục, đường dẫn, xóa dời mục lên', async ({
  page,
}) => {
  const { gv, mk } = await setup(page);
  const tag = rnd();
  const a = await mk(`Bài A ${tag}`);
  const b = await mk(`Bài B ${tag}`);
  await page.goto('/#/kho/cua-toi');
  await expect(card(page, a.id)).toBeVisible();
  // Tạo thư mục từ "+ Thư mục".
  await page.getByTestId('lib-create-folder').click();
  await page.getByRole('alertdialog').getByRole('textbox').fill(`Unit ${tag}`);
  await page.getByRole('alertdialog').getByRole('button', { name: 'Tạo' }).click();
  const folder = page.getByTestId('lib-folder').filter({ hasText: `Unit ${tag}` });
  await expect(folder).toBeVisible();
  await expect(folder).toContainText('0 mục');
  // Chuyển bài A vào thư mục bằng menu "⋯".
  await card(page, a.id).getByTestId('more').click();
  await page.getByTestId('lib-act-move').click();
  await page
    .getByTestId('folder-move-row')
    .filter({ hasText: `Unit ${tag}` })
    .click();
  await page.getByTestId('folder-move-ok').click();
  await expect(card(page, a.id)).toHaveCount(0);
  await expect(card(page, b.id)).toBeVisible();
  await expect(folder).toContainText('1 mục');
  // Mở thư mục: chỉ thấy bài A; đường dẫn có tên thư mục.
  await folder.getByTestId('lib-folder-open').click();
  await expect(card(page, a.id)).toBeVisible();
  await expect(card(page, b.id)).toHaveCount(0);
  await expect(page.getByTestId('lib-crumbs')).toContainText(`Unit ${tag}`);
  // Tìm: quét mọi thư mục, thẻ ghi đường dẫn.
  await page.getByTestId('lib-crumb-root').click();
  await page.getByTestId('lib-search').fill(`Bài A ${tag}`);
  await expect(card(page, a.id).getByTestId('lib-card-path')).toHaveText(`Unit ${tag}`);
  await page.getByTestId('lib-search').fill('');
  // Xóa thư mục: có hộp xác nhận, bài A về gốc, không bị xóa.
  await folder.getByTestId('lib-folder-more').click();
  await page.getByTestId('folder-act-delete').click();
  await expect(page.getByRole('alertdialog')).toContainText('không bị xóa');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa thư mục' }).click();
  await expect(page.getByTestId('lib-folder')).toHaveCount(0);
  await expect(card(page, a.id)).toBeVisible();
  expect(((await gv.get('/lib/folders?scope=mine')) as any[]).length).toBe(0);
  await gv.dispose();
});

test('kéo thẻ thả lên thư mục; chọn nhiều rồi chuyển; ra gốc bằng đường dẫn', async ({ page }) => {
  const { gv, mk } = await setup(page);
  const tag = rnd();
  const a = await mk(`Kéo A ${tag}`);
  const b = await mk(`Kéo B ${tag}`);
  const c = await mk(`Kéo C ${tag}`);
  const f = (await gv.post('/lib/folders', { scope: 'mine', name: `Kệ ${tag}` })) as any;
  await page.goto('/#/kho/cua-toi');
  const folder = page.getByTestId('lib-folder').filter({ hasText: `Kệ ${tag}` });
  await expect(folder).toBeVisible();
  // Kéo thả một thẻ.
  await card(page, a.id).dragTo(folder);
  await expect(card(page, a.id)).toHaveCount(0);
  await expect(folder).toContainText('1 mục');
  // Chọn nhiều (B, C) rồi chuyển bằng hộp.
  await card(page, b.id).getByTestId('lib-pick').check();
  await card(page, c.id).getByTestId('lib-pick').check();
  await expect(page.getByTestId('lib-bulk')).toContainText('Đã chọn 2 mục');
  await page.getByTestId('lib-bulk').selectOption('move');
  await page
    .getByTestId('folder-move-row')
    .filter({ hasText: `Kệ ${tag}` })
    .click();
  await page.getByTestId('folder-move-ok').click();
  await expect(folder).toContainText('3 mục');
  await folder.getByTestId('lib-folder-open').click();
  await expect(card(page, c.id)).toBeVisible();
  // Kéo thẻ lên "Của tôi" trên đường dẫn: ra gốc.
  await card(page, c.id).dragTo(page.getByTestId('lib-crumb-root'));
  await expect(card(page, c.id)).toHaveCount(0);
  await page.getByTestId('lib-crumb-root').click();
  await expect(card(page, c.id)).toBeVisible();
  expect(f.id).toBeTruthy();
  await gv.dispose();
});

test('tab Chung không có thư mục; người khác không thấy thư mục của bạn', async ({ page }) => {
  const { gv } = await setup(page);
  await gv.post('/lib/folders', { scope: 'mine', name: `Riêng ${rnd()}` });
  await page.goto('/#/kho');
  // Tab Chung có thể trống: chờ tải xong, có danh sách hoặc dòng báo trống.
  await expect(
    page.getByTestId('kho-list').or(page.getByText('Chưa có mục nào được chia sẻ')),
  ).toBeVisible();
  await expect(page.getByTestId('lib-folders')).toHaveCount(0);
  await expect(page.getByTestId('lib-create-folder')).toHaveCount(0);
  const other = await freshSchool();
  const gv2 = await as(other.teacher.email);
  expect(((await gv2.get('/lib/folders?scope=mine')) as any[]).length).toBe(0);
  await gv.dispose();
  await gv2.dispose();
});
