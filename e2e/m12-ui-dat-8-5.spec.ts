// Kế hoạch UI 8,5 (`docs/KE-HOACH-UI-MOC-12-DAT-8-5.md`), các đợt C–F (0.12.44–0.12.47): mỗi ca kiểm phần
// thay đổi chính của một màn theo bản phác.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { readFileSync } from 'node:fs';
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage, seedOnce } from './m11Kit';
import { approvedLesson, lessonInSession, unitOf } from './m12UiKit';
import { sessionsOn, startTodayLive } from './m12Ux';

const SAMPLE = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));
test.use({ viewport: { width: 1440, height: 900 } });
// Nhiều ca đăng nhập tài khoản mẫu ngay: nạp dữ liệu trước để chạy được riêng trên kho trống.
test.beforeAll(async () => {
  await seedOnce();
});

// ---------- Đợt C (0.12.44): màn 1, 2, 9 ----------

test('C màn 1: một hàng tab, loại bài là chip, lưới 4 cột, tối đa 24 thẻ', async ({ page }) => {
  await loginPage(page, 'hocvu@thu.local');
  await page.goto('/#/kho');
  const first = page.getByTestId('kho-item').first();
  await first.or(page.getByText(/Chưa có mục nào/)).waitFor();
  await expect(page.locator('.lib-tabs')).toHaveCount(1);
  // 0.12.170: bộ lọc Loại là một ô chọn (mặc định Tất cả), không còn chip.
  await expect(page.getByTestId('lib-kind')).toHaveValue('');
  test.skip(!(await first.count()), 'thư viện trống');
  const cols = await page
    .getByTestId('kho-list')
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  expect(cols).toBe(4);
  expect(await page.getByTestId('kho-item').count()).toBeLessThanOrEqual(25);
  await page.getByTestId('lib-kind').selectOption('course');
  await expect(page.getByTestId('lib-kind')).toHaveValue('course');
  for (const k of await page
    .getByTestId('kho-item')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-kind'))))
    expect(k).toBe('course');
});

test('C màn 2: hàng đầu trang có nút, không còn thẻ "Thao tác"; "Đang dùng ở" có buổi đã thêm', async ({
  page,
}) => {
  const s = await freshSchool(['An']);
  const list = (await sessionsOn(s, [2])) as any[];
  const id = await lessonInSession(s, list[0].id, 'Bài đang dùng');
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/thu-vien/${id}`);
  await expect(page.getByTestId('res-head')).toBeVisible();
  await expect(page.getByTestId('res-head').getByTestId('kho-use')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Thao tác', exact: true })).toHaveCount(0);
  // Panel ba thẻ: buổi đã thêm nằm ở "Nơi dùng", chế độ hiển thị ở "Chia sẻ".
  await page.getByRole('tab', { name: 'Nơi dùng' }).click();
  await expect(page.getByTestId('res-session')).toHaveCount(1);
  await expect(page.getByTestId('res-session')).toContainText('thêm vào buổi');
  await page.getByRole('tab', { name: 'Chia sẻ' }).click();
  // Chủ bài không đổi chế độ: không có thẻ chọn, chỉ có dòng "Đang là" kèm khóa.
  await expect(page.getByTestId('res-visibility')).toContainText('Đang là');
  await expect(page.getByTestId('res-vis-public')).toHaveCount(0);
  await expect(page.getByTestId('res-vis-apply')).toHaveCount(0);
});

test('C màn 2: Học vụ chọn thẻ chế độ rồi mới xác nhận', async ({ page }) => {
  await loginPage(page, 'hocvu@thu.local');
  await page.goto('/#/kho');
  const first = page.getByTestId('kho-item').first();
  await first.or(page.getByText(/Chưa có mục nào/)).waitFor();
  test.skip(!(await first.count()), 'thư viện trống');
  // Bấm thẻ là vào thẳng trang chi tiết (loại chưa chuyển trang vẫn qua ngăn xem nhanh).
  await first.getByTestId('kho-open').click();
  await page
    .getByTestId('lib-detail')
    .click({ timeout: 2000 })
    .catch(() => undefined);
  await page.getByRole('tab', { name: 'Chia sẻ' }).click();
  const apply = page.getByTestId('res-vis-apply');
  await expect(apply).toBeDisabled();
  const other = page
    .getByTestId('res-visibility')
    .locator('input[type=radio]:not(:checked)')
    .first();
  await other.check();
  await expect(apply).toBeEnabled();
  await expect(apply).toContainText('Đổi sang');
});

// Luồng duyệt tạm bỏ: màn Duyệt bài đang tắt.
test.skip('C màn 9: thẻ quyết định, dòng chủ bài và số lớp, nút "Mở xem thử" ở hàng tiêu đề', async ({
  page,
}) => {
  const s = await freshSchool();
  const gv = await as(s.teacher.email);
  const id = `c_ui_c_${Math.random().toString(36).slice(2, 8)}`;
  await gv.put(`/lib/courses/${id}`, {
    client: 'e2e',
    course: { ...SAMPLE, id, title: `Chờ ${id}`, status: 'draft', doneAt: null },
  });
  await gv.post(`/lib/items/${id}/submit`, { client: 'e2e' });
  await gv.dispose();
  await loginPage(page, 'hocvu@thu.local');
  await page.goto('/#/cho-duyet');
  await page.getByTestId('queue-item').filter({ hasText: id }).click();
  const detail = page.getByTestId('queue-detail');
  await expect(detail.getByTestId('review-open')).toHaveText('Mở xem thử');
  await expect(detail.getByTestId('review-owner')).toContainText(/đã dùng cho \d+ lớp/);
  await expect(detail.locator('.ops-choice')).toHaveCount(3);
  await detail.getByTestId('review-curriculum').check();
  await expect(detail.locator('.ops-choice[data-checked]')).toContainText('Theo giáo trình');
  // Cột chi tiết dãn: rộng hơn 600 px ở khung 1440.
  const box = (await detail.boundingBox())!;
  expect(box.width).toBeGreaterThan(600);
});

// ---------- Đợt D (0.12.45): màn 3, 6a, 6b, 6c ----------

test('D màn 3: hàng lesson một dòng có số mục; cây ghi số mục; khung lesson có đường dẫn và giải thích', async ({
  page,
}) => {
  const s = await freshSchool();
  const ref = await approvedLesson(s.teacher.email, 'Bài của lesson');
  const hv = await as('hocvu@thu.local');
  const cu = await hv.post('/curricula', { name: `UI D ${Date.now()}` });
  await hv.put(`/curricula/${cu.id}`, {
    name: cu.name,
    units: [unitOf('u1', [{ name: 'Lesson một', items: [ref] }])],
  });
  await loginPage(page, 'hocvu@thu.local');
  await page.goto(`/#/giao-trinh?gt=${cu.id}&muc=u.u1`);
  const row = page.getByTestId('gt-lesson').first();
  await expect(row).toContainText('1 mục');
  const h = (await row.boundingBox())!.height;
  expect(h).toBeLessThan(56);
  await expect(page.getByTestId('gt-node-count').first()).toHaveText('1');
  // Định mức chỉ hiện một lần (ô nhập cho Học vụ).
  await expect(page.getByTestId('gt-quota')).toHaveCount(1);
  await row.getByTestId('gt-lesson-open').click();
  await expect(page.getByTestId('gt-crumbs')).toContainText('Unit 1');
  await page.getByTestId('gt-tab-lecture').click();
  await expect(page.getByTestId('gt-lesson-users')).toHaveCount(0);
  await hv.del(`/curricula/${cu.id}`);
  await hv.dispose();
});

test('D màn 6a–6c: một khung chung, tiêu đề nêu buổi, cột nhóm; 6b bấm hàng để xem trước; 6c có "Cả lớp"', async ({
  page,
}) => {
  const s = await freshSchool(['An', 'Bình']);
  const list = (await sessionsOn(s, [2])) as any[];
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}?buoi=${list[0].id}`);
  await page.getByRole('tab', { name: 'Bài giảng' }).click();
  await page.getByTestId('prep-add-curriculum').click();
  const a = page.getByTestId('curriculum-box');
  await expect(a.getByTestId('pickbox-session')).toContainText('Buổi');
  await expect(a.getByTestId('curriculum-box-add')).toHaveCount(0);
  await a.getByTestId('pickbox-to-library').click();
  const b = page.getByTestId('resource-picker');
  await expect(b.getByTestId('pickbox-session')).toContainText('Buổi');
  await expect(b.getByRole('button', { name: 'Xem trước' })).toHaveCount(0);
  const row = b.getByTestId('pick-row').first();
  if (await row.count()) {
    await row.locator('b').first().click();
    await expect(row).toHaveAttribute('aria-current', 'true');
    await expect(b.getByTestId('pick-preview')).toContainText(
      (await row.locator('b').textContent())!,
    );
  }
  await b.getByTestId('pick-src-mine').click();
  await expect(b.getByTestId('pick-upload')).toBeVisible();
  await b.getByTestId('pickbox-to-student').click();
  const c = page.getByTestId('work-box');
  await expect(c.getByTestId('work-box-all')).toHaveAttribute('aria-current', 'true');
  await expect(c.getByTestId('work-box-class-row')).toHaveCount(2);
  await expect(c.getByTestId('work-box-student').first()).toContainText('0');
  await c.getByTestId('pickbox-to-curriculum').click();
  await expect(page.getByTestId('curriculum-box')).toBeVisible();
});

// ---------- Đợt E (0.12.46): màn 4, 5, 14, 15 ----------

test('E màn 4: buổi sắp tới hiện ngay có nút Chuẩn bị; "Còn dang dở" có nhãn; không lặp nút ở hành trình', async ({
  page,
}) => {
  const s = await freshSchool(['An']);
  const list = (await sessionsOn(s, [-1, 1, 2, 3, 4])) as any[];
  const gv = await as(s.teacher.email);
  await gv.post(`/schools/${s.sid}/classes/${s.classId}/sessions/${list[0].id}/late`, {});
  await gv.dispose();
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  await expect(page.getByTestId('brief-upcoming-row')).toHaveCount(3);
  await expect(page.getByTestId('brief-upcoming-prepare')).toHaveCount(3);
  await expect(page.getByTestId('brief-partial').locator('.ops-badge').first()).toBeVisible();
  await expect(page.getByTestId('brief-partial').locator('ul')).toHaveCSS(
    'list-style-type',
    'none',
  );
  await expect(page.getByTestId('journey-prepare')).toHaveCount(0);
  await expect(page.getByTestId('journey-next')).toBeVisible();
});

test('E màn 5: tab Thông tin có Thông tin chung, Tên buổi học và Lesson Plan; không còn "Buổi trước" và "Xem trang lớp"', async ({
  page,
}) => {
  const s = await freshSchool(['An']);
  const list = (await sessionsOn(s, [-1, 2])) as any[];
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}?buoi=${list[1].id}`);
  await expect(page.getByTestId('sb-title')).toBeVisible();
  await expect(page.getByTestId('content-editor')).toBeVisible();
  await expect(page.getByTestId('plan')).toBeVisible();
  await expect(page.getByTestId('prep-box-last')).toHaveCount(0);
  await expect(page.getByTestId('prep-class-link')).toHaveCount(0);
});

test('E màn 14: Lịch dạy: lịch ở giữa, Việc tồn là cột phải 300px; lịch chuyển tuần / tháng', async ({
  page,
}) => {
  const s = await freshSchool(['An']);
  await sessionsOn(s, [3]);
  await loginPage(page, s.teacher.email);
  await page.goto('/#/hom-nay');
  await expect(page.getByTestId('today-near')).toHaveCount(0);
  const backlog = (await page.getByTestId('today-backlog-empty').boundingBox())!;
  const week = (await page.getByTestId('week').boundingBox())!;
  // 0.13.4: Việc tồn là cột bên phải lịch, cùng mép trên.
  expect(backlog.x).toBeGreaterThan(week.x + week.width - 2);
  expect(Math.abs(backlog.y - week.y)).toBeLessThan(40);
  expect(Math.abs(backlog.width - 300)).toBeLessThan(4);
  await expect(page.getByTestId('today-backlog-empty')).toContainText('Không còn việc tồn');
  await page.getByRole('button', { name: 'Tháng', exact: true }).click();
  await expect(page.getByTestId('month-day')).toHaveCount(42);
  await expect(page.getByTestId('month-item')).toHaveCount(1);
});

test('E màn 15: tab Hoạt động có nút điểm danh viền rỗng, gửi phụ huynh ở "⋯"; Báo cáo hai phần', async ({
  page,
}) => {
  const s = await freshSchool(['An', 'Bình']);
  const list = (await sessionsOn(s, [-1])) as any[];
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}?buoi=${list[0].id}`);
  await page.getByRole('tab', { name: 'Hoạt động' }).click(); // mở tab ghi sổ của buổi quá giờ thì hỏi ghi sổ bù
  await page.getByRole('button', { name: 'Ghi sổ buổi này' }).last().click();
  await expect(page.getByTestId('tab-activity')).toBeVisible();
  const row = page.getByTestId('after-row').first();
  const bg = await row
    .getByRole('button', { name: 'Có mặt', exact: true })
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg).toBe('rgba(0, 0, 0, 0)');
  await expect(row.getByTestId('after-share')).toHaveCount(0);
  await row.getByTestId('more').click();
  await expect(row.getByTestId('after-share')).toBeVisible();
  await page.getByRole('tab', { name: 'Báo cáo' }).click();
  await expect(page.getByTestId('report-parents')).toBeVisible();
  await expect(page.getByTestId('report-internal')).toBeVisible();
  await expect(page.getByTestId('after-copy-all')).toBeVisible();
});

// ---------- Đợt F (0.12.47): màn 8, 10, 11a–11c, 12, 16A ----------

test('F màn 8: chi tiết là hộp giữa màn; có trạng thái, Đặt lại mật khẩu, Khóa', async ({
  page,
}) => {
  await freshSchool();
  await loginPage(page, 'admin@thu.local');
  await page.goto('/#/he-thong');
  const row = page.getByTestId('sys-person').filter({ hasText: 'Học vụ' }).first();
  await row.click();
  const side = page.getByTestId('sys-person-drawer');
  await expect(side).toBeVisible();
  const d = (await side.boundingBox())!;
  const view = page.viewportSize()!;
  expect(Math.abs(d.x + d.width / 2 - view.width / 2)).toBeLessThanOrEqual(2);
  expect(Math.abs(d.y + d.height / 2 - view.height / 2)).toBeLessThanOrEqual(2);
  expect(d.height).toBeLessThanOrEqual(view.height);
  await expect(side.getByTestId('sys-person-status')).toBeVisible();
  await expect(side.getByTestId('sys-person-reset')).toBeVisible();
  await expect(
    side.getByTestId('sys-person-lock').or(side.getByTestId('sys-person-unlock')),
  ).toBeVisible();
});

test('F màn 10: lịch gộp theo giai đoạn; buổi sắp tới cùng bố cục; có nút Dời buổi, Dạy thay', async ({
  page,
}) => {
  const s = await freshSchool(['An', 'Bình']);
  await sessionsOn(s, [2, 9]);
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  await page.getByRole('tab', { name: 'Cài đặt lớp' }).click();
  await expect(page.getByTestId('schedule-phase').first()).toBeVisible();
  const tools = page.getByTestId('class-side-tools');
  await expect(tools.getByRole('link', { name: 'Dời buổi…' })).toHaveAttribute(
    'href',
    `#/truong/${s.sid}/lich`,
  );
  await expect(tools.getByRole('link', { name: 'Phân công dạy thay…' })).toBeVisible();
  await expect(page.getByTestId('class-side-students')).toContainText('đang học');
});

test('F màn 11c: Bảo lưu chọn sẵn lớp khi em chỉ có một lớp; ô ngày quay lại có gợi ý', async ({
  page,
}) => {
  const s = await freshSchool(['An']);
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/hoc-sinh`);
  const row = page.getByTestId('school-student-row').first();
  await row.getByTestId('more').click();
  await row.getByTestId('row-pause').click();
  const panel = page.getByTestId('status-panel');
  await expect(panel.getByTestId('status-class').locator('input').first()).toBeChecked();
  await expect(panel.getByTestId('status-back-hint')).toHaveText(
    'Để trống = chưa biết ngày quay lại',
  );
});

test('F màn 16A: có danh sách thì ô mã thu gọn; em đã vào làm mờ; nút "Vào buổi" nằm trong khung tên', async ({
  page,
  browser,
}) => {
  const s = await freshSchool(['Nguyễn An', 'Trần Bình']);
  await loginPage(page, s.teacher.email);
  await page.goto('/#/hom-nay');
  const code = await startTodayLive(page, s);
  const one = await (await browser.newContext()).newPage();
  await one.goto('/#/hoc');
  await one.getByLabel('Mã buổi').fill(code);
  await one.getByTestId('learn-names').getByRole('button', { name: 'Nguyễn An' }).click();
  await one.getByRole('button', { name: 'Vào buổi' }).click();
  const kid = await (await browser.newContext({ viewport: { width: 390, height: 700 } })).newPage();
  await kid.goto('/#/hoc');
  await kid.getByLabel('Mã buổi').fill(code);
  const names = kid.getByTestId('learn-names');
  await expect(names.getByRole('button', { name: /Nguyễn An/ })).toContainText('đã vào');
  await expect(kid.locator('.learn__card--slim')).toHaveCount(1);
  await names.getByRole('button', { name: 'Trần Bình' }).click();
  await expect(kid.getByRole('button', { name: 'Vào buổi' })).toBeInViewport();
});
