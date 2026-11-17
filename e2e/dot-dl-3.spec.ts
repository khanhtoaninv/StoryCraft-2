// Đợt D–L 3 (docs/KE-HOACH-DOT-D-L.md, bản 0.7.16): thanh công cụ một hàng của trình soạn Lesson plan /
// Take note (toàn icon, không có menu "+"), khối gập, chip ngày, thang cỡ chữ, ảnh theo chiều cao và
// căn ảnh trong khung.
import { expect, test, type Page } from '@playwright/test';
import { editCourse, openSample, slide } from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

const PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEklEQVR4nGP4z8Dwn4GBgQEMAAr+Af8sT1mMAAAAAElFTkSuQmCC';
const stage = (page: Page) => page.getByTestId('stage-info');
const frame = (page: Page) => page.getByTestId('play-frame');
const plan = async (page: Page): Promise<string> =>
  (await slide(page)).layers.find((l: any) => l.id === 'ly_lesson').lesson.plan ?? '';
async function openInfo(page: Page, name: 'Lesson plan' | 'Take note') {
  await page.locator('[data-layer-row="tk2"]').click();
  await page.getByTestId('info-row').filter({ hasText: name }).click();
  await expect(stage(page)).toBeVisible();
}
const barLabels = (page: Page) =>
  stage(page)
    .getByRole('toolbar', { name: /^Thanh soạn/ })
    .locator('select, button:not([data-testid="stage-info-close"])')
    .evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
const block = (page: Page, n: number) => stage(page).getByRole('textbox', { name: `Khối ${n}` });

test('1. Thanh Lesson plan: một hàng theo đúng thứ tự, không có "+"; Take note không có Ảnh / Audio / Video', async ({
  page,
}) => {
  await openSample(page);
  await openInfo(page, 'Lesson plan');
  expect(await barLabels(page)).toEqual([
    'Kiểu khối',
    'Thêm ảnh',
    'Thêm audio',
    'Thêm video',
    'Liên kết',
    'Thêm bảng',
    'Danh sách dấu chấm',
    'Chọn kiểu danh sách',
    'Checklist',
    'Thêm khối gập (Dropdown)',
    'Thêm ngày',
    'Thêm đường kẻ',
  ]);
  await expect(stage(page).getByTestId('doc-more')).toHaveCount(0);
  // Ô kiểu chữ chỉ còn Đoạn và ba cấp tiêu đề.
  // Trong khung bài giảng hộp chọn tự vẽ (danh sách cùng tỉ lệ với khung), không dùng <select> hệ thống.
  await block(page, 1).click();
  await stage(page).getByRole('combobox', { name: 'Kiểu khối' }).click();
  await expect(stage(page).getByRole('listbox', { name: 'Kiểu khối' }).getByRole('option')).toHaveText([
    'Đoạn',
    'Tiêu đề 1',
    'Tiêu đề 2',
    'Tiêu đề 3',
  ]);
  await page.keyboard.press('Escape');
  await page.getByTestId('info-row').filter({ hasText: 'Take note' }).click();
  await expect(stage(page)).toHaveAttribute('data-info', 'note');
  await expect(stage(page).getByRole('toolbar', { name: /^Thanh soạn/ })).toBeVisible();
  const labels = await barLabels(page);
  expect(labels).not.toContain('Thêm ảnh');
  expect(labels).not.toContain('Thêm audio');
  expect(labels).not.toContain('Thêm video');
  expect(labels).toContain('Thêm ngày');
});

test('2. Bullet: chọn "Đánh số" thì khối thành danh sách số; lần sau nút Bullet ra danh sách số', async ({
  page,
}) => {
  await openSample(page);
  await openInfo(page, 'Lesson plan');
  await block(page, 3).click();
  await stage(page).getByTestId('doc-list-kind').click();
  await stage(page).getByTestId('doc-list-ol').click();
  await expect
    .poll(() => plan(page))
    .toContain('<ol><li>Học sinh nói được tên 3 con vật.</li></ol>');
  await expect(stage(page).getByTestId('doc-list')).toHaveAttribute('data-list', 'ol');
  // Bấm lần nữa trên khối danh sách: về đoạn thường; bấm tiếp: lại là danh sách số.
  await block(page, 3).click();
  await stage(page).getByTestId('doc-list').click();
  await expect.poll(() => plan(page)).toContain('<p>Học sinh nói được tên 3 con vật.</p>');
  await block(page, 3).click();
  await stage(page).getByTestId('doc-list').click();
  await expect
    .poll(() => plan(page))
    .toContain('<ol><li>Học sinh nói được tên 3 con vật.</li></ol>');
});

test('3. Khối gập (Dropdown): chèn, gõ tiêu đề và nội dung; khi dạy bấm tiêu đề để xổ / gập', async ({
  page,
}) => {
  await openSample(page);
  await openInfo(page, 'Lesson plan');
  await block(page, 3).click();
  await page.keyboard.press('End');
  await stage(page).getByTestId('doc-add-fold').click();
  const title = stage(page).getByRole('textbox', { name: /^Tiêu đề khối gập/ });
  await title.click();
  await page.keyboard.press('Control+a');
  await page.keyboard.type('Đáp án');
  const body = stage(page).getByRole('textbox', { name: /^Nội dung khối gập/ });
  await body.click();
  await page.keyboard.type('dog, cat, bird');
  await page.getByTestId('breadcrumb').click({ position: { x: 2, y: 2 } });
  await expect
    .poll(() => plan(page))
    .toContain('<details><summary>Đáp án</summary>dog, cat, bird</details>');
  await page.getByRole('button', { name: 'Xem trước' }).click();
  await frame(page).getByText('Start').click();
  await frame(page).getByTestId('lesson-plan').click();
  const fold = frame(page).getByTestId('doc-fold');
  await expect(fold).toHaveCount(1);
  await expect(fold).not.toHaveAttribute('open', '');
  await fold.locator('summary').click();
  await expect(fold).toHaveAttribute('open', '');
  await expect(fold).toContainText('dog, cat, bird');
});

test('4. Ngày: chèn chip 20/11/2026 tại con trỏ; lưu, mở lại vẫn đúng; chip không bị cắt đôi', async ({
  page,
}) => {
  await openSample(page);
  await openInfo(page, 'Lesson plan');
  await block(page, 3).click();
  await page.keyboard.press('End');
  await stage(page).getByTestId('doc-add-date').click();
  await stage(page).getByTestId('doc-pop-input').fill('2026-11-20');
  await stage(page).getByTestId('doc-pop-ok').click();
  const want =
    '<p>Học sinh nói được tên 3 con vật.<time datetime="2026-11-20">20/11/2026</time></p>';
  await expect.poll(() => plan(page)).toContain(want);
  await expect(stage(page).locator('time[datetime="2026-11-20"]')).toHaveText('20/11/2026');
  // Chèn khối khác ngay sau đó: chip vẫn nguyên.
  await block(page, 3).click();
  await page.keyboard.press('End');
  await stage(page).getByTestId('doc-add-hr').click();
  await expect.poll(() => plan(page)).toContain(`${want}<hr>`);
  // Ngày sai không chèn.
  await stage(page).getByTestId('doc-add-date').click();
  await stage(page).getByTestId('doc-pop-ok').click();
  await expect(stage(page).getByRole('alert')).toContainText('Chọn một ngày');
});

test('5. Liên kết mới từ thanh; media bằng link (video) qua bảng nhỏ; link sai bị từ chối', async ({
  page,
}) => {
  await openSample(page);
  await openInfo(page, 'Lesson plan');
  await block(page, 3).click();
  await page.keyboard.press('End');
  await stage(page).getByTestId('doc-add-link').click();
  await stage(page).getByTestId('doc-pop-input').fill('example.com/bai-1');
  await stage(page).getByTestId('doc-pop-ok').click();
  await expect
    .poll(() => plan(page))
    .toContain('<a href="https://example.com/bai-1">example.com/bai-1</a>');
  await stage(page).getByTestId('doc-add-video').click();
  // Bản 7: bảng chèn media nhỏ, chọn [Tải lên] hoặc [Link] rồi mới hiện ô nhập.
  await expect(stage(page).getByTestId('doc-upload')).toBeVisible();
  await stage(page).getByTestId('doc-pop-link').click();
  await stage(page).getByTestId('doc-pop-input').fill('javascript:alert(1)');
  await stage(page).getByTestId('doc-pop-ok').click();
  await expect(stage(page).getByRole('alert')).toContainText('http');
  await stage(page).getByTestId('doc-pop-input').fill('https://example.com/v.mp4');
  await stage(page).getByTestId('doc-pop-ok').click();
  await expect
    .poll(() => plan(page))
    .toContain('<figure data-kind="video" data-src="https://example.com/v.mp4"></figure>');
});

test('6. Ảnh: kéo tay nắm đổi chiều cao (rộng 100 %); nháy đúp để căn, lưu vùng căn; "Vừa ảnh"', async ({
  page,
}) => {
  await openSample(page);
  await openInfo(page, 'Lesson plan');
  await block(page, 1).click();
  await stage(page)
    .getByTestId('note-add-image')
    .setInputFiles({ name: 'anh.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') });
  const pic = stage(page).getByTestId('doc-pic').first();
  await expect(pic).toBeVisible();
  await pic.hover();
  const handle = stage(page).getByTestId('doc-pic-handle').first();
  const hb = (await handle.boundingBox())!;
  const before = (await pic.boundingBox())!;
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await page.mouse.down();
  await page.mouse.move(hb.x + hb.width / 2, hb.y - 60, { steps: 5 });
  await page.mouse.up();
  await expect
    .poll(() => plan(page))
    .toMatch(/data-kind="image" data-src="asset:[^"]+" data-h="\d+"/);
  const after = (await pic.boundingBox())!;
  expect(after.height).toBeLessThan(before.height - 30);
  expect(Math.abs(after.width - before.width)).toBeLessThan(2);
  // Nháy đúp: chế độ căn; phóng 2 lần rồi Xong thì lưu vùng căn.
  await pic.dblclick();
  await expect(stage(page).getByTestId('doc-crop')).toBeVisible();
  await stage(page).getByTestId('doc-crop-zoom').fill('2');
  await stage(page).getByTestId('doc-crop-done').click();
  await expect.poll(() => plan(page)).toMatch(/data-h="\d+" data-crop="2,50,50"/);
  // "Vừa ảnh": khung theo tỉ lệ ảnh (ảnh 2 × 1 → cao 50 % bề rộng), bỏ vùng căn.
  await pic.dblclick();
  await stage(page).getByTestId('doc-crop-fit').click();
  await expect.poll(() => plan(page)).toMatch(/data-h="50"><\/figure>/);
});

test('7. Ảnh kiểu cũ (data-w) vẫn hiện như trước; thang cỡ H1 : H2 : H3 : Đoạn = 50 : 41,25 : 36,3 : 33', async ({
  page,
}) => {
  await openSample(page);
  await editCourse(
    page,
    `const l = d.scenes.flatMap((s) => s.slides).flatMap((s) => s.layers).find((x) => x.id === 'ly_lesson');
     const id = Object.keys(d.library).find((k) => d.library[k].type === 'image') ?? Object.keys(d.library)[0];
     l.lesson.plan = '<h1>A</h1><h2>B</h2><h3>C</h3><p>D</p><figure data-kind="image" data-src="asset:' + id + '" data-w="50"></figure>';`,
  );
  await page.getByRole('button', { name: 'Xem trước' }).click();
  await frame(page).getByText('Start').click();
  await frame(page).getByTestId('lesson-plan').click();
  const info = frame(page).getByTestId('lesson-info');
  const sizes = await info.evaluate((el) =>
    ['h1', 'h2', 'h3', 'p'].map((t) => parseFloat(getComputedStyle(el.querySelector(t)!).fontSize)),
  );
  // So theo tỉ lệ với cỡ Đoạn (khung dạy co theo cửa sổ): 50/33, 1,25 và 1,1.
  const [h1, h2, h3, para] = sizes;
  expect(Math.abs(h1 / para - 50 / 33)).toBeLessThan(0.01);
  expect(Math.abs(h2 / para - 1.25)).toBeLessThan(0.01);
  expect(Math.abs(h3 / para - 1.1)).toBeLessThan(0.01);
  const figs = info.locator('.lt-doc__fig[data-kind="image"]');
  if (await figs.count())
    expect(await figs.first().evaluate((el) => (el as HTMLElement).style.width)).toBe('50%');
});

test('8. Vùng soạn liền mạch: bôi chọn xuyên nhiều đoạn rồi gõ đè / Backspace gộp các khối; Delete ở cuối khối gộp khối sau', async ({
  page,
}) => {
  await openSample(page);
  await openInfo(page, 'Lesson plan');
  const count = async () => ((await plan(page)).match(/<(h1|h2|h3|p|ul|ol)[ >]/g) ?? []).length;
  const before = await count();
  expect(before).toBeGreaterThanOrEqual(3);
  // Cả trang là một vùng sửa duy nhất (khối chữ không còn tự có vùng sửa riêng).
  await expect(stage(page).locator('[data-block][contenteditable="true"]')).toHaveCount(0);
  // Bôi từ đầu khối 1 xuống khối 3 bằng bàn phím rồi gõ đè: ba khối thành một.
  await block(page, 1).click();
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.type('X');
  await expect.poll(count).toBeLessThan(before);
  expect(await plan(page)).toContain('X');
  // Delete ở cuối khối 1: gộp khối sau vào.
  const n1 = await count();
  await block(page, 1).click();
  await page.keyboard.press('End');
  await page.keyboard.press('Delete');
  await expect.poll(count).toBeLessThan(n1);
});
