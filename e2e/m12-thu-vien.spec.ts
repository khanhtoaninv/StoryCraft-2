// Thư viện (mốc 12 đợt 2; docs/KE-HOACH-THU-VIEN.md): "Của tôi" ở Thư viện, "+ Tạo mới", chủ mục tự chia sẻ bằng
// khóa, tag, set cha con, Thùng rác; "Của tôi" của người khác không thấy; Take note, Mẫu của tôi đi theo tài
// khoản; bài Storyline, mục ngoài app vào "Của tôi".
/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc */
import { readFileSync } from 'node:fs';
import { strToU8, zipSync } from 'fflate';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

const SAMPLE = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));

/** Đăng nhập, mở Thư viện ở tab "Của tôi". */
async function home(page: Page, email: string) {
  await loginPage(page, email);
  await page.goto('about:blank'); // nạp lại app: đọc đúng tài khoản và danh sách mới
  await page.goto('/#/kho/cua-toi');
  await expect(page.getByTestId('lib-create')).toBeVisible();
}

const item = (page: Page, title: string) => page.getByTestId('kho-item').filter({ hasText: title });
const uid = () => Math.random().toString(36).slice(2, 8);
async function act(page: Page, title: string, id: string) {
  await item(page, title).getByTestId('more').click();
  await page.getByTestId(`lib-act-${id}`).click();
}
const confirm = (page: Page, name: string) =>
  page.getByRole('alertdialog').getByRole('button', { name, exact: true }).click();

test('Tạo bài app; mở khóa thì bài khóa nội dung, đồng nghiệp thấy; khóa lại thì sửa tiếp', async ({
  page,
}) => {
  const a = await freshSchool();
  const b = await freshSchool();
  await home(page, a.teacher.email);
  const title = `Bài sẽ chia sẻ ${uid()}`;
  await page.getByTestId('lib-create').click();
  await page.getByTestId('lib-create-course').click();
  await page.getByLabel('Tên course mới').fill(title);
  await page.getByRole('button', { name: 'Tạo và mở trình soạn' }).click();
  await expect(page.getByTestId('topbar')).toBeVisible();
  const id = decodeURIComponent(/#\/c\/(.+)$/.exec(page.url())![1]);
  await page.getByRole('button', { name: 'Về danh sách course' }).click();
  const lock = item(page, title).getByTestId('lib-lock');
  await expect(lock).toHaveAttribute('data-state', 'lock');
  await lock.click();
  await confirm(page, 'Chia sẻ');
  // 0.12.172: trên thẻ luôn là khóa đóng; trạng thái đọc ở nhãn.
  await expect(lock).toHaveAttribute('data-state', 'lock');
  await expect(lock).toHaveAttribute('aria-label', /Công khai/);
  const gv = await as(a.teacher.email);
  expect((await gv.get(`/lib/courses/${id}`)).course.status).toBe('done');
  const gvB = await as(b.teacher.email);
  expect(await gvB.status('GET', `/lib/courses/${id}`)).toBe(200);
  await lock.click();
  await expect(lock).toHaveAttribute('aria-label', /Riêng tư/);
  expect((await gv.get(`/lib/courses/${id}`)).course.status).toBe('draft');
  expect(await gvB.status('GET', `/lib/courses/${id}`)).toBe(404);
  await gv.dispose();
  await gvB.dispose();
});

test('bài chia sẻ: người khác Xem và Nhân bản; chủ bài "Bản mới"', async ({ page }) => {
  const a = await freshSchool();
  const b = await freshSchool();
  const title = `Zoo animals ${uid()}`;
  const id = `c_tv_e2e_${uid()}`;
  const gv = await as(a.teacher.email);
  await gv.put(`/lib/courses/${id}`, {
    client: 'e2e',
    course: { ...SAMPLE, id, title, status: 'draft', doneAt: null },
  });
  await gv.post(`/lib/items/${id}/share`, { shared: true, client: 'e2e' });
  await gv.dispose();
  await home(page, b.teacher.email);
  await page.goto('/#/kho');
  await page.getByTestId('lib-search').fill(title);
  await item(page, title).getByTestId('kho-open').click();
  await expect(page.getByTestId('resource-detail')).toBeVisible();
  await page.getByRole('button', { name: /Thao tác khác/ }).click();
  await expect(page.getByTestId('kho-clone')).toBeVisible();
  await expect(page.getByTestId('res-rev')).toHaveCount(0);
  await page.context().clearCookies();
  await home(page, a.teacher.email);
  await act(page, title, 'rev');
  await expect(page.getByTestId('topbar')).toBeVisible();
  const c = await page.evaluate(() => (window as any).__sc.store.getState().course);
  expect(c).toMatchObject({ rev: 2, from: id, status: 'draft', title });
});

test('tag và set: gắn tag, bấm tag để lọc, thêm mục con, thẻ có ký hiệu set; Thùng rác', async ({
  page,
}) => {
  const s = await freshSchool();
  const parent = `Cha ${uid()}`;
  const child = `Con ${uid()}`;
  const gv = await as(s.teacher.email);
  for (const title of [parent, child])
    await gv.post('/lib/items', { kind: 'link', title, url: 'https://example.com/a' });
  await gv.dispose();
  await home(page, s.teacher.email);
  await act(page, parent, 'tags');
  const dlg = page.getByTestId('lib-tags');
  await dlg.getByLabel('Tag mới').fill('Animals');
  await dlg.getByRole('button', { name: 'Thêm', exact: true }).click();
  await dlg.getByRole('button', { name: 'Xong' }).click();
  await item(page, parent).getByTestId('lib-tag').filter({ hasText: '#animals' }).click();
  await expect(page.getByTestId('lib-filter')).toContainText('#animals');
  await expect(page.getByTestId('kho-item')).toHaveCount(1);
  await page.getByRole('button', { name: 'Bỏ lọc', exact: true }).click();
  await act(page, parent, 'child');
  const pick = page.getByTestId('lib-set-picker');
  await pick.getByTestId('lib-set-choice').filter({ hasText: child }).click();
  await pick.getByRole('button', { name: 'Xong' }).click();
  await expect(item(page, parent).filter({ has: page.getByTestId('lib-setmark') })).toContainText(
    'Set · 1 mục con',
  );
  await expect(item(page, child).getByTestId('lib-card-parent')).toContainText(parent);
  // 0.12.171: dòng "Set" mở hộp danh sách (cha trên, con thụt vào); Esc đóng.
  await item(page, parent).getByTestId('lib-setmark').click();
  const pop = page.getByTestId('set-popup');
  await expect(pop).toContainText(`Set: ${parent}`);
  await expect(pop.getByTestId('lib-set-row')).toHaveCount(2);
  await expect(pop.getByText('Đóng', { exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(pop).toHaveCount(0);
  await item(page, child).getByTestId('lib-card-parent').click();
  await expect(pop).toContainText(`Set: ${parent}`);
  await page.getByTestId('set-popup-scrim').click({ position: { x: 5, y: 5 } });
  await expect(pop).toHaveCount(0);
  await act(page, child, 'delete');
  await confirm(page, 'Xóa');
  await page.getByRole('button', { name: /Thùng rác \(1\)/ }).click();
  await page.getByTestId('trash-item').getByRole('button', { name: 'Khôi phục' }).click();
  await expect(item(page, child).getByTestId('lib-card-parent')).toContainText(parent);
});

test('"Của tôi" của người khác không thấy: mục đang khóa không có ở thư viện chung', async ({
  page,
}) => {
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

test('bài Storyline: tải zip mẫu → vào "Của tôi", xem thử mở đúng story.html (khung riêng)', async ({
  page,
}) => {
  const s = await freshSchool();
  await home(page, s.teacher.email);
  await page.getByTestId('sl-file').setInputFiles({
    name: 'Bai Storyline mau.zip',
    mimeType: 'application/zip',
    buffer: STORY_ZIP,
  });
  // Bài HTML mới vào thẳng màn sửa (§11.8); "Thoát" áp dụng rồi về Thư viện.
  await expect(page.getByTestId('edit-title')).toHaveValue('Bai Storyline mau');
  await expect(page.getByTestId('web-pack')).toContainText('story.html');
  await page.getByTestId('edit-exit').click();
  await expect(page.getByTestId('resource-detail')).toBeVisible();
  await page.goto('/#/kho/cua-toi');
  const card = item(page, 'Bai Storyline mau');
  await expect(card).toHaveAttribute('data-kind', 'storyline');
  const gv = await as(s.teacher.email);
  const id = ((await gv.get('/lib/mine')) as any[]).find((x) => x.kind === 'storyline').id;
  await gv.dispose();
  await page.goto(`/#/sl/${id}`);
  const frame = page.frameLocator('[data-testid="sl-frame"]');
  await expect(frame.locator('#t')).toHaveText('Xin chào Storyline · đã chạy');
  expect(await page.getByTestId('sl-frame').getAttribute('src')).toMatch(
    /\/Bai%20mau\/story\.html$/,
  );
  expect(await page.getByTestId('sl-frame').getAttribute('sandbox')).not.toContain(
    'allow-same-origin',
  );
});

test('hộp "Thêm bài HTML": kéo thả tệp vào được; sai loại hoặc nhiều tệp thì báo lỗi', async ({
  page,
}) => {
  const s = await freshSchool();
  await home(page, s.teacher.email);
  await page.getByTestId('lib-create').click();
  await page.getByTestId('lib-create-storyline').click();
  const zone = page.getByTestId('html-add');
  /** Thả các tệp vào hộp bằng sự kiện kéo thả thật của trình duyệt. */
  const dropFiles = (files: { name: string; type: string; text: string }[]) =>
    zone.evaluate((el, list) => {
      const dt = new DataTransfer();
      for (const f of list) dt.items.add(new File([f.text], f.name, { type: f.type }));
      el.dispatchEvent(
        new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }),
      );
      el.dispatchEvent(
        new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }),
      );
    }, files);
  await dropFiles([{ name: 'a.txt', type: 'text/plain', text: 'x' }]);
  await expect(page.getByText('Chỉ nhận tệp .zip hoặc .html.')).toBeVisible();
  await dropFiles([
    { name: 'a.html', type: 'text/html', text: '<p>1</p>' },
    { name: 'b.html', type: 'text/html', text: '<p>2</p>' },
  ]);
  await expect(page.getByText('Chỉ thả một tệp mỗi lần.')).toBeVisible();
  await dropFiles([{ name: 'Bai tha.html', type: 'text/html', text: '<p>Xin chào</p>' }]);
  await expect(page.getByTestId('html-pack')).toContainText('Tệp mở bài: Bai tha.html');
  await expect(page.getByTestId('html-title')).toHaveValue('Bai tha');
  await expect(page.getByTestId('html-add-ok')).toBeEnabled();
});

test('zip thiếu tệp khởi chạy báo lỗi rõ, không thêm bài', async ({ page }) => {
  const s = await freshSchool();
  await home(page, s.teacher.email);
  await page.getByTestId('sl-file').setInputFiles({
    name: 'thieu.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(
      zipSync({
        'bai/khac.html': strToU8('x'),
        'bai/nua.html': strToU8('z'),
        'bai/a.js': strToU8('y'),
      }),
    ),
  });
  await expect(page.getByText(/Gói có nhiều tệp HTML: thêm bằng/)).toBeVisible();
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

test('"+ Tạo mới": thêm link, thêm ảnh; mục mới đang khóa', async ({ page }) => {
  const s = await freshSchool();
  await home(page, s.teacher.email);
  await page.getByTestId('lib-create').click();
  await page.getByTestId('lib-create-storyline').click();
  // Link nằm trong Bài HTML: chọn nguồn Link, nhập địa chỉ và tên; vào thẳng màn sửa (§11.8).
  await page.getByTestId('html-src-link').click();
  await page.getByTestId('html-url').fill('https://wordwall.net/vi/resource/1');
  await page.getByTestId('html-title').fill('Wordwall: Family');
  await page.getByTestId('html-add-ok').click();
  await page.getByTestId('edit-exit').click();
  await expect(page.getByTestId('resource-detail')).toBeVisible(); // chờ "Thoát" áp dụng xong rồi mới đổi màn
  await page.goto('/#/kho/cua-toi');
  const row = item(page, 'Wordwall: Family');
  await expect(row).toHaveAttribute('data-kind', 'storyline');
  await expect(row.getByTestId('lib-lock')).toHaveAttribute('data-state', 'lock');
  await page.getByTestId('lib-file').setInputFiles({
    name: 'the-con-vat.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    ),
  });
  // Ảnh tải lên mở thẳng màn sửa ảnh tương tác (SPEC §11.7).
  await expect(page.getByTestId('image-editor')).toBeVisible();
  await page.goto('/#/kho/cua-toi');
  await expect(item(page, 'the-con-vat')).toHaveAttribute('data-kind', 'image');
});

test('☰ cạnh tên tài khoản mở "Course trên máy"', async ({ page }) => {
  const s = await freshSchool();
  await home(page, s.teacher.email);
  await page.getByTestId('account-menu').click();
  await page.getByTestId('menu-local').click();
  await expect(page.getByTestId('home')).toContainText('Course trên máy');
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
