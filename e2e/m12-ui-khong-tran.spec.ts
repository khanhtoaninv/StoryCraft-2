// 0.12.42 (kế hoạch UI 8,5, đợt A): 18 màn mốc 12 không tràn ngang ở 1280 × 820 và 1440 × 900 (trang, ngăn,
// hộp, vùng cuộn); khung xem trước ở Duyệt bài chạy bài thật, không báo "Không tìm thấy course".
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { sessionsOn, startTodayLive } from './m12Ux';
import { approvedLesson, unitOf } from './m12UiKit';

const SAMPLE = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));
const SIZES = [
  { width: 1280, height: 820 },
  { width: 1440, height: 900 },
] as const;

/**
 * Không có thanh cuộn ngang: trang không rộng hơn khung nhìn; mọi vùng cuộn (ngăn, hộp, bảng) không rộng hơn
 * chính nó; không nút / ô nào thò ra ngoài khung nhìn. Trả tên vùng lỗi để báo dễ đọc.
 */
async function expectNoSideScroll(page: Page, screen: string) {
  await page.waitForTimeout(200);
  const bad = await page.evaluate(() => {
    const out: string[] = [];
    const name = (el: Element) =>
      el.getAttribute('data-testid') ||
      (typeof el.className === 'string' && el.className.split(' ')[0]) ||
      el.tagName.toLowerCase();
    const de = document.documentElement;
    if (de.scrollWidth > window.innerWidth + 1)
      out.push(`trang rộng ${de.scrollWidth} > ${window.innerWidth}`);
    for (const el of document.querySelectorAll<HTMLElement>('body *')) {
      if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
      const ox = getComputedStyle(el).overflowX;
      if ((ox === 'auto' || ox === 'scroll') && el.scrollWidth > el.clientWidth + 1)
        out.push(`${name(el)} tràn ${el.scrollWidth - el.clientWidth}px`);
    }
    for (const el of document.querySelectorAll('button, select, input, textarea, a.ui-btn')) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1))
        out.push(
          `${(el.getAttribute('aria-label') || el.textContent || name(el)).trim()} ra ngoài`,
        );
    }
    return out;
  });
  expect(bad, `màn ${screen}`).toEqual([]);
}

const closeDrawer = (page: Page, id: string) =>
  page.getByTestId(id).getByRole('button', { name: 'Đóng' }).first().click();

for (const size of SIZES) {
  test.describe(`${size.width}×${size.height}`, () => {
    test.use({ viewport: size });

    test('giáo viên: màn 1, 4, 5, 6a–6c, 14, 15', async ({ page }) => {
      const s = await freshSchool(['An', 'Bình']);
      const list = (await sessionsOn(s, [-1, 2, 9])) as any[];
      await loginPage(page, s.teacher.email);

      await page.goto('/#/kho');
      await page
        .getByTestId('kho-item')
        .first()
        .or(page.getByText(/Chưa có mục nào/))
        .waitFor();
      await expectNoSideScroll(page, '1 Thư viện');

      await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
      await expect(page.getByTestId('journey-week').first()).toBeAttached();
      await expectNoSideScroll(page, '4 Trang lớp');

      await page.goto(`/#/truong/${s.sid}/lop/${s.classId}?buoi=${list[1].id}`);
      await expect(page.getByTestId('tab-info')).toBeVisible();
      await expectNoSideScroll(page, '5 Trang buổi · Thông tin');
      await page.getByRole('tab', { name: 'Bài giảng' }).click();
      await expect(page.getByTestId('panel-items')).toBeVisible();
      await expectNoSideScroll(page, '5 Trang buổi · Bài giảng');

      await page.getByTestId('prep-add-curriculum').click();
      await expect(page.getByTestId('curriculum-box')).toBeVisible();
      await expectNoSideScroll(page, '6a Chọn từ giáo trình');
      await closeDrawer(page, 'curriculum-box');

      await page.getByTestId('items-add').click();
      await expect(page.getByTestId('resource-picker')).toBeVisible();
      await expectNoSideScroll(page, '6b Chọn từ Thư viện');
      await closeDrawer(page, 'resource-picker');

      await page.getByTestId('prep-work-add').click();
      await expect(page.getByTestId('work-box')).toBeVisible();
      await expectNoSideScroll(page, '6c Sản phẩm học sinh');
      await closeDrawer(page, 'work-box');

      await page.goto('/#/hom-nay');
      await expect(page.getByTestId('week')).toBeVisible();
      await expectNoSideScroll(page, '14 Lịch dạy');

      await page.goto(`/#/truong/${s.sid}/lop/${s.classId}?buoi=${list[0].id}`);
      await page.getByRole('tab', { name: 'Hoạt động' }).click(); // mở tab ghi sổ của buổi quá giờ thì hỏi ghi sổ bù
      await page.getByRole('button', { name: 'Ghi sổ buổi này' }).last().click();
      await expect(page.getByTestId('tab-activity')).toBeVisible();
      await expectNoSideScroll(page, '15 Hoạt động');
      await page.getByRole('tab', { name: 'Báo cáo' }).click();
      await expect(page.getByTestId('tab-report')).toBeVisible();
      await expectNoSideScroll(page, '15 Báo cáo');
    });

    test('Học vụ: màn 2, 3, 9', async ({ page }) => {
      const s = await freshSchool();
      const gv = await as(s.teacher.email);
      const id = `c_ui_a_${Math.random().toString(36).slice(2, 8)}`;
      await gv.put(`/lib/courses/${id}`, {
        client: 'e2e',
        course: { ...SAMPLE, id, title: `Chờ ${id}`, status: 'draft', doneAt: null },
      });
      await gv.post(`/lib/items/${id}/submit`, { client: 'e2e' });
      await gv.dispose();
      // Màn 3 phải kiểm khi có dữ liệu: tự tạo một giáo trình có hai lesson.
      const refs = [
        await approvedLesson(s.teacher.email, `Bài một ${id}`),
        await approvedLesson(s.teacher.email, `Bài hai có tên rất dài để kiểm tự cắt dòng ${id}`),
      ];
      const hv = await as('hocvu@thu.local');
      const cu = await hv.post('/curricula', { name: `Tràn ${id}` });
      const lessons = refs.map((r, i) => ({ name: `Lesson ${i + 1} của ${id}`, items: [r] }));
      await hv.put(`/curricula/${cu.id}`, { name: cu.name, units: [unitOf('u1', lessons)] });
      await loginPage(page, 'hocvu@thu.local');

      await page.goto('/#/kho');
      const first = page.getByTestId('kho-item').first();
      await first.or(page.getByText(/Chưa có mục nào/)).waitFor();
      if (await first.count()) {
        await first.getByTestId('kho-open').click();
        // Loại đã chuyển sang §11.8 mở thẳng màn xem; loại khác qua hộp "Xem".
        const detail = page.getByTestId('resource-detail');
        const more = page.getByTestId('lib-detail');
        await detail.or(more).first().waitFor();
        if (await more.count()) await more.click();
        await expect(detail).toBeVisible();
        await expectNoSideScroll(page, '2 Chi tiết tài nguyên');
      }

      await page.goto(`/#/giao-trinh?gt=${cu.id}`);
      await expect(page.getByTestId('gt')).toBeVisible({ timeout: 20_000 });
      await expectNoSideScroll(page, '3 Kho giáo trình');
      const lesson = page.getByTestId('gt-node-lesson').first();
      if (await lesson.count()) {
        await lesson.click();
        await expect(page.getByTestId('gt-detail-code')).toBeVisible();
        await expectNoSideScroll(page, '3 Kho giáo trình (lesson)');
      }

      await hv.del(`/curricula/${cu.id}`);
      await hv.dispose();
    });

    test('Vận hành: màn 10, 11a–11c, 12; Admin: màn 8', async ({ page }) => {
      const s = await freshSchool(['An', 'Bình']);
      await sessionsOn(s, [2, 9]);
      const qt = await as(s.admin.email);
      await qt.post(`/schools/${s.sid}/classes`, { name: '4B' });
      await qt.dispose();
      await loginPage(page, s.admin.email);

      await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
      await page.getByRole('tab', { name: 'Cài đặt lớp' }).click();
      await expect(page.getByTestId('schedule-summary').first()).toBeVisible();
      await expectNoSideScroll(page, '10 Lớp và lịch');

      await page.goto(`/#/truong/${s.sid}/hoc-sinh`);
      const row = page.getByTestId('school-student-row').first();
      await expect(row).toBeVisible();
      await expectNoSideScroll(page, '11a Học sinh');
      await row.getByTestId('row-enroll').click();
      await expect(page.getByTestId('enroll-panel')).toBeVisible();
      await expectNoSideScroll(page, '11b Gán lớp');
      await closeDrawer(page, 'enroll-panel');
      await row.getByTestId('more').click();
      await row.getByTestId('row-pause').click();
      await expect(page.getByTestId('status-panel')).toBeVisible();
      await expectNoSideScroll(page, '11c Bảo lưu');
      await closeDrawer(page, 'status-panel');

      await page.goto(`/#/truong/${s.sid}/giao-vien`);
      await page.getByTestId('staff-open').first().click();
      await expect(page.getByTestId('teacher-drawer')).toBeVisible();
      await expectNoSideScroll(page, '12 Giáo viên');

      // Đổi tài khoản: tải lại app (chỉ đổi hash thì app không đọc lại tài khoản).
      await page.goto('about:blank');
      await loginPage(page, 'admin@thu.local');
      await page.goto('/#/he-thong');
      await page.getByTestId('sys-person').first().click();
      await expect(page.getByTestId('sys-person-drawer')).toBeVisible();
      await expectNoSideScroll(page, '8 Admin');
    });

    test('học sinh: màn 16A', async ({ page, browser }) => {
      const s = await freshSchool(['Nguyễn An']);
      await loginPage(page, s.teacher.email);
      await page.goto('/#/hom-nay');
      const code = await startTodayLive(page, s);
      const kid = await (await browser.newContext({ viewport: size })).newPage();
      await kid.goto('/#/hoc');
      await kid.getByLabel('Mã buổi').fill(code);
      await expect(kid.getByTestId('learn-names')).toBeVisible();
      await expectNoSideScroll(kid, '16A Học sinh vào buổi');
    });
  });
}

// Luồng duyệt tạm bỏ: màn Duyệt bài đang tắt.
test.skip('Duyệt bài: khung xem trước chạy bài, không báo "Không tìm thấy course"', async ({
  page,
}) => {
  const s = await freshSchool();
  const gv = await as(s.teacher.email);
  const id = `c_ui_p_${Math.random().toString(36).slice(2, 8)}`;
  await gv.put(`/lib/courses/${id}`, {
    client: 'e2e',
    course: { ...SAMPLE, id, title: `Chờ ${id}`, status: 'draft', doneAt: null },
  });
  await gv.post(`/lib/items/${id}/submit`, { client: 'e2e' });
  await gv.dispose();
  // Học vụ và Admin (Admin duyệt thay): bài của giáo viên khác đọc qua thư viện chung.
  for (const who of ['hocvu@thu.local', 'admin@thu.local']) {
    await page.goto('about:blank');
    await loginPage(page, who);
    await page.goto('/#/cho-duyet');
    await page.getByTestId('queue-item').filter({ hasText: id }).click();
    const frame = page.frameLocator('[data-testid="queue-preview"] iframe');
    await expect(frame.getByTestId('player')).toBeVisible({ timeout: 15_000 });
    await expect(frame.locator('body')).not.toContainText('Không tìm thấy');
    await expect(frame.getByTestId('teach-error')).toHaveCount(0);
  }
});
