// Mốc 12 đợt 2 (thay `m11-kho.spec.ts`: Kho bài theo trường thành thư viện chung, "Của tôi" theo tài khoản).
// Tiêu chí của đợt: giáo viên trường A soạn → Trình duyệt → Học vụ Đề nghị sửa (kèm ghi chú) → giáo viên
// sửa → Duyệt → giáo viên trường B thấy và mở được bài; bài chờ duyệt khóa (cả qua API); "Của tôi" của người
// khác không thấy; Take note, Mẫu của tôi đi theo tài khoản; bài Storyline, mục ngoài app vào "Của tôi".
/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc */
import { readFileSync } from 'node:fs';
import { strToU8, zipSync } from 'fflate';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

const SAMPLE = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));
const ACADEMIC = 'hocvu@thu.local';

/** Đăng nhập, về trang chủ với nơi lưu là "Của tôi". */
async function home(page: Page, email: string) {
  await loginPage(page, email);
  await page.goto('about:blank'); // nạp lại app: đọc đúng tài khoản và danh sách mới
  await page.goto('/#/soan');
  await expect(page.getByTestId('where')).toHaveValue('account');
}

const item = (page: Page, title: string) =>
  page.getByTestId('course-item').filter({ hasText: title });
const uid = () => Math.random().toString(36).slice(2, 8);

test('Trình duyệt ở "Của tôi": bài khóa trong trình soạn, API từ chối sửa; Rút lại sửa lại được', async ({
  page,
}) => {
  const s = await freshSchool();
  await home(page, s.teacher.email);
  const title = `Bài sẽ trình ${uid()}`;
  await page.getByLabel('Tên course mới').fill(title);
  await page.getByRole('button', { name: 'Tạo course' }).click();
  await expect(page.getByTestId('topbar')).toBeVisible();
  const id = decodeURIComponent(/#\/c\/(.+)$/.exec(page.url())![1]);
  await page.getByRole('button', { name: 'Về danh sách course' }).click();
  await expect(item(page, title)).toContainText('Đang soạn');
  await item(page, title).getByRole('button', { name: 'Trình duyệt', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Trình duyệt' }).click();
  await expect(item(page, title)).toContainText('Chờ duyệt');
  await expect(item(page, title).getByRole('button', { name: 'Đổi tên' })).toBeDisabled();
  // Mở: trình soạn khóa.
  await item(page, title)
    .getByRole('button', { name: new RegExp(title) })
    .click();
  await expect(page.getByTestId('topbar')).toBeVisible();
  expect(
    await page.evaluate(() =>
      (window as any).__sc.store.edit('Sửa lén', (d: any) => {
        d.title = 'Sửa lén';
      }),
    ),
  ).toBe(false);
  const gv = await as(s.teacher.email);
  const got = await gv.get(`/lib/courses/${id}`);
  expect(got.course.status).toBe('done');
  expect(
    await gv.status('PUT', `/lib/courses/${id}`, {
      client: 'x',
      course: { ...got.course, title: 'Sửa lén' },
    }),
  ).toBe(409);
  await page.getByRole('button', { name: 'Về danh sách course' }).click();
  await item(page, title).getByRole('button', { name: 'Rút lại' }).click();
  await expect(item(page, title)).toContainText('Đang soạn');
  expect((await gv.get(`/lib/courses/${id}`)).course.status).toBe('draft');
  await gv.dispose();
});

test('Học vụ Đề nghị sửa (ghi chú) → giáo viên sửa, Trình lại → Duyệt → giáo viên trường khác Dạy được; chủ bài Bản mới', async ({
  page,
}) => {
  // Màn Chờ duyệt gọi `/lib/running` đọc mọi trường: chậm khi dữ liệu e2e đã phình (nhiều trường).
  test.slow();
  const a = await freshSchool();
  const b = await freshSchool();
  const title = `Zoo animals ${uid()}`;
  const id = `c_tv_e2e_${uid()}`;
  const gv = await as(a.teacher.email);
  await gv.put(`/lib/courses/${id}`, {
    client: 'e2e',
    course: { ...SAMPLE, id, title, status: 'draft', doneAt: null },
  });
  await gv.post(`/lib/items/${id}/submit`, { client: 'e2e' });
  // Học vụ: màn Chờ duyệt.
  await loginPage(page, ACADEMIC);
  await page.goto('/#/cho-duyet');
  await page.getByTestId('queue-item').filter({ hasText: title }).click();
  const detail = page.getByTestId('queue-detail');
  await expect(detail).toContainText(title);
  await detail.getByTestId('review-fix').check();
  await expect(page.getByText('Đề nghị sửa cần ghi chú cho người soạn.')).toBeVisible();
  await expect(detail.getByTestId('review-confirm')).toBeDisabled();
  await page.getByTestId('review-note').fill('Thêm phụ đề cho video');
  await detail.getByTestId('review-confirm').click();
  await expect(page.getByTestId('queue-item').filter({ hasText: title })).toHaveCount(0);
  // Giáo viên thấy ghi chú, Trình lại.
  await page.context().clearCookies();
  await home(page, a.teacher.email);
  await expect(item(page, title)).toContainText('Đề nghị sửa');
  await expect(item(page, title)).toContainText('Thêm phụ đề cho video');
  await item(page, title).getByRole('button', { name: 'Trình lại' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Trình duyệt' }).click();
  await expect(item(page, title)).toContainText('Chờ duyệt');
  // Học vụ duyệt.
  await page.context().clearCookies();
  await loginPage(page, ACADEMIC);
  await page.goto('/#/cho-duyet');
  await page.reload();
  await page.getByTestId('queue-item').filter({ hasText: title }).click();
  await page.getByTestId('review-approve').check();
  await page.getByTestId('review-confirm').click();
  await expect(page.getByTestId('queue-item').filter({ hasText: title })).toHaveCount(0);
  // Giáo viên trường B: thấy trong thư viện chung, Dạy được, không có Bản mới.
  await page.context().clearCookies();
  await home(page, b.teacher.email);
  await page.getByTestId('go-kho').click();
  const row = page.getByTestId('kho-item').filter({ hasText: title });
  await expect(row).toBeVisible();
  await expect(row.getByRole('button', { name: 'Bản mới' })).toHaveCount(0);
  // Phiên 47: bài của người khác là "Xem" (mở trình chiếu), bài của mình là "Dạy".
  await row.getByRole('button', { name: 'Xem' }).click();
  await expect(page.getByTestId('player')).toBeVisible();
  // Chủ bài tạo Bản mới từ thư viện chung.
  await page.context().clearCookies();
  await home(page, a.teacher.email);
  await page.goto('/#/kho');
  const own = page.getByTestId('kho-item').filter({ hasText: title });
  await own.getByTestId('more').click();
  await own.getByRole('button', { name: 'Bản mới' }).click();
  await expect(page.getByTestId('topbar')).toBeVisible();
  const c = await page.evaluate(() => (window as any).__sc.store.getState().course);
  expect(c).toMatchObject({ rev: 2, from: id, status: 'draft', title });
  await gv.dispose();
});

test('"Của tôi" của người khác không thấy: bài chưa duyệt không có ở thư viện chung', async ({
  page,
}) => {
  // Màn Chờ duyệt gọi `/lib/running` đọc mọi trường: chậm khi dữ liệu e2e đã phình (nhiều trường).
  test.slow();
  const a = await freshSchool();
  const b = await freshSchool();
  const title = `Nháp riêng ${uid()}`;
  const id = `c_tv_e2e_${uid()}`;
  const gv = await as(a.teacher.email);
  await gv.put(`/lib/courses/${id}`, {
    client: 'e2e',
    course: { ...SAMPLE, id, title, status: 'draft', doneAt: null },
  });
  await gv.dispose();
  await home(page, b.teacher.email);
  await page.goto('/#/kho');
  await expect(page.getByTestId('kho-list').or(page.getByText(/Chưa có mục nào/))).toBeVisible();
  await expect(page.getByText(title)).toHaveCount(0);
  const gvB = await as(b.teacher.email);
  expect(await gvB.status('GET', `/lib/courses/${id}`)).toBe(404);
  await gvB.dispose();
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

test('bài Storyline: tải zip mẫu → vào "Của tôi", Dạy mở đúng story.html (script chạy trong khung riêng)', async ({
  page,
}) => {
  const s = await freshSchool();
  await home(page, s.teacher.email);
  await page.goto('/#/kho');
  await page.getByTestId('sl-file').setInputFiles({
    name: 'Bai Storyline mau.zip',
    mimeType: 'application/zip',
    buffer: STORY_ZIP,
  });
  await expect(page.getByText(/Đã thêm bài Storyline "Bai Storyline mau"/)).toBeVisible();
  await page.goto('/#/soan');
  const row = page.getByTestId('my-item').filter({ hasText: 'Bai Storyline mau' });
  await expect(row).toContainText('Storyline');
  await expect(row).toContainText('Đang soạn');
  await row.getByRole('button', { name: /Bai Storyline mau/ }).click();
  const frame = page.frameLocator('[data-testid="sl-frame"]');
  await expect(frame.locator('#t')).toHaveText('Xin chào Storyline · đã chạy');
  expect(await page.getByTestId('sl-frame').getAttribute('src')).toMatch(
    /\/Bai%20mau\/story\.html$/,
  );
  expect(await page.getByTestId('sl-frame').getAttribute('sandbox')).not.toContain(
    'allow-same-origin',
  );
  await page.getByRole('button', { name: 'Thoát bài Storyline' }).click();
  await expect(page.getByTestId('my-files')).toBeVisible();
});

test('zip thiếu tệp khởi chạy báo lỗi rõ, không thêm bài', async ({ page }) => {
  const s = await freshSchool();
  await home(page, s.teacher.email);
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
  const gv = await as(s.teacher.email);
  expect(((await gv.get('/lib/mine')) as any[]).filter((x) => x.kind === 'storyline')).toEqual([]);
  await gv.dispose();
});

test('thêm link vào "Của tôi" bằng giao diện; Trình duyệt; Rút lại', async ({ page }) => {
  const s = await freshSchool();
  await home(page, s.teacher.email);
  await page.getByRole('button', { name: 'Thêm link' }).click();
  const dlg = page.getByRole('alertdialog');
  await dlg.getByLabel('Tên').fill('Wordwall: Family');
  await dlg.getByLabel('Link (https://…)').fill('https://wordwall.net/vi/resource/1');
  await dlg.getByRole('button', { name: 'Thêm' }).click();
  const row = page.getByTestId('my-item').filter({ hasText: 'Wordwall: Family' });
  await expect(row).toContainText('Link');
  await row.getByRole('button', { name: 'Trình duyệt' }).click();
  await expect(row).toContainText('Chờ duyệt');
  await row.getByRole('button', { name: 'Rút lại' }).click();
  await expect(row).toContainText('Đang soạn');
});

test('Take note theo tài khoản: tài khoản khác (kể cả Vận hành) không đọc được', async ({
  page,
}) => {
  const s = await freshSchool();
  await home(page, s.teacher.email);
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
  expect((await gv.get('/me/notes/c_note_e2e')).lessons).toEqual({
    ly_lesson: 'Ghi chú riêng của giáo viên',
  });
  await gv.dispose();
  const qt = await as(s.admin.email);
  expect(await qt.status('GET', '/me/notes/c_note_e2e')).toBe(403);
  await qt.dispose();
});

test('Mẫu của tôi lưu theo tài khoản trên máy chủ; người khác không thấy', async ({ page }) => {
  const s = await freshSchool();
  const b = await freshSchool();
  await home(page, s.teacher.email);
  const tid = `t_e2e_${Date.now().toString(36)}`;
  await page.evaluate(async (id) => {
    await (window as any).__sc.templates.ready;
    await (window as any).__sc.templateStore().put({
      id,
      name: 'Mẫu riêng của GV',
      kind: 'object',
      objects: [],
    });
  }, tid);
  const gv = await as(s.teacher.email);
  expect(((await gv.get('/me/templates')) as any[]).map((x) => x.template.name)).toContain(
    'Mẫu riêng của GV',
  );
  await gv.dispose();
  const other = await as(b.teacher.email);
  expect(((await other.get('/me/templates')) as any[]).some((x) => x.template.id === tid)).toBe(
    false,
  );
  await other.dispose();
});
