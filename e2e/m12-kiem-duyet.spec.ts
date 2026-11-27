// Kiểm duyệt trên màn thật (kế hoạch Giáo trình và Kiểm duyệt mục 2; 0.12.55): ba phần, ngăn xem, ghi chú / lý do
// bắt buộc, "Chấp nhận tất cả" theo bộ lọc. Hàng chờ dùng chung toàn hệ thống nên mỗi kiểm lọc bằng tên riêng.
import { expect, test, type Page } from './fixtures';
import { as, freshSchool, loginPage, seedOnce } from './m11Kit';

async function setup(names: string[]) {
  const seed = await seedOnce();
  const s = await freshSchool();
  const tag = `kd-${Math.random().toString(36).slice(2, 8)}`;
  const gv = await as(s.teacher.email);
  const made: { id: string; title: string }[] = [];
  for (const n of names) {
    const title = `${n} ${tag}`;
    const x = await gv.post('/lib/items', {
      kind: 'link',
      title,
      url: `https://example.com/${tag}/${made.length}`,
    });
    made.push({ id: x.id, title });
  }
  return { hv: seed.academic as string, gv, tag, made };
}

async function openQueue(page: Page, email: string, tag: string) {
  await loginPage(page, email);
  await page.goto('/#/kiem-duyet');
  await page.getByTestId('review-submitted').waitFor();
  await page.getByTestId('lib-search').fill(tag);
}
const card = (page: Page, id: string) =>
  page.locator(`[data-testid="review-item"][data-id="${id}"]`);

test('Bài trình duyệt: ghi chú bắt buộc khi trả lại; duyệt kèm "Công khai ngay"', async ({
  page,
}) => {
  const k = await setup(['Trả lại', 'Duyệt']);
  const [a, b] = k.made;
  await k.gv.post(`/lib/items/${a.id}/submit`);
  await k.gv.post(`/lib/items/${b.id}/submit`);
  await openQueue(page, k.hv, k.tag);
  await expect(page.getByTestId('review-item')).toHaveCount(2);
  await expect(page.getByTestId('lib-tab-count')).toBeVisible();

  await card(page, a.id).getByTestId('review-back').click();
  const box = page.getByRole('alertdialog');
  const send = box.getByRole('button', { name: 'Trả lại' });
  await expect(send).toBeDisabled();
  await box.getByRole('textbox').fill('Sửa tên bài');
  await send.click();
  await expect(card(page, a.id)).toHaveCount(0);

  await card(page, b.id).getByTestId('review-approve').click();
  await box.getByRole('checkbox', { name: 'Công khai ngay' }).check();
  await box.getByRole('button', { name: 'Duyệt' }).click();
  await expect(card(page, b.id)).toHaveCount(0);
  await expect(page.getByTestId('review-item')).toHaveCount(0);
  await k.gv.dispose();
});

test('Tài nguyên mới: chấp nhận trong ngăn xem sang mục kế; từ chối rồi bỏ từ chối', async ({
  page,
}) => {
  const k = await setup(['A một', 'B hai', 'C ba']);
  const [a, b, c] = k.made;
  await openQueue(page, k.hv, k.tag);
  await page.getByTestId('review-part-fresh').click();
  await page.getByTestId('lib-sort').selectOption('name');
  await expect(page.getByTestId('review-item')).toHaveCount(3);

  await card(page, a.id).getByTestId('review-view').click();
  const drawer = page.getByTestId('review-drawer');
  await expect(drawer.getByTestId('review-drawer-info')).toContainText('mục 1 / 3');
  await drawer.getByTestId('review-drawer-accept').click();
  await expect(drawer.getByRole('heading', { name: b.title })).toBeVisible();
  await expect(page.getByTestId('review-item')).toHaveCount(2);

  await drawer.getByTestId('review-drawer-reject').click();
  const box = page.getByRole('alertdialog');
  const send = box.getByRole('button', { name: 'Từ chối' });
  await expect(send).toBeDisabled();
  await box.getByRole('textbox').fill('Link không phù hợp');
  await send.click();
  await expect(drawer.getByRole('heading', { name: c.title })).toBeVisible();
  await drawer.getByRole('button', { name: 'Đóng' }).click();
  await expect(drawer).toHaveCount(0);

  await page.getByTestId('review-part-rejected').click();
  await expect(card(page, b.id)).toBeVisible();
  await card(page, b.id).getByTestId('review-unreject').click();
  await expect(card(page, b.id)).toHaveCount(0);
  await k.gv.dispose();
});

test('"Chấp nhận tất cả" hỏi trước và chỉ tính mục khớp bộ lọc', async ({ page }) => {
  const k = await setup(['Một', 'Hai']);
  const other = await setup(['Ngoài lọc']);
  await openQueue(page, k.hv, k.tag);
  await page.getByTestId('review-part-fresh').click();
  const all = page.getByTestId('review-accept');
  await expect(all).toContainText('(2)');
  await all.click();
  const box = page.getByRole('alertdialog');
  await box.getByRole('button', { name: 'Thôi' }).click();
  await expect(page.getByTestId('review-item')).toHaveCount(2);
  await all.click();
  await box.getByRole('button', { name: 'Chấp nhận tất cả' }).click();
  await expect(page.getByTestId('review-item')).toHaveCount(0);
  await expect(all).toBeDisabled();
  await page.getByTestId('lib-search').fill(other.tag);
  await expect(page.getByTestId('review-item')).toHaveCount(1);
  await k.gv.dispose();
  await other.gv.dispose();
});

test('Dạng hàng gọn; cửa sổ hẹp nhất (1024 px) không tràn ngang', async ({ page }) => {
  const k = await setup(['Tên rất dài để kiểm xem thẻ và hàng có tự xuống dòng trên màn hẹp']);
  await openQueue(page, k.hv, k.tag);
  await page.getByTestId('review-part-fresh').click();
  const item = page.getByTestId('review-item').first();
  await item.waitFor();
  await page.getByTestId('lib-view').click();
  const row = (await item.boundingBox())!;
  expect(row.height).toBeLessThan(160);
  await page.getByTestId('lib-view').click();

  await page.setViewportSize({ width: 1024, height: 780 });
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  for (const [path, ready] of [
    ['/#/kho', 'kho-item'],
    ['/#/kiem-duyet', 'review-submitted'],
  ]) {
    await page.goto(path);
    await page.getByTestId(ready).first().waitFor();
    await expect.poll(wide, { message: path }).toBeLessThanOrEqual(0);
  }
  await k.gv.dispose();
});
