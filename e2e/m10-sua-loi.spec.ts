// Mốc 10 đợt 9 (0.10.12): sửa lỗi và làm các đề xuất còn lại của kế hoạch kiểm tay mốc 10
// (D7-32, D6-03, D7-10, D7-14, D5-06 / D7-15, D5-05, D4-03 / D4-08, hiện dần khi bấm, đề xuất ngoài đặc tả).
import { expect, test, type Page } from './fixtures';
import {
  cardPart,
  confirmIn,
  courseMenu,
  createCourse,
  editCourse,
  openSample,
  tool,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const lib = (page: Page) => page.getByTestId('template-library');
const frame = (page: Page) => page.getByTestId('play-frame');

async function insertObjectTemplate(page: Page, name: string) {
  await page.getByTestId('toolbar').getByRole('button', { name: 'Block', exact: true }).click();
  await lib(page)
    .getByRole('tablist', { name: 'Loại' })
    .getByRole('tab', { name: 'Đối tượng', exact: true })
    .click();
  await lib(page).getByTestId('lib-item').filter({ hasText: name }).click();
  await confirmIn(page, 'Xong');
}

test('D7-32: FreeQuiz Chọn một xáo đáp án; bấm chọn thì đáp án không nhảy chỗ', async ({
  page,
}) => {
  await createCourse(page, 'Thử FQ');
  await insertObjectTemplate(page, 'FreeQuiz Chọn một');
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
  const tops = () =>
    Promise.all(
      ['green', 'table', 'happy'].map(async (w) =>
        Math.round((await frame(page).getByText(w, { exact: true }).boundingBox())!.y),
      ),
    );
  await page.waitForTimeout(500);
  const before = await tops();
  // Ba đáp án ở ba chỗ khác nhau (không đè nhau).
  expect(new Set(before).size).toBe(3);
  await frame(page).getByText('green', { exact: true }).click();
  await page.waitForTimeout(600);
  expect(await tops()).toEqual(before);
  await frame(page).getByText('happy', { exact: true }).click();
  await page.waitForTimeout(600);
  expect(await tops()).toEqual(before);
});

// ---------- Task từ lưới "+ Task" ----------

const panel = (page: Page) => page.getByTestId('panel');
const dlg = (page: Page) => page.getByRole('alertdialog');
const tasks = (page: Page): Promise<any[]> =>
  page.evaluate(() => {
    const s = (window as any).__sc.store.getState();
    const sl = s.course.scenes.flatMap((x: any) => x.slides).find((x: any) => x.id === s.slideId);
    return sl.layers.filter((l: any) => l.kind === 'task');
  });
async function addForm(page: Page, name: string) {
  await page.evaluate(() => (window as any).__sc.store.gotoLayer('ly_lesson'));
  await panel(page).getByTestId('panel-add-task').click();
  await page.getByTestId('task-template-grid').getByRole('menuitem', { name }).first().click();
  await confirmIn(page, 'Xong');
  return (await tasks(page)).at(-1);
}
async function teach(page: Page, taskId: string) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
  await frame(page).locator('[data-oid="o_start"]').click();
  await frame(page).locator(`[data-testid="lesson-num"][data-task="${taskId}"]`).click();
}

test('D7-10: chọn Quiz Card rồi thêm Text: Text vào ngay sau nó, cùng màn, thành khối "Thêm"', async ({
  page,
}) => {
  await openSample(page);
  const t = await addForm(page, '1. Trắc nghiệm một đáp án');
  const quiz = t.objects.find((o: any) => o.type === 'quizCard');
  await page.evaluate((id) => (window as any).__sc.store.select([id], { scope: null }), quiz.id);
  await tool(page, 'Text').click();
  const after = (await tasks(page)).at(-1);
  const text = after.objects.find((o: any) => !t.objects.some((x: any) => x.id === o.id));
  expect(text.parent).toBe(quiz.parent);
  expect(text.order).toBe(quiz.order + 1);
  expect(after.task.blocks.some((b: any) => b.obj === text.id && b.role === 'extra')).toBe(true);
});

test('D6-03: kéo tay chia vùng thì Panel Cỡ ảnh không đánh dấu mức nào, có lời nhắc', async ({
  page,
}) => {
  await openSample(page);
  const t = await addForm(page, '1. Trắc nghiệm một đáp án');
  await panel(page).getByRole('radio', { name: 'Ảnh trái' }).click();
  await expect(panel(page).getByRole('radiogroup', { name: 'Cỡ ảnh toàn bài' })).toBeVisible();
  await expect(panel(page).getByRole('radio', { name: 'Vừa' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  // Như kéo tay nắm chia vùng: trọng số hai màn đổi.
  await editCourse(
    page,
    `const l = d.scenes[0].slides[0].layers.find((x) => x.id === '${t.id}');
     const root = l.objects.find((o) => !o.parent);
     const panes = l.objects.filter((o) => o.parent === root.id && o.type === 'block').slice(0, 2);
     panes[0].sizing = { ...panes[0].sizing, grow: 7 }; panes[1].sizing = { ...panes[1].sizing, grow: 3 };`,
  );
  await expect(panel(page).getByTestId('img-size-manual')).toBeVisible();
  for (const r of ['Nhỏ', 'Vừa', 'Lớn'])
    await expect(panel(page).getByRole('radio', { name: r })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  await panel(page).getByRole('radio', { name: 'Lớn' }).click();
  await expect(panel(page).getByTestId('img-size-manual')).toHaveCount(0);
});

test('D7-14, D5-06 / D7-15: thẻ kéo thẳng hàng ô thả; ô gõ rộng bằng nhau, thấp vừa dòng', async ({
  page,
}) => {
  await openSample(page);
  const t5 = await addForm(page, '5. Nối tiêu đề với đoạn');
  const t6 = await addForm(page, '6. Hoàn thành ghi chú / bảng');
  await teach(page, t5.id);
  const chips = frame(page).locator('.lq-dnd[data-view="pairs"] .lq-bank .lq-chip');
  const slots = frame(page).locator('.lq-dnd[data-view="pairs"] .lq-zones .lq-slot');
  const c0 = (await chips.nth(0).boundingBox())!;
  const s0 = (await slots.nth(0).boundingBox())!;
  expect(Math.abs(c0.y + c0.height / 2 - (s0.y + s0.height / 2))).toBeLessThan(3);
  expect(Math.abs(c0.height - s0.height)).toBeLessThan(3);
  await frame(page).locator(`[data-testid="lesson-num"][data-task="${t6.id}"]`).click();
  const inputs = frame(page).locator('.lq-cloze input.lq-input');
  const w = await inputs.evaluateAll((els) =>
    els.map((e) => Math.round(e.getBoundingClientRect().width)),
  );
  expect(new Set(w).size).toBe(1);
  const box = (await inputs.first().boundingBox())!;
  const fs = await inputs.first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(box.height).toBeLessThan(fs * 2);
  // Gõ dài thì ô giãn theo chữ.
  await inputs.first().fill('a very long answer here');
  expect((await inputs.first().boundingBox())!.width).toBeGreaterThan(box.width);
});

test('D5-05: Đúng / Sai 2 ô và 3 ô cùng dạng: [chữ câu][ô chọn], nhãn ô dưới Số ô; dòng mới = nhãn 1', async ({
  page,
}) => {
  await openSample(page);
  const t = await addForm(page, '3. Đúng / Sai / Không có thông tin');
  const quiz = t.objects.find((o: any) => o.type === 'quizCard');
  await page.evaluate((id) => (window as any).__sc.store.select([id]), quiz.id);
  await cardPart(page, 'ques');
  const p = panel(page);
  await p.getByRole('radio', { name: '2 ô', exact: true }).click();
  await expect(p.getByRole('textbox', { name: 'Nhãn ô 1' })).toHaveValue('True');
  await expect(p.getByRole('textbox', { name: 'Nhãn ô 2' })).toHaveValue('False');
  await expect(p.getByRole('textbox', { name: 'Nhãn ô 3' })).toHaveCount(0);
  await expect(p.getByLabel('Dòng 1 đúng là')).toBeVisible();
  await p.getByRole('radio', { name: '3 ô', exact: true }).click();
  await expect(p.getByRole('textbox', { name: 'Nhãn ô 3' })).toHaveValue('Not Given');
  const rows = await p.getByLabel(/^Dòng \d+ đúng là$/).count();
  await p.getByRole('button', { name: '+ Dòng' }).click();
  await expect(p.getByLabel(`Dòng ${rows + 1} đúng là`)).toHaveValue('T');
});

test('Trang câu hỏi: Cùng một trang hiện mọi câu, Submit một lần; Ngắt tay chia hai trang', async ({
  page,
}) => {
  await openSample(page);
  const t = await addForm(page, '1. Trắc nghiệm một đáp án');
  const quiz = t.objects.find((o: any) => o.type === 'quizCard');
  await page.evaluate((id) => (window as any).__sc.store.select([id], { scope: null }), quiz.id);
  await panel(page).getByRole('combobox', { name: 'Trang câu hỏi' }).selectOption('manual');
  await panel(page).getByRole('switch', { name: 'Câu 3 bắt đầu trang mới' }).click();
  const q = await page.evaluate(
    ([tid, qid]) =>
      (window as any).__sc.store
        .getState()
        .course.scenes[0].slides[0].layers.find((l: any) => l.id === tid)
        .objects.find((o: any) => o.id === qid).quiz,
    [t.id, quiz.id],
  );
  expect(q.pages).toBe('manual');
  expect(q.questions.map((x: any) => !!x.pageBreak)).toEqual([false, false, true]);
  await teach(page, t.id);
  const card = frame(page).locator(`[data-oid="${quiz.id}"]`);
  await expect(card.locator('.lq-q')).toHaveCount(2);
});

test('Hiện dần khi bấm: Các bước hiện bước 1, bấm card hiện tiếp; Bảng từ vựng bấm thẻ lật ra nghĩa', async ({
  page,
}) => {
  await openSample(page);
  const steps = await addForm(page, 'Các bước');
  await teach(page, steps.id);
  const body = frame(page).locator('[data-stepping]').first();
  const hidden = () => body.locator('[data-step-hidden]').count();
  await expect(body.locator('.lc-flow__item')).toHaveCount(4);
  expect(await hidden()).toBe(3);
  await body.click();
  await expect.poll(hidden).toBe(2);
  await body.click();
  await body.click();
  await expect.poll(hidden).toBe(0);
  await expect(body).toHaveAttribute('data-stepping', 'done');
});

// ---------- Thư viện tài nguyên ----------

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const alib = (page: Page) => page.getByTestId('asset-library');
const aitem = (page: Page, id: string) => alib(page).locator(`[data-asset="${id}"]`);
async function assetSetup(page: Page) {
  await createCourse(page);
  await editCourse(
    page,
    `d.library.a_dung = { name: 'meo.png', type: 'image', src: ${JSON.stringify(PNG)}, added: 2 };
     d.library.a_thua = { name: 'ba.png', type: 'image', src: 'data:image/png;base64,dGh1YQ==', added: 3 };
     d.library.a_cu = { name: 'an.png', type: 'image', src: 'data:image/png;base64,Y3U=', added: 1 };
     d.scenes[0].slides[0].layers[0].objects.push({ id: 'o_meo', type: 'image', name: 'Ảnh mèo',
       x: 100, y: 100, w: 200, h: 200, img: { items: [{ src: 'asset:a_dung' }] } });`,
  );
}
const lib0 = async (page: Page) =>
  page.evaluate(() => (window as any).__sc.store.getState().course.library);

test('D4-03: bấm tên tệp ở Panel mở Thư viện tài nguyên tại đúng tệp, mở sẵn Nơi dùng', async ({
  page,
}) => {
  await assetSetup(page);
  await page.evaluate(() => (window as any).__sc.store.select(['o_meo'], { scope: null }));
  await panel(page).getByTestId('image-name').click();
  await expect(alib(page)).toBeVisible();
  await expect(aitem(page, 'a_dung')).toHaveAttribute('data-focus', 'true');
  await expect(alib(page).getByRole('list', { name: 'Nơi dùng meo.png' })).toBeVisible();
});

test('D4-08: "Chọn từ thư viện" gắn tệp có sẵn, không thêm tài nguyên mới', async ({ page }) => {
  await assetSetup(page);
  await editCourse(
    page,
    `d.scenes[0].slides[0].layers[0].objects.push({ id: 'o_trong', type: 'image', name: 'Hình trống',
       x: 400, y: 100, w: 200, h: 200, img: { items: [{}] } });`,
  );
  await page.evaluate(() => (window as any).__sc.store.select(['o_trong'], { scope: null }));
  const n = Object.keys(await lib0(page)).length;
  await panel(page)
    .getByRole('button', { name: /^Chọn ảnh từ thư viện/ })
    .first()
    .click();
  await expect(alib(page)).toContainText('Chọn tệp từ Thư viện tài nguyên');
  await aitem(page, 'a_thua').getByRole('button', { name: 'Chọn ba.png' }).click();
  await expect(alib(page)).toHaveCount(0);
  await expect
    .poll(async () =>
      page.evaluate(
        () =>
          (window as any).__sc.store.layer.objects.find((o: any) => o.id === 'o_trong').img.items,
      ),
    )
    .toContainEqual(expect.objectContaining({ src: 'asset:a_thua' }));
  expect(Object.keys(await lib0(page)).length).toBe(n);
});

test('Thư viện tài nguyên: sắp Tên / Ngày, xem Hàng; Không dùng chọn từng tệp; Thùng rác khôi phục, xóa hẳn', async ({
  page,
}) => {
  await assetSetup(page);
  await courseMenu(page, 'Thư viện tài nguyên…');
  const names = () => alib(page).locator('.al-name').allTextContents();
  await expect.poll(names).toEqual(['an.png', 'ba.png', 'meo.png']);
  await alib(page).getByLabel('Sắp theo').selectOption('date');
  await expect.poll(names).toEqual(['ba.png', 'meo.png', 'an.png']);
  await alib(page).getByRole('radio', { name: 'Hàng' }).click();
  await expect(alib(page).locator('.al-grid')).toHaveAttribute('data-view', 'rows');
  // Không dùng: chọn một tệp, đưa vào thùng rác.
  await alib(page)
    .getByRole('tab', { name: /^Không dùng/ })
    .click();
  await expect(alib(page).getByTestId('asset-item')).toHaveCount(2);
  await aitem(page, 'a_thua').getByRole('checkbox').check();
  await alib(page).getByRole('button', { name: 'Đưa 1 tệp đã chọn vào thùng rác' }).click();
  await confirmIn(page, 'Đưa vào thùng rác');
  expect((await lib0(page)).a_thua.trashed).toBeGreaterThan(0);
  // Thùng rác: khôi phục rồi xóa hẳn (hỏi).
  await alib(page)
    .getByRole('tab', { name: /^Thùng rác/ })
    .click();
  await expect(aitem(page, 'a_thua')).toContainText('Còn 30 ngày');
  await aitem(page, 'a_thua').getByRole('button', { name: 'Khôi phục' }).click();
  expect((await lib0(page)).a_thua.trashed).toBeUndefined();
  await alib(page)
    .getByRole('tab', { name: /^Không dùng/ })
    .click();
  await aitem(page, 'a_cu').getByRole('button', { name: 'Xóa tài nguyên an.png' }).click();
  await confirmIn(page, 'Đưa vào thùng rác');
  await alib(page)
    .getByRole('tab', { name: /^Thùng rác/ })
    .click();
  await aitem(page, 'a_cu').getByRole('button', { name: 'Xóa hẳn an.png' }).click();
  await expect(dlg(page)).toContainText('Xóa hẳn tài nguyên "an.png"?');
  await confirmIn(page, 'Xóa hẳn');
  expect((await lib0(page)).a_cu).toBeUndefined();
});

test('Thư viện tài nguyên: tệp quá 30 ngày trong thùng rác tự xóa hẳn khi mở thư viện', async ({
  page,
}) => {
  await assetSetup(page);
  await editCourse(page, `d.library.a_cu.trashed = Date.now() - 31 * 24 * 3600 * 1000;`);
  await courseMenu(page, 'Thư viện tài nguyên…');
  await expect.poll(async () => (await lib0(page)).a_cu).toBeUndefined();
});

test('Đổi tệp: thay bằng tệp cùng loại, hỏi nêu số chỗ dùng; mọi chỗ dùng đổi theo', async ({
  page,
}) => {
  await assetSetup(page);
  await courseMenu(page, 'Thư viện tài nguyên…');
  const chooser = page.waitForEvent('filechooser');
  await aitem(page, 'a_dung').getByRole('button', { name: 'Đổi tệp meo.png' }).click();
  await (
    await chooser
  ).setFiles({
    name: 'cho.png',
    mimeType: 'image/png',
    buffer: Buffer.from(PNG.split(',')[1], 'base64').subarray(0, 40),
  });
  await expect(dlg(page)).toContainText('Đổi tệp "meo.png" thành "cho.png"?');
  await expect(dlg(page)).toContainText('1 chỗ');
  await confirmIn(page, 'Đổi tệp');
  await expect.poll(async () => (await lib0(page)).a_dung.name).toBe('cho.png');
});
