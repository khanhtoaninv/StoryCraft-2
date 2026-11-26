// 0.12.49: `base.css` khóa cuộn trang cho trình soạn; màn vận hành và màn học sinh phải lăn chuột xuống được.
// Dùng `mouse.wheel` thật: các lệnh bấm của Playwright tự cuộn bằng mã nên không phát hiện được lỗi này.
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { freshSchool, loginPage } from './m11Kit';
import { startTodayLive } from './m12Ux';

test.use({ viewport: { width: 1280, height: 400 } });

const NAMES = Array.from({ length: 24 }, (_, i) => `Học sinh ${String(i + 1).padStart(2, '0')}`);
const scrollY = (page: Page) => page.evaluate(() => window.scrollY);
const taller = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight + 100);

/** Lăn chuột ở giữa trang tới khi đáy trang vào tầm nhìn. */
async function wheelToBottom(page: Page) {
  await expect.poll(() => taller(page)).toBe(true);
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width / 2, height / 2);
  await expect
    .poll(async () => {
      await page.mouse.wheel(0, 1000);
      return page.evaluate(
        () => document.documentElement.scrollHeight - window.innerHeight - window.scrollY,
      );
    })
    .toBeLessThan(2);
}

test('màn vận hành: lăn chuột tới đáy trang; mở ngăn bên thì nền đứng yên', async ({ page }) => {
  const s = await freshSchool(NAMES);
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/hoc-sinh`);
  await expect(page.getByTestId('school-student-row')).toHaveCount(NAMES.length);
  await wheelToBottom(page);
  await expect(page.getByTestId('school-student-row').last()).toBeInViewport();

  await page.getByTestId('school-student').last().click();
  await expect(page.getByTestId('student-drawer')).toBeVisible();
  const at = await scrollY(page);
  // Lăn trên vùng tối bên trái ngăn.
  await page.mouse.move(100, 200);
  await page.mouse.wheel(0, -1000);
  await page.waitForTimeout(300);
  expect(await scrollY(page)).toBe(at);
});

test('màn học sinh: lăn chuột tới đáy danh sách tên', async ({ page, browser }) => {
  const s = await freshSchool(NAMES);
  await loginPage(page, s.teacher.email);
  await page.goto('/#/hom-nay');
  const code = await startTodayLive(page, s);
  const kid = await (await browser.newContext({ viewport: { width: 390, height: 500 } })).newPage();
  await kid.goto('/#/hoc');
  await kid.getByLabel('Mã buổi').fill(code);
  await expect(kid.getByTestId('learn-names').getByRole('button')).toHaveCount(NAMES.length);
  await wheelToBottom(kid);
  await expect(
    kid.getByTestId('learn-names').getByRole('button', { name: NAMES.at(-1)! }),
  ).toBeInViewport();
});
