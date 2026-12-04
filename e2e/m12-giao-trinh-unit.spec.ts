// Giáo trình theo đơn vị giảng dạy (bản phác `docs/ban-phac/giao-trinh/cay-giao-trinh.html`): Unit không chia lesson
// là đơn vị giảng dạy; "Khởi tạo Bài giảng" mở hai tab Thông tin, Bài giảng; "Gỡ Bài giảng" xóa; Unit có lesson là nhóm.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { approvedLesson } from './m12UiKit';

const ACADEMIC = 'hocvu@thu.local';
const uid = () => Math.random().toString(36).slice(2, 8);

test('Unit không chia lesson: Khởi tạo Bài giảng, soạn Nội dung, thêm bài giảng, rồi Gỡ', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const s = await freshSchool();
  const tag = uid();
  const c1 = await approvedLesson(s.teacher.email, `Bài Unit ${tag}`);
  const name = `Chỉ Unit ${tag}`;
  const hv = await as(ACADEMIC);
  const cu = await hv.post('/curricula', { name });
  const saved = async () =>
    ((await hv.get('/curricula')) as any[]).find((x) => x.id === cu.id)?.units[0];
  try {
    await loginPage(page, ACADEMIC);
    await page.goto(`/#/giao-trinh?gt=${cu.id}`);
    await page.getByTestId('gt-select').selectOption({ label: name });
    const dialog = page.getByRole('alertdialog');
    await page.getByTestId('gt-add-unit').click();
    await dialog.getByRole('button', { name: 'Thêm' }).click();
    // Mới tạo: chỉ có tên và nút Khởi tạo Bài giảng, chưa có tab; chấm rỗng; còn dấu + ở hàng Unit.
    await expect(page.getByTestId('gt-leaf-empty')).toBeVisible();
    await expect(page.getByTestId('gt-tab-body')).toHaveCount(0);
    await expect(page.getByTestId('gt-dot-off')).toHaveCount(1);
    await expect(page.getByTestId('gt-add-lesson-tree')).toHaveCount(1);
    await page.getByTestId('gt-init').click();
    // Đã khởi tạo: hai tab, chấm đặc, mất dấu + ở hàng Unit, nút đổi thành Gỡ Bài giảng.
    await expect(page.getByTestId('gt-tab-body')).toBeVisible();
    await expect(page.getByTestId('gt-dot-on')).toHaveCount(1);
    await expect(page.getByTestId('gt-add-lesson-tree')).toHaveCount(0);
    await expect(page.getByTestId('gt-drop')).toHaveText('Gỡ Bài giảng');
    // Tab Thông tin: gõ chữ, rời ô thì ghi (đã lọc HTML).
    const body = page
      .getByTestId('gt-lesson-info')
      .getByRole('textbox', { name: 'Nội dung buổi học' });
    await body.click();
    await page.keyboard.type('Mục tiêu buổi học');
    await page.getByTestId('gt-tab-lecture').click();
    await expect
      .poll(async () => (await saved())?.body, { timeout: 40_000 })
      .toContain('Mục tiêu buổi học');
    // Tab Bài giảng: thêm một nội dung từ thư viện.
    await page.getByTestId('gt-unit-set-add').click();
    const picker = page.getByTestId('lesson-picker');
    await picker.getByRole('searchbox').fill(tag);
    await picker.locator(`[data-testid="pick-row"][data-id="${c1}"] input`).check();
    await picker.getByTestId('pick-add').click();
    await expect(page.getByTestId('gt-unit-set-item')).toHaveCount(1);
    await expect
      .poll(async () => [(await saved())?.ready, (await saved())?.items])
      .toEqual([true, [c1]]);
    await expect(page.getByTestId('gt-node-own')).toHaveText('1');
    // Gỡ Bài giảng: hỏi xác nhận; Thôi thì giữ, Gỡ thì về trống và mất cả Nội dung lẫn bài giảng.
    await page.getByTestId('gt-drop').click();
    await dialog.getByRole('button', { name: 'Thôi' }).click();
    await expect(page.getByTestId('gt-tab-body')).toBeVisible();
    await page.getByTestId('gt-drop').click();
    await dialog.getByRole('button', { name: 'Gỡ Bài giảng' }).click();
    await expect(page.getByTestId('gt-leaf-empty')).toBeVisible();
    await expect(page.getByTestId('gt-add-lesson-tree')).toHaveCount(1);
    await expect
      .poll(async () => [(await saved())?.ready, (await saved())?.items, (await saved())?.body])
      .toEqual([undefined, [], undefined]);
  } finally {
    await hv.del(`/curricula/${cu.id}`);
    await hv.dispose();
  }
});

test('Unit có lesson là nhóm: không Khởi tạo được; lesson khởi tạo riêng', async ({ page }) => {
  test.setTimeout(90_000);
  const name = `Nhóm lesson ${uid()}`;
  const hv = await as(ACADEMIC);
  const cu = await hv.post('/curricula', { name });
  try {
    await loginPage(page, ACADEMIC);
    await page.goto(`/#/giao-trinh?gt=${cu.id}`);
    await page.getByTestId('gt-select').selectOption({ label: name });
    const dialog = page.getByRole('alertdialog');
    await page.getByTestId('gt-add-unit').click();
    await dialog.getByRole('button', { name: 'Thêm' }).click();
    // Dấu + ở hàng Unit thêm lesson; Unit thành nhóm: không còn nút Khởi tạo, không có tab.
    await page.getByTestId('gt-add-lesson-tree').click();
    await dialog.getByLabel('Tên').fill('Lesson một');
    await dialog.getByRole('button', { name: 'Thêm' }).click();
    await page.getByTestId('gt-node-unit').click();
    await expect(page.getByTestId('gt-lesson')).toHaveCount(1);
    await expect(page.getByTestId('gt-init')).toHaveCount(0);
    await expect(page.getByTestId('gt-tab-body')).toHaveCount(0);
    // Lesson chưa khởi tạo: chấm rỗng; không có dấu + (lesson là mục lá).
    await page.getByTestId('gt-node-lesson').click();
    await expect(page.getByTestId('gt-dot-off')).toHaveCount(1);
    await page.getByTestId('gt-init').click();
    await expect(page.getByTestId('gt-tab-body')).toBeVisible();
    await expect(page.getByTestId('gt-dot-on')).toHaveCount(1);
    // Máy chủ thử ghi lần đầu chậm (cỡ 7 giây), nên chờ lâu hơn mặc định.
    await expect
      .poll(
        async () => {
          const got = ((await hv.get('/curricula')) as any[]).find((x) => x.id === cu.id);
          return [got?.units[0]?.ready, got?.units[0]?.lessons[0]?.ready];
        },
        { timeout: 40_000 },
      )
      .toEqual([undefined, true]);
  } finally {
    await hv.del(`/curricula/${cu.id}`);
    await hv.dispose();
  }
});
