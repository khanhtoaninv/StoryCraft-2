// Mốc 7 · đợt 7.8–7.10 (SPEC §6.11, §6.12 bản 1.9; §13 mục 6c): bố cục menu neo mép slide và vùng an
// toàn của khung nội dung; trình soạn dùng chung (thanh nổi, menu "+", checklist, đường kẻ, bảng,
// liên kết, độ rộng ảnh); soạn Lesson plan / Take note tại chỗ trên màn thao tác.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { canvas, editCourse, openSample, openSection, slide, state } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const panel = (page: Page) => page.getByTestId('panel');
const layers = (page: Page) => page.getByTestId('sb-layers');
const row = (page: Page, id: string) => page.locator(`[data-layer-row="${id}"]`);
const frame = (page: Page) => page.getByTestId('play-frame');
const pobj = (page: Page, id: string) => frame(page).locator(`[data-oid="${id}"]`);
const planEd = (page: Page) => panel(page).getByTestId('plan-editor');
const stageInfo = (page: Page) => canvas(page).getByTestId('stage-info');
const lesson = async (page: Page): Promise<any> =>
  (await slide(page)).layers.find((l: any) => l.id === 'ly_lesson');
const plan = async (page: Page): Promise<string> => (await lesson(page)).lesson.plan ?? '';
const stored = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const { notes, store } = (window as any).__sc;
    return notes.storage.load({
      account: 'local',
      courseId: store.getState().course.id,
      lessonId: 'ly_lesson',
    });
  });
/** Đưa tiêu điểm ra khỏi ô nhập để phím tắt của app chạy. */
const focusStage = (page: Page) =>
  page.getByTestId('breadcrumb').click({ position: { x: 2, y: 2 } });
async function openInfo(page: Page, which: 'Lesson plan' | 'Take note') {
  await layers(page).getByTestId('info-row').filter({ hasText: which }).click();
}
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
}
/** Hai hộp không chồng nhau (px màn hình, cho lệch 1 px). */
async function apart(a: Locator, b: Locator) {
  const [p, q] = [(await a.boundingBox())!, (await b.boundingBox())!];
  const overlap =
    p.x < q.x + q.width - 1 &&
    q.x < p.x + p.width - 1 &&
    p.y < q.y + q.height - 1 &&
    q.y < p.y + p.height - 1;
  expect(overlap).toBe(false);
}
/** Gõ vào khối cuối của trình soạn (chưa rời khối). */
async function typeLast(root: Locator, text: string) {
  const last = root.getByRole('textbox', { name: /^Khối \d+$/ }).last();
  await last.click();
  await last.page().keyboard.press('End');
  await last.page().keyboard.type(text);
  return last;
}

test('1. Bố cục khi dạy: cột trái, cột phải neo mép slide, không chồng khung nội dung; menu Task trong khung', async ({
  page,
}) => {
  await openSample(page);
  // Khung nội dung sát mép vùng an toàn (lớn nhất có thể).
  await row(page, 'ly_lesson').click();
  await openSection(page, 'Khung cắt (khung nội dung)');
  for (const [k, v] of [
    ['X', '0'],
    ['Y', '0'],
    ['W', '1920'],
    ['H', '1080'],
  ] as const) {
    await panel(page).getByLabel(k, { exact: true }).fill(v);
    await panel(page).getByLabel(k, { exact: true }).press('Enter');
  }
  // Khung bị đưa vào vùng an toàn, không lấn lề của menu.
  expect((await lesson(page)).box).toEqual({ x: 140, y: 30, w: 1640, h: 1020 });
  await expect(panel(page).getByTestId('lesson-box-out')).toHaveCount(0);

  await preview(page);
  await pobj(page, 'o_start').click();
  const f = frame(page);
  const box = f.getByTestId('lesson-frame');
  for (const id of ['lesson-plan', 'lesson-note', 'lesson-close']) {
    await expect(f.getByTestId(id)).toBeVisible();
    await apart(f.getByTestId(id), box);
  }
  for (const n of await f.getByTestId('lesson-num').all()) await apart(n, box);
  await expect(f.getByTestId('lesson-focus')).toBeVisible();
  // ✕ thẳng hàng với cột số; menu Task nằm trong khung, cùng mép trên với ✕; Lesson plan ở mép trái.
  const [close, num, focus, planBtn, fr] = [
    (await f.getByTestId('lesson-close').boundingBox())!,
    (await f.getByTestId('lesson-num').first().boundingBox())!,
    (await f.getByTestId('lesson-focus').boundingBox())!,
    (await f.getByTestId('lesson-plan').boundingBox())!,
    (await f.boundingBox())!,
  ];
  expect(Math.abs(close.x + close.width / 2 - (num.x + num.width / 2))).toBeLessThan(2);
  expect(focus.y + focus.height).toBeLessThanOrEqual(num.y + 1);
  expect(Math.abs(focus.y - close.y)).toBeLessThan(2);
  expect(focus.x + focus.width).toBeLessThan(close.x);
  const frameBox = (await box.boundingBox())!;
  expect(focus.x + focus.width).toBeLessThanOrEqual(frameBox.x + frameBox.width);
  expect(focus.y).toBeGreaterThanOrEqual(frameBox.y);
  expect(planBtn.x + planBtn.width).toBeLessThan(fr.x + fr.width * 0.07);
  // Nút chỉ có icon nhưng vẫn có tên cho trình đọc màn hình.
  await expect(f.getByRole('button', { name: 'Lesson plan' })).toBeVisible();
  await expect(f.getByRole('button', { name: 'Take note' })).toBeVisible();
  await expect(f.getByRole('button', { name: 'Làm lại' })).toBeVisible();
});

test('2. Course cũ có khung lấn lề: dữ liệu giữ nguyên, Panel báo và có nút đưa vào vùng an toàn', async ({
  page,
}) => {
  await openSample(page);
  await editCourse(
    page,
    `const l = d.scenes.flatMap((s) => s.slides).flatMap((s) => s.layers).find((x) => x.id === 'ly_lesson');
     l.box = { x: 0, y: 0, w: 1920, h: 1080 };`,
  );
  expect((await lesson(page)).box).toEqual({ x: 0, y: 0, w: 1920, h: 1080 });
  await row(page, 'ly_lesson').click();
  await openSection(page, 'Khung cắt (khung nội dung)');
  await expect(panel(page).getByTestId('lesson-box-out')).toBeVisible();
  // Khi dạy menu vẫn ở mép slide (chồng lên khung), vẫn bấm được.
  await preview(page);
  await pobj(page, 'o_start').click();
  await frame(page).getByTestId('lesson-num').nth(1).click();
  await expect(frame(page).getByTestId('lesson-num').nth(1)).toHaveAttribute(
    'aria-current',
    'true',
  );
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('player')).toHaveCount(0);
  await panel(page).getByTestId('lesson-box-fit').click();
  expect((await lesson(page)).box).toEqual({ x: 140, y: 30, w: 1640, h: 1020 });
  await expect(panel(page).getByTestId('lesson-box-out')).toHaveCount(0);
});

test('3. Khung chung: bật / tắt nền và viền của khung nội dung', async ({ page }) => {
  await openSample(page);
  await row(page, 'ly_lesson').click();
  await openSection(page, 'Khung chung');
  const fr = canvas(page).getByTestId('lesson-frame');
  await expect(fr).toHaveAttribute('data-bg', '1');
  await expect(fr).toHaveAttribute('data-border', '0');
  await panel(page).getByRole('switch', { name: 'Nền của khung nội dung' }).click();
  await expect(fr).toHaveAttribute('data-bg', '0');
  expect((await lesson(page)).lesson.shell.frame).toEqual({ bg: false });
  await panel(page).getByRole('switch', { name: 'Viền của khung nội dung' }).click();
  await expect(fr).toHaveAttribute('data-border', '1');
  expect((await lesson(page)).lesson.shell.frame).toEqual({ bg: false, border: true });
  await preview(page);
  await pobj(page, 'o_start').click();
  await expect(frame(page).getByTestId('lesson-frame')).toHaveAttribute('data-bg', '0');
  await expect(frame(page).getByTestId('lesson-frame')).toHaveAttribute('data-border', '1');
});

test('4. Trình soạn: thanh nổi chỉ hiện khi bôi chọn; đậm và liên kết; javascript: bị chặn', async ({
  page,
}) => {
  await openSample(page);
  await openInfo(page, 'Lesson plan');
  const ed = planEd(page);
  const float = ed.getByTestId('doc-float');
  await typeLast(ed, 'LINKME');
  await expect(float).toHaveCount(0);
  for (let i = 0; i < 6; i++) await page.keyboard.press('Shift+ArrowLeft');
  await expect(float).toBeVisible();
  await float.getByRole('button', { name: 'Đậm' }).click();
  // Địa chỉ không hợp lệ: không gắn, báo lý do.
  await float.getByRole('button', { name: 'Liên kết', exact: true }).click();
  const url = ed.getByLabel('Địa chỉ liên kết');
  await url.fill('javascript:alert(1)');
  await url.press('Enter');
  await expect(ed.getByRole('alert')).toContainText('http');
  await url.fill('https://example.com/bai-1');
  await url.press('Enter');
  await expect(url).toHaveCount(0);
  await page.getByTestId('breadcrumb').click({ position: { x: 2, y: 2 } });
  await expect
    .poll(() => plan(page))
    .toContain('<a href="https://example.com/bai-1"><b>LINKME</b></a>');
  expect(await plan(page)).not.toContain('javascript');
  // Khi dạy: liên kết mở ở tab mới.
  await preview(page);
  await pobj(page, 'o_start').click();
  await frame(page).getByTestId('lesson-plan').click();
  const a = frame(page).getByTestId('lesson-info').locator('a[href="https://example.com/bai-1"]');
  await expect(a).toHaveText('LINKME');
  await expect(a).toHaveAttribute('target', '_blank');
  await expect(a).toHaveAttribute('rel', /noopener/);
});

test('5. Checklist, đường kẻ, bảng: thêm, sửa, lưu, hoàn tác; khi dạy hiện đủ', async ({
  page,
}) => {
  await openSample(page);
  await openInfo(page, 'Lesson plan');
  const ed = planEd(page);
  const before = await plan(page);
  // Checklist: đổi kiểu khối, Enter tạo mục mới, bấm ô để đánh dấu.
  await typeLast(ed, 'In phiếu');
  await ed.getByTestId('doc-todo').click();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Mượn loa');
  await page.getByTestId('breadcrumb').click({ position: { x: 2, y: 2 } });
  await expect.poll(() => plan(page)).toContain('<p data-todo="0">Mượn loa</p>');
  await ed.getByTestId('doc-check').first().click();
  await expect.poll(() => plan(page)).toMatch(/<p data-todo="1">[^<]*In phiếu<\/p>/);
  // Đường kẻ và bảng từ nút trên thanh (đợt D–L 3: không còn menu "+").
  await typeLast(ed, '');
  await ed.getByTestId('doc-add-hr').click();
  await expect.poll(() => plan(page)).toContain('<hr>');
  await typeLast(ed, '');
  await ed.getByTestId('doc-add-table').click();
  await expect(ed.getByTestId('doc-table')).toHaveCount(1);
  const cell = (y: number, x: number) =>
    ed.getByRole('textbox', { name: new RegExp(`hàng ${y}, cột ${x}$`) });
  await cell(1, 1).click();
  await page.keyboard.type('Bước');
  await cell(1, 2).click();
  await page.keyboard.type('Phút');
  await ed.getByRole('button', { name: /^Thêm hàng vào bảng/ }).click();
  await ed.getByRole('button', { name: /^Thêm cột vào bảng/ }).click();
  await expect
    .poll(() => plan(page))
    .toContain(
      '<table><tr><td>Bước</td><td>Phút</td><td></td></tr><tr><td></td><td></td><td></td></tr><tr><td></td><td></td><td></td></tr></table>',
    );
  // Bớt cột / hàng trống thì không hỏi.
  await ed.getByRole('button', { name: /^Bớt cột cuối của bảng/ }).click();
  await ed.getByRole('button', { name: /^Bớt hàng cuối của bảng/ }).click();
  await expect
    .poll(() => plan(page))
    .toContain('<table><tr><td>Bước</td><td>Phút</td></tr><tr><td></td><td></td></tr></table>');
  // Bớt cột đang có chữ thì hỏi trước.
  await ed.getByRole('button', { name: /^Bớt cột cuối của bảng/ }).click();
  await expect(page.getByRole('alertdialog')).toContainText('Bớt cột cuối của bảng');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Thôi' }).click();
  expect(await plan(page)).toContain('<td>Phút</td>');
  // Khi dạy: Lesson plan chỉ đọc, hiện đủ khối mới.
  await preview(page);
  await pobj(page, 'o_start').click();
  await frame(page).getByTestId('lesson-plan').click();
  const info = frame(page).getByTestId('lesson-info');
  await expect(info.locator('.lt-doc__todo')).toHaveCount(2);
  await expect(info.locator('.lt-doc__todo[data-on="1"]')).toContainText('In phiếu');
  await expect(info.locator('hr')).toHaveCount(1);
  await expect(info.locator('table td')).toHaveText(['Bước', 'Phút', '', '']);
  await expect(info.locator('[contenteditable="true"]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('player')).toHaveCount(0);
  // Hoàn tác về lại nội dung đầu (mỗi lần lưu một bước).
  await focusStage(page);
  for (let i = 0; i < 30 && (await plan(page)) !== before; i++)
    await page.keyboard.press('Control+z');
  expect(await plan(page)).toBe(before);
});

test('6. Ảnh trong Lesson plan: đổi chiều cao ở Panel và bằng tay cầm khi soạn tại chỗ', async ({
  page,
}) => {
  await openSample(page);
  await openInfo(page, 'Lesson plan');
  const ed = planEd(page);
  await typeLast(ed, '');
  await ed.getByTestId('note-add-image').setInputFiles({
    name: 'anh.png',
    mimeType: 'image/png',
    buffer: Buffer.from(PNG, 'base64'),
  });
  await expect.poll(() => plan(page)).toMatch(/<figure data-kind="image" data-src="asset:[^"]+">/);
  await ed.getByLabel(/^Chiều cao ảnh ở khối \d+/).fill('50');
  await expect
    .poll(() => plan(page))
    .toMatch(/data-kind="image" data-src="asset:[^"]+" data-h="50"/);
  // Soạn tại chỗ: ảnh vẽ thật, tay cầm đổi chiều cao bằng phím mũi tên (mỗi lần 5 %).
  const pic = stageInfo(page).getByTestId('doc-pic');
  await expect(pic).toHaveAttribute('data-h', '50');
  await stageInfo(page).getByTestId('doc-pic-handle').focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => plan(page)).toMatch(/data-h="55"/);
  await stageInfo(page).getByTestId('doc-pic-handle').focus();
  await page.keyboard.press('ArrowUp');
  await stageInfo(page).getByTestId('doc-pic-handle').focus();
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => plan(page)).toMatch(/data-h="45"/);
  // Khi dạy ảnh hiện đúng chiều cao khung (45 % bề rộng trang).
  await preview(page);
  await pobj(page, 'o_start').click();
  await frame(page).getByTestId('lesson-plan').click();
  const fig = frame(page).getByTestId('lesson-info').locator('.lt-doc__fig[data-kind="image"]');
  expect(await fig.evaluate((el) => (el as HTMLElement).style.aspectRatio)).toBe('100 / 45');
});

test('7. Soạn tại chỗ: chọn dòng ở thanh bên thì khung chuyển sang soạn; Esc, đổi Task thì thoát', async ({
  page,
}) => {
  await openSample(page);
  await expect(stageInfo(page)).toHaveCount(0);
  await openInfo(page, 'Lesson plan');
  await expect(stageInfo(page)).toHaveAttribute('data-info', 'plan');
  await expect(canvas(page).getByTestId('lesson-plan')).toHaveAttribute('aria-pressed', 'true');
  // Trình soạn phủ đúng khung nội dung.
  const [a, b] = [
    (await stageInfo(page).boundingBox())!,
    (await canvas(page).getByTestId('lesson-frame').boundingBox())!,
  ];
  for (const k of ['x', 'y', 'width', 'height'] as const)
    expect(Math.abs(a[k] - b[k])).toBeLessThan(2);
  // Gõ tại chỗ: lưu vào course, Panel thấy cùng nội dung.
  const before = await plan(page);
  const last = await typeLast(stageInfo(page), ' TAI-CHO');
  // Ctrl Z khi đang gõ chỉ hoàn tác chữ trong vùng soạn, không đụng course.
  await page.keyboard.press('Control+z');
  expect(await plan(page)).toBe(before);
  await page.keyboard.type(' TAI-CHO');
  await last.page().evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await expect.poll(() => plan(page)).toContain('TAI-CHO');
  await expect(planEd(page)).toContainText('TAI-CHO');
  // Bấm trong trình soạn không chọn đối tượng của Task bên dưới.
  expect((await state(page)).sel).toEqual([]);
  expect((await state(page)).layerId).toBe('ly_lesson');
  // Đổi mục ở Panel thì trình soạn tại chỗ đổi theo.
  await panel(page).getByRole('radio', { name: 'Take note' }).click();
  await expect(stageInfo(page)).toHaveAttribute('data-info', 'note');
  // Esc (bản 7): rời vùng gõ để lưu rồi thoát soạn tại chỗ trong một lần bấm.
  await stageInfo(page)
    .getByRole('textbox', { name: /^Khối \d+$/ })
    .last()
    .click();
  await page.keyboard.press('Escape');
  await expect(stageInfo(page)).toHaveCount(0);
  // Đổi Task thì thoát.
  await openInfo(page, 'Lesson plan');
  await expect(stageInfo(page)).toBeVisible();
  await canvas(page).getByTestId('lesson-num').nth(1).click();
  await expect(stageInfo(page)).toHaveCount(0);
  expect((await state(page)).layerId).toBe('tk2');
  // Bản 7 bỏ nút Xong: Esc thoát.
  await openInfo(page, 'Lesson plan');
  await expect(stageInfo(page).getByTestId('stage-info-close')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(stageInfo(page)).toHaveCount(0);
  // Sau khi thoát, Ctrl Z của app hoàn tác được Lesson plan.
  await focusStage(page);
  await page.keyboard.press('Control+z');
  expect(await plan(page)).toBe(before);
});

test('8. Take note soạn tại chỗ: lưu ở kho riêng, không vào course; Panel và khi dạy thấy cùng nội dung', async ({
  page,
}) => {
  await openSample(page);
  await openInfo(page, 'Take note');
  await expect(stageInfo(page)).toHaveAttribute('data-info', 'note');
  // Take note không chèn ảnh / video / audio, nhưng có menu "+" (đường kẻ, bảng).
  await expect(stageInfo(page).getByTestId('note-add-image')).toHaveCount(0);
  const saved0 = JSON.stringify((await slide(page)).layers);
  const last = await typeLast(stageInfo(page), 'GHI-CHU-TAI-CHO');
  await stageInfo(page).getByTestId('doc-todo').click();
  await last.page().keyboard.press('End');
  await page.getByTestId('breadcrumb').click({ position: { x: 2, y: 2 } });
  await expect.poll(() => stored(page)).toContain('<p data-todo="0">GHI-CHU-TAI-CHO</p>');
  expect(JSON.stringify((await slide(page)).layers)).toBe(saved0);
  expect((await state(page)).canUndo).toBe(false);
  await expect(panel(page).getByTestId('takenote-editor')).toContainText('GHI-CHU-TAI-CHO');
  // Khi dạy: Take note soạn được, thấy đúng mục checklist vừa ghi.
  await preview(page);
  await pobj(page, 'o_start').click();
  await frame(page).getByTestId('lesson-note').click();
  const info = frame(page).getByTestId('lesson-info');
  await expect(info.getByTestId('doc-check')).toHaveCount(1);
  await info.getByTestId('doc-check').click();
  await expect.poll(() => stored(page)).toContain('<p data-todo="1">GHI-CHU-TAI-CHO</p>');
});
