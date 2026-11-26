// Mốc 11 đợt 5 (0.11.6): bài giảng trên máy chủ. Sửa trên máy A, máy B mở thấy bản mới (≤ 2 giây sau
// khi A sửa); B mở khi A đang sửa thì chỉ xem, thấy tên A; A đóng bài, hoặc A mất tín hiệu 2 phút (đồng
// hồ giả), thì B được sửa; bài trên máy ở "Course trên máy" (menu ☰). Mốc 12 đợt 2: bài nằm ở
// "Của tôi" của tài khoản (`/lib`), chỉ chủ bài sửa nên "máy B" là chính chủ bài trên máy khác.
/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc */
import { request, type Browser, type Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { as, BASE, freshSchool, loginPage } from './m11Kit';

/** Một "máy": ngữ cảnh trình duyệt riêng, đã đăng nhập, đang ở trang chủ với nơi lưu là trường. */
async function machine(browser: Browser, email: string) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await loginPage(page, email);
  await page.goto('/#/kho/cua-toi');
  await expect(page.getByTestId('lib-create')).toBeVisible();
  return page;
}

/** Tạo bài bằng giao diện; trả id. */
async function createCourse(page: Page, title: string) {
  await page.getByTestId('lib-create').click();
  await page.getByTestId('lib-create-course').click();
  await page.getByLabel('Tên course mới').fill(title);
  await page.getByRole('button', { name: 'Tạo và mở trình soạn' }).click();
  await expect(page.getByTestId('topbar')).toBeVisible();
  return decodeURIComponent(/#\/c\/(.+)$/.exec(page.url())![1]);
}

const edit = (page: Page, name: string) =>
  page.evaluate((n) => {
    const sc = (window as any).__sc;
    return sc.store.edit('Đổi tên slide', (d: any) => {
      d.scenes[0].slides[0].name = n;
    });
  }, name);

const ageLock = async (school: string, course: string) => {
  const c = await request.newContext({ baseURL: BASE });
  await c.post('/api/v1/dev/course-lock-age', { data: { school, course, ms: 121_000 } });
  await c.dispose();
};

test('sửa trên máy A, máy B mở thấy bản mới; bản trên máy chủ cập nhật trong 2 giây', async ({
  browser,
}) => {
  const s = await freshSchool();
  const a = await machine(browser, s.teacher.email);
  const id = await createCourse(a, 'Bài trên máy chủ');
  const t0 = Date.now();
  expect(await edit(a, 'Slide sửa ở máy A')).toBe(true);
  const admin = await as(s.teacher.email);
  await expect
    .poll(async () => (await admin.get(`/lib/courses/${id}`)).course.scenes[0].slides[0].name, {
      timeout: 2000,
      intervals: [100],
    })
    .toBe('Slide sửa ở máy A');
  expect(Date.now() - t0).toBeLessThan(2000);
  await expect(a.getByTestId('save-status')).toHaveAttribute('data-status', 'saved');
  // A đóng bài; B (cùng người, máy khác) mở thấy đúng bản mới và sửa được.
  await a.getByRole('button', { name: 'Về danh sách course' }).click();
  await expect(a.getByTestId('kho-item').first()).toContainText('Bài trên máy chủ');
  const b = await machine(browser, s.teacher.email);
  await expect(b.getByTestId('kho-item')).toContainText('Bài trên máy chủ');
  await b.getByTestId('kho-item').getByTestId('more').click();
  await b.getByTestId('lib-act-edit').click();
  await expect(b.getByTestId('topbar')).toBeVisible();
  const name = await b.evaluate(
    () => (window as any).__sc.store.getState().course.scenes[0].slides[0].name,
  );
  expect(name).toBe('Slide sửa ở máy A');
  await expect(b.getByTestId('view-only')).toHaveCount(0);
  await admin.dispose();
});

test('B mở khi A đang sửa thì chỉ xem và thấy tên A; A đóng bài thì B "Thử sửa lại" được', async ({
  browser,
}) => {
  const s = await freshSchool();
  const a = await machine(browser, s.teacher.email);
  const id = await createCourse(a, 'Bài khóa');
  const b = await machine(browser, s.teacher.email);
  await b.goto(`/#/c/${encodeURIComponent(id)}`);
  const banner = b.getByTestId('view-only');
  await expect(banner).toContainText('Chỉ xem');
  await expect(banner).toContainText(/Giáo viên \w+ đang sửa/);
  // Chỉ xem: không thêm được gì, sửa qua hàm trung tâm bị từ chối.
  await expect(b.getByRole('button', { name: 'Block', exact: true })).toBeDisabled();
  expect(await edit(b, 'B cố sửa')).toBe(false);
  // Vẫn đang có người sửa: bấm "Thử sửa lại" vẫn chỉ xem.
  await banner.getByRole('button', { name: 'Thử sửa lại' }).click();
  await expect(banner).toBeVisible();
  // A đóng bài (nhả khóa).
  await a.getByRole('button', { name: 'Về danh sách course' }).click();
  await expect(a.getByTestId('lib-create')).toBeVisible();
  await banner.getByRole('button', { name: 'Thử sửa lại' }).click();
  await expect(b.getByTestId('view-only')).toHaveCount(0);
  expect(await edit(b, 'B sửa được')).toBe(true);
  await expect(b.getByTestId('save-status')).toHaveAttribute('data-status', 'saved');
});

test('A mất tín hiệu 2 phút (đồng hồ giả) thì B được sửa', async ({ browser }) => {
  const s = await freshSchool();
  const a = await machine(browser, s.teacher.email);
  const id = await createCourse(a, 'Bài mất tín hiệu');
  const b = await machine(browser, s.teacher.email);
  await b.goto(`/#/c/${encodeURIComponent(id)}`);
  await expect(b.getByTestId('view-only')).toBeVisible();
  // Máy A tắt hẳn (không còn tín hiệu, không kịp nhả khóa).
  await a.context().setOffline(true);
  await ageLock(s.sid, id);
  await b.getByTestId('view-only').getByRole('button', { name: 'Thử sửa lại' }).click();
  await expect(b.getByTestId('view-only')).toHaveCount(0);
  expect(await edit(b, 'B tiếp quản')).toBe(true);
  await expect(b.getByTestId('save-status')).toHaveAttribute('data-status', 'saved');
});

test('"Course trên máy" chỉ có bài trên máy; bài của tài khoản ở "Của tôi"', async ({ page }) => {
  const s = await freshSchool();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/kho/cua-toi');
  await createCourse(page, 'Bài của trường');
  await page.getByRole('button', { name: 'Về danh sách course' }).click();
  await expect(page.getByTestId('kho-item')).toHaveCount(1);
  await page.getByTestId('account-menu').click();
  await page.getByTestId('menu-local').click();
  await expect(page.getByTestId('course-item')).toHaveCount(0);
  await page.getByLabel('Tên course mới').fill('Bài trên máy');
  await page.getByRole('button', { name: 'Tạo course' }).click();
  await expect(page.getByTestId('topbar')).toBeVisible();
  await page.getByRole('button', { name: 'Về danh sách course' }).click();
  await expect(page.getByTestId('course-item')).toContainText('Bài trên máy');
  await expect(page.getByTestId('course-item')).toHaveCount(1);
  await page.goto('/#/kho/cua-toi');
  await expect(page.getByTestId('kho-item')).toContainText('Bài của trường');
  await expect(page.getByTestId('kho-item')).toHaveCount(1);
  // Bài trên máy không lên máy chủ.
  const gv = await as(s.teacher.email);
  const list = await gv.get('/lib/mine');
  expect(list.map((m: any) => m.title)).toEqual(['Bài của trường']);
  await gv.dispose();
});
