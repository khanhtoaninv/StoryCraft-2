// Mốc 11 đợt 7: Kho bài, Giáo trình, Mẫu, Take note, bài Storyline theo trường. Tiêu chí của đợt:
// bài Hoàn thành không sửa được (cả qua API); giáo viên trường B không thấy Kho bài trường A; Take note của
// giáo viên X không đọc được bằng tài khoản Y (kể cả quản trị trường); zip Storyline mẫu mở đúng tệp khởi
// chạy; zip thiếu tệp báo lỗi rõ.
/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc */
import { readFileSync } from 'node:fs';
import { strToU8, zipSync } from 'fflate';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage, type Fresh } from './m11Kit';

const SAMPLE = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));

/** Đăng nhập, về trang chủ với nơi lưu là trường. */
async function home(page: Page, email: string, s: Fresh) {
  await loginPage(page, email);
  await page.goto('/');
  await expect(page.getByTestId('where')).toHaveValue(s.sid);
}

/** Bài của `email` trên máy chủ, đã Hoàn thành (qua API). */
async function doneCourse(email: string, s: Fresh, id: string, title: string) {
  const c = await as(email);
  await c.put(`/schools/${s.sid}/courses/${id}`, {
    client: 'e2e',
    course: { ...SAMPLE, id, title, status: 'draft', doneAt: null },
  });
  await c.post(`/schools/${s.sid}/courses/${id}/status`, { to: 'done', client: 'e2e' });
  await c.dispose();
}

const item = (page: Page, title: string) =>
  page.getByTestId('course-item').filter({ hasText: title });

test('Hoàn thành ở danh sách: bài khóa trong trình soạn, API từ chối sửa; Mở khóa sửa lại được', async ({
  page,
}) => {
  const s = await freshSchool();
  await home(page, s.teacher.email, s);
  await page.getByLabel('Tên course mới').fill('Bài sẽ Hoàn thành');
  await page.getByRole('button', { name: 'Tạo course' }).click();
  await expect(page.getByTestId('topbar')).toBeVisible();
  const id = decodeURIComponent(/#\/c\/(.+)$/.exec(page.url())![1]);
  await page.getByRole('button', { name: 'Về danh sách course' }).click();
  await item(page, 'Bài sẽ Hoàn thành')
    .getByRole('button', { name: 'Hoàn thành', exact: true })
    .click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Hoàn thành', exact: true })
    .click();
  await expect(item(page, 'Bài sẽ Hoàn thành')).toContainText('Hoàn thành');
  await expect(
    item(page, 'Bài sẽ Hoàn thành').getByRole('button', { name: 'Đổi tên' }),
  ).toBeDisabled();
  // Mở: trình soạn khóa (không sửa, không có chỉ báo "đang có người sửa").
  await item(page, 'Bài sẽ Hoàn thành')
    .getByRole('button', { name: /Bài sẽ Hoàn thành/ })
    .click();
  await expect(page.getByTestId('topbar')).toBeVisible();
  expect(
    await page.evaluate(() =>
      (window as any).__sc.store.edit('Sửa lén', (d: any) => {
        d.title = 'Sửa lén';
      }),
    ),
  ).toBe(false);
  // Qua API cũng không sửa được.
  const gv = await as(s.teacher.email);
  const got = await gv.get(`/schools/${s.sid}/courses/${id}`);
  expect(got.course.status).toBe('done');
  expect(
    await gv.status('PUT', `/schools/${s.sid}/courses/${id}`, {
      client: 'x',
      course: { ...got.course, title: 'Sửa lén' },
    }),
  ).toBe(409);
  await page.getByRole('button', { name: 'Về danh sách course' }).click();
  await item(page, 'Bài sẽ Hoàn thành').getByRole('button', { name: 'Mở khóa' }).click();
  await expect(item(page, 'Bài sẽ Hoàn thành')).toContainText('Nháp');
  expect((await gv.get(`/schools/${s.sid}/courses/${id}`)).course.status).toBe('draft');
  await gv.dispose();
});

test('Kho bài: giáo viên thấy bài Hoàn thành của trường, Dạy được; Bản mới ra bản 2 nháp', async ({
  page,
}) => {
  const s = await freshSchool();
  await doneCourse(s.admin.email, s, 'c_kho_e2e1', 'Unit 1 · Animals');
  await home(page, s.teacher.email, s);
  await page.getByTestId('go-kho').click();
  const row = page.getByTestId('kho-item').filter({ hasText: 'Unit 1 · Animals' });
  await expect(row).toBeVisible();
  await expect(row).toContainText(new Date().toLocaleDateString('vi-VN'));
  // Bài của người khác: giáo viên không có Bản mới / Mở khóa.
  await expect(row.getByRole('button', { name: 'Bản mới' })).toHaveCount(0);
  await row.getByRole('button', { name: 'Dạy' }).click();
  await expect(page.getByTestId('player')).toBeVisible();
  // Chủ bài (quản trị trường) tạo Bản mới.
  await page.context().clearCookies();
  await home(page, s.admin.email, s);
  await page.goto('/#/kho');
  await page
    .getByTestId('kho-item')
    .filter({ hasText: 'Unit 1 · Animals' })
    .getByRole('button', { name: 'Bản mới' })
    .click();
  await expect(page.getByTestId('topbar')).toBeVisible();
  const c = await page.evaluate(() => (window as any).__sc.store.getState().course);
  expect(c).toMatchObject({
    rev: 2,
    from: 'c_kho_e2e1',
    status: 'draft',
    title: 'Unit 1 · Animals',
  });
});

test('giáo viên trường B không thấy Kho bài trường A', async ({ page }) => {
  const a = await freshSchool();
  const b = await freshSchool();
  await doneCourse(a.admin.email, a, 'c_kho_e2eA', 'Bài riêng trường A');
  await home(page, b.teacher.email, b);
  await page.goto('/#/kho');
  await expect(page.getByText(/Kho bài còn trống/)).toBeVisible();
  await expect(page.getByText('Bài riêng trường A')).toHaveCount(0);
  const gvB = await as(b.teacher.email);
  expect(await gvB.status('GET', `/schools/${a.sid}/kho`)).toBe(404);
  await gvB.dispose();
});

test('Giáo trình: tạo, thêm Unit và bài từ Kho bài, xếp lại, gỡ bài (hỏi); giáo viên chỉ xem và Dạy', async ({
  page,
}) => {
  const s = await freshSchool();
  await doneCourse(s.admin.email, s, 'c_gt1', 'Bài một');
  await doneCourse(s.admin.email, s, 'c_gt2', 'Bài hai');
  await home(page, s.admin.email, s);
  await page.getByTestId('go-gt').click();
  await page.getByRole('button', { name: 'Giáo trình mới…' }).click();
  await page.getByRole('alertdialog').getByRole('textbox').fill('Tiếng Anh 3');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Tạo' }).click();
  await expect(page.getByTestId('gt')).toContainText('Tiếng Anh 3');
  await page.getByRole('button', { name: 'Thêm Unit…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Thêm' }).click();
  await expect(page.getByTestId('gt-unit')).toHaveCount(1);
  const unit = page.getByTestId('gt-unit').first();
  await unit.getByLabel('Thêm bài vào Unit 1').selectOption('c_gt1');
  await expect(unit.getByTestId('gt-lesson')).toHaveCount(1);
  await unit.getByLabel('Thêm bài vào Unit 1').selectOption('c_gt2');
  await expect(unit.getByTestId('gt-lesson')).toHaveCount(2);
  await unit.getByRole('button', { name: 'Đưa Bài hai lên' }).click();
  await expect(unit.getByTestId('gt-lesson').first()).toContainText('Bài hai');
  // Gỡ bài luôn hỏi; Hủy thì giữ.
  await unit.getByRole('button', { name: 'Gỡ Bài một khỏi Unit 1' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Thôi' }).click();
  await expect(unit.getByTestId('gt-lesson')).toHaveCount(2);
  await unit.getByRole('button', { name: 'Gỡ Bài một khỏi Unit 1' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Gỡ' }).click();
  await expect(unit.getByTestId('gt-lesson')).toHaveCount(1);
  // Đã lưu lên máy chủ.
  const qt = await as(s.admin.email);
  await expect
    .poll(async () => (await qt.get(`/schools/${s.sid}/curricula`))[0]?.units[0]?.lessons)
    .toEqual(['c_gt2']);
  await qt.dispose();
  // Giáo viên: thấy giáo trình, không có nút sửa, Dạy được.
  await page.context().clearCookies();
  await home(page, s.teacher.email, s);
  await page.goto('/#/giao-trinh');
  await expect(page.getByTestId('gt')).toContainText('Tiếng Anh 3');
  await expect(page.getByRole('button', { name: 'Thêm Unit…' })).toHaveCount(0);
  await page.getByTestId('gt-lesson').getByRole('button', { name: 'Dạy' }).click();
  await expect(page.getByTestId('player')).toBeVisible();
});

const STORY_ZIP = Buffer.from(
  zipSync({
    'Bai mau/story.html': strToU8(
      '<!doctype html><meta charset="utf-8"><title>Bài Storyline mẫu</title><p id="t">Xin chào Storyline</p><script src="story_content/a.js"></script>',
    ),
    'Bai mau/index_lms.html': strToU8('<p>LMS</p>'),
    'Bai mau/story_content/a.js': strToU8(
      'document.getElementById("t").textContent += " · đã chạy";',
    ),
  }),
);

test('bài Storyline: tải zip mẫu → vào Kho bài, Dạy mở đúng story.html (script chạy trong khung riêng)', async ({
  page,
}) => {
  const s = await freshSchool();
  await home(page, s.teacher.email, s);
  await page.goto('/#/kho');
  await page.getByTestId('sl-file').setInputFiles({
    name: 'Bai Storyline mau.zip',
    mimeType: 'application/zip',
    buffer: STORY_ZIP,
  });
  await expect(page.getByText(/Đã thêm bài Storyline "Bai Storyline mau"/)).toBeVisible();
  await expect(page.getByText(/story\.html/).first()).toBeVisible();
  const row = page.getByTestId('kho-item').filter({ hasText: 'Bai Storyline mau' });
  await expect(row).toHaveAttribute('data-kind', 'storyline');
  await row.getByRole('button', { name: 'Dạy' }).click();
  const frame = page.frameLocator('[data-testid="sl-frame"]');
  await expect(frame.locator('#t')).toHaveText('Xin chào Storyline · đã chạy');
  expect(await page.getByTestId('sl-frame').getAttribute('src')).toMatch(
    /\/Bai%20mau\/story\.html$/,
  );
  // Khung chạy cô lập: không đọc được cookie / dữ liệu của app.
  expect(await page.getByTestId('sl-frame').getAttribute('sandbox')).not.toContain(
    'allow-same-origin',
  );
  await page.getByRole('button', { name: 'Thoát bài Storyline' }).click();
  await expect(page.getByTestId('kho-list')).toBeVisible();
});

test('zip thiếu tệp khởi chạy báo lỗi rõ, không thêm bài', async ({ page }) => {
  const s = await freshSchool();
  await home(page, s.teacher.email, s);
  await page.goto('/#/kho');
  await page.getByTestId('sl-file').setInputFiles({
    name: 'thieu.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(zipSync({ 'bai/khac.html': strToU8('x'), 'bai/a.js': strToU8('y') })),
  });
  await expect(
    page.getByText(/Không thấy tệp khởi chạy \(story\.html, index_lms\.html hoặc index\.html\)/),
  ).toBeVisible();
  await page.getByTestId('sl-file').setInputFiles({
    name: 'hong.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from('không phải zip'),
  });
  await expect(page.getByText(/Không đọc được tệp zip/)).toBeVisible();
  await expect(page.getByTestId('kho-item')).toHaveCount(0);
});

test('Take note theo tài khoản trên máy chủ: tài khoản khác (kể cả quản trị trường) không đọc được', async ({
  page,
}) => {
  const s = await freshSchool();
  await home(page, s.teacher.email, s);
  const acc = await page.evaluate(async () => {
    const box = (window as any).__sc.notes;
    await box.storage.save(
      { account: box.account, courseId: 'c_note_e2e', lessonId: 'ly_lesson' },
      'Ghi chú riêng của giáo viên',
    );
    return box.account;
  });
  expect(acc).toBe(s.teacher.id);
  const gv = await as(s.teacher.email);
  expect((await gv.get(`/schools/${s.sid}/notes/c_note_e2e`)).lessons).toEqual({
    ly_lesson: 'Ghi chú riêng của giáo viên',
  });
  await gv.dispose();
  const qt = await as(s.admin.email);
  expect(await qt.status('GET', `/schools/${s.sid}/notes/c_note_e2e`)).toBe(403);
  await qt.dispose();
});

test('Mẫu của tôi lưu theo tài khoản trên máy chủ; người khác không thấy', async ({ page }) => {
  const s = await freshSchool();
  await home(page, s.teacher.email, s);
  await page.evaluate(async () => {
    await (window as any).__sc.templates.ready;
    await (window as any).__sc.templateStore().put({
      id: 't_e2e1',
      name: 'Mẫu riêng của GV',
      kind: 'object',
      objects: [],
    });
  });
  const gv = await as(s.teacher.email);
  expect(
    ((await gv.get(`/schools/${s.sid}/templates`)) as any[]).map((x) => x.template.name),
  ).toContain('Mẫu riêng của GV');
  await gv.dispose();
  const qt = await as(s.admin.email);
  expect(
    ((await qt.get(`/schools/${s.sid}/templates`)) as any[]).some(
      (x) => x.template.id === 't_e2e1',
    ),
  ).toBe(false);
  await qt.dispose();
});
