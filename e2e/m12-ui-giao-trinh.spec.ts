// 0.12.36 (sửa UI mốc 12 đợt 5): Kho giáo trình hai cột; trang cao một màn; chọn lesson hiện set; tìm theo mã.
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { approvedLesson, expectNoOverflow, unitOf } from './m12UiKit';

test.use({ viewport: { width: 1280, height: 820 } });

test('cây bên trái, chi tiết bên phải, trang không dài quá một màn', async ({ page }) => {
  const s = await freshSchool();
  const ref = await approvedLesson(s.teacher.email, 'Bài của cây');
  const hv = await as('hocvu@thu.local');
  const cur = await hv.post('/curricula', { name: `UI cây ${Date.now()}` });
  const unit = unitOf('u1', [{ name: 'Lesson một', items: [ref] }]);
  await hv.put(`/curricula/${cur.id}`, { name: cur.name, units: [unit] });
  const code = unit.lessons[0].code;
  await loginPage(page, 'hocvu@thu.local');
  await page.goto(`/#/giao-trinh?gt=${cur.id}&muc=g`);
  await expect(page.getByTestId('gt-tree')).toBeVisible();
  await expect(page.getByTestId('gt-users-list')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(900);
  await page.getByTestId('gt-search').fill(code);
  await page.getByTestId('gt-node-lesson').first().click();
  await expect(page.getByTestId('gt-detail-code')).toHaveText(code);
  await expect(page).toHaveURL(/muc=l\./);
  await expectNoOverflow(page, '[data-testid="gt-pane"]');
  await hv.del(`/curricula/${cur.id}`);
  await hv.dispose();
});
