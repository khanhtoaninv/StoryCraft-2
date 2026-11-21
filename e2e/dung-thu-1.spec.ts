// Đợt dùng thử theo đối tượng (bản 0.7.13, docs/KE-HOACH-DUNG-THU.md): Nhóm 0, A, B, C.
// Mỗi ca ghi mã việc tương ứng (0-01 … C3-07).
import { expect, test, type Page } from './fixtures';
import {
  addObjects,
  canvas,
  createCourse,
  objByName,
  objs,
  pickFromSplit,
  selectInTree,
  state,
  tool,
  legacyType,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 1200 } });
test.beforeEach(async ({ page }) => createCourse(page));

const panel = (page: Page) => page.getByTestId('panel');
const quick = (page: Page) => page.getByTestId('quick-menu');
const qbtn = (page: Page, name: string) => quick(page).getByRole('button', { name, exact: true });
const picker = (page: Page) => page.getByTestId('template-library');
const one = async (page: Page) => (await objs(page))[0];

// ---------- Nhóm 0 ----------

test('0-03: ô số có hai tam giác trong ô; nhãn X Y W H và đơn vị nằm trong ô; không còn nút ↔', async ({
  page,
}) => {
  await tool(page, 'Text').click();
  const x = panel(page).locator('.ui-num', { has: page.getByLabel('X', { exact: true }) });
  await expect(x.locator('.ui-num__label')).toHaveText('X');
  await expect(x.locator('.ui-num__tri')).toHaveCount(2);
  await expect(panel(page).getByText('↔')).toHaveCount(0);
  const before = (await one(page)).x;
  await x.getByRole('button', { name: 'Tăng' }).click();
  expect((await one(page)).x).toBe(before + 1);
  await x.getByRole('button', { name: 'Giảm' }).click();
  await x.getByRole('button', { name: 'Giảm' }).click();
  expect((await one(page)).x).toBe(before - 1);
  // Đơn vị trong ô: ° của Xoay, px của Cỡ riêng.
  const rot = panel(page).locator('.ui-num', { has: page.getByLabel('Góc xoay') });
  await expect(rot.locator('.ui-num__suffix')).toHaveText('°');
  const size = panel(page).locator('.ui-num', { has: page.getByLabel('Cỡ chữ riêng') });
  await expect(size.locator('.ui-num__suffix')).toHaveText('px');
});

test('0-07: Ẩn lúc đầu và Khóa là ô tích trên cùng một hàng', async ({ page }) => {
  await tool(page, 'Text').click();
  const row = panel(page).getByTestId('geo-checks');
  await expect(row.getByRole('checkbox')).toHaveCount(2);
  await row.getByRole('checkbox', { name: 'Ẩn lúc bắt đầu' }).check();
  expect((await one(page)).hidden).toBe(true);
  await row.getByRole('checkbox', { name: 'Khóa vị trí và kích thước' }).check();
  expect((await one(page)).locked).toBe(true);
  await expect(panel(page).getByRole('switch', { name: 'Khóa vị trí và kích thước' })).toHaveCount(
    0,
  );
});

test('0-04, A6-01, A7-01: Audio, Video, Icon, Icon Note mới cỡ S; Video nền trắng, viền đen', async ({
  page,
}) => {
  await pickFromSplit(page, 'Media', 'Audio');
  await pickFromSplit(page, 'Media', 'Video');
  await pickFromSplit(page, 'Nút', 'Icon');
  await pickFromSplit(page, 'Nút', 'Note');
  const list = await objs(page);
  expect(list.map((o) => [o.w, o.h])).toEqual([
    [64, 64],
    [114, 64],
    [64, 64],
    [64, 64],
  ]);
  const video = canvas(page).locator('[data-type="video"]');
  await expect(video).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(video).not.toHaveCSS('border-top-width', '0px');
  // Dấu Play đỏ vẽ thẳng trên nền (không còn vòng tròn đỏ).
  await expect(video.getByTestId('video-play')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  // Icon tròn có viền như nút Audio.
  const icon = canvas(page).locator('[data-type="icon"]').first();
  await expect(icon).not.toHaveCSS('border-top-width', '0px');
});

test('0-05: đối tượng có bóng có ô màu bóng; chọn màu thì lưu `shadowColor`', async ({ page }) => {
  await tool(page, 'Nút').click();
  // Nút mặc định không có bóng (đồng bộ 10): bật bóng nhẹ thì có ô màu bóng.
  await panel(page).getByRole('radio', { name: /Nhẹ/ }).click();
  await panel(page).getByRole('button', { name: 'Màu bóng' }).click();
  await panel(page).getByRole('button', { name: 'Màu theme danger' }).click();
  expect((await one(page)).style?.shadowColor).toBeTruthy();
});

// ---------- A1 Text ----------

test('A1-01, A1-02: mục Nội dung của Text: ‹ Text x/y ›, [Text 1] [+ Text], ô nhập, Audio, Vị trí', async ({
  page,
}) => {
  await tool(page, 'Text').click();
  await expect(panel(page).getByTestId('item-stepper-label')).toHaveText('Text 1/1');
  await expect(panel(page).getByRole('button', { name: 'Text 1', exact: true })).toBeVisible();
  await panel(page).getByRole('button', { name: '+ Text', exact: true }).click();
  await expect(panel(page).getByTestId('item-stepper-label')).toHaveText('Text 2/2');
  expect((await one(page)).text).toEqual(['Text', 'Text 2']);
  await expect(panel(page).getByText('Nội dung 1')).toHaveCount(0);
  // Thứ tự: bộ chuyển → dãy Text → ô nhập → Audio.
  const order = await panel(page).evaluate((el) => {
    const top = (sel: string) => el.querySelector(sel)!.getBoundingClientRect().top;
    return [
      top('[data-testid="item-stepper"]'),
      top('[data-testid="item-list"]'),
      top('textarea[aria-label="Chữ"]'),
      top('[data-testid="audio-name"]'),
    ];
  });
  expect([...order].sort((a, b) => a - b)).toEqual(order);
});

test('A1-04: hàng Thứ tự 4 ô icon, hàng Thao tác 2 ô icon, có tên khi rê chuột', async ({
  page,
}) => {
  await tool(page, 'Text').click();
  const order = panel(page).getByRole('group', { name: 'Thứ tự' });
  await expect(order.getByRole('button')).toHaveCount(4);
  for (const name of ['Trên cùng', 'Lên một bậc', 'Xuống một bậc', 'Dưới cùng'])
    await expect(order.getByRole('button', { name })).toHaveAttribute('title', name);
  const act = panel(page).getByRole('group', { name: 'Thao tác' });
  await expect(act.getByRole('button')).toHaveCount(2);
  await act.getByRole('button', { name: 'Nhân bản' }).click();
  expect(await objs(page)).toHaveLength(2);
  // Không tràn mép phải Panel (0-09).
  const over = await panel(page).evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test('A1-07: Viền và Bo góc có ô tích; Text mặc định không tích; tích thì đặt số theo công thức', async ({
  page,
}) => {
  await tool(page, 'Text').click(); // 600 × 120: cạnh ngắn 120 → viền 2, bo 14
  const border = panel(page).getByRole('checkbox', { name: 'Có viền' });
  const radius = panel(page).getByRole('checkbox', { name: 'Có bo góc' });
  await expect(border).not.toBeChecked();
  await expect(radius).not.toBeChecked();
  await expect(panel(page).getByLabel('Viền', { exact: true })).toBeDisabled();
  await expect(panel(page).getByLabel('Viền', { exact: true })).toHaveValue('2');
  await expect(panel(page).getByLabel('Bo góc', { exact: true })).toHaveValue('14');
  await border.check();
  await radius.check();
  expect((await one(page)).style).toMatchObject({ borderW: 2, radius: 14 });
  // Nhập đè được; tắt rồi bật lại thì về số của công thức.
  await panel(page).getByLabel('Viền', { exact: true }).fill('9');
  await page.keyboard.press('Enter');
  expect((await one(page)).style?.borderW).toBe(9);
  await border.uncheck();
  expect((await one(page)).style?.borderW).toBe(0);
  await border.check();
  expect((await one(page)).style?.borderW).toBe(2);
});

test('A1-09: quick menu Text = + Text, Cỡ, Căn, Màu, Co khít chữ, + Audio; Sửa chữ và Nền ở ⋯', async ({
  page,
}) => {
  await legacyType(page);
  await tool(page, 'Text').click();
  // Đồng bộ 10: ‹ Text x/y ▾ › luôn có; "+ Text" nằm cuối danh sách của nó.
  for (const name of ['Text 1 / 1', 'Cỡ chữ', 'Căn ngang', 'Màu chữ', 'Co khít chữ', '+ Audio'])
    await expect(qbtn(page, name)).toBeVisible();
  for (const name of ['Sửa chữ', 'Nền']) await expect(qbtn(page, name)).toHaveCount(0);
  const pop = page.getByTestId('quick-pop');
  await qbtn(page, 'Text 1 / 1').click();
  await pop.getByRole('button', { name: '+ Text' }).click();
  await qbtn(page, 'Text 2 / 2').click();
  await expect(pop.getByRole('button', { name: '+ Text' })).toBeVisible();
  await pop.getByRole('button', { name: 'Text 1', exact: true }).click();
  expect((await state(page)).sel).toHaveLength(1);
  await expect(qbtn(page, 'Text 1 / 2')).toBeVisible();
});

// ---------- A2, A3, A7, A8, A9 ----------

test('A2-01, A2-02: Hình mới tỉ lệ 4:3; tên Hình 1, + Hình (không còn Hình 0)', async ({
  page,
}) => {
  await tool(page, 'Hình').click();
  expect((await one(page)).img.ratio).toBe('4:3');
  await expect(panel(page).getByRole('radio', { name: '4:3' })).toBeChecked();
  await expect(panel(page).getByRole('button', { name: 'Khối 1', exact: true })).toBeVisible();
  await expect(panel(page).getByRole('button', { name: 'Khối 0', exact: true })).toHaveCount(0);
  await expect(panel(page).getByTestId('item-stepper-label')).toHaveText('Hình 1/1');
  // Quick menu: nút Tỉ lệ ghi tỉ lệ hiện tại.
  await expect(qbtn(page, 'Tỉ lệ')).toHaveAttribute('title', /4:3/);
});

test('A3-01: Line mới dày 1; thang chọn 1–9', async ({ page }) => {
  await pickFromSplit(page, 'Hình', 'Line');
  expect((await one(page)).style?.strokeW).toBe(1);
  await qbtn(page, 'Độ dày').click();
  await expect(page.getByTestId('quick-pop').getByRole('button')).toHaveText([
    '1',
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
  ]);
  await panel(page).getByLabel('Độ dày', { exact: true }).fill('20');
  await page.keyboard.press('Enter');
  expect((await one(page)).style?.strokeW).toBe(9);
});

test('A7-02, A8-01: Icon chọn biểu tượng qua ô sổ; Icon Note không có ô chọn biểu tượng', async ({
  page,
}) => {
  await pickFromSplit(page, 'Nút', 'Icon');
  await expect(panel(page).getByRole('listbox')).toHaveCount(0);
  await panel(page).getByTestId('icon-picker').click();
  await panel(page).getByRole('option', { name: 'Biểu tượng heart' }).click();
  expect((await one(page)).config.icon).toBe('heart');
  await expect(panel(page).getByRole('listbox')).toHaveCount(0);
  await pickFromSplit(page, 'Nút', 'Note');
  await expect(panel(page).getByTestId('icon-picker')).toHaveCount(0);
});

test('A9-01, A9-02: Nút cỡ S, M, L, XL đổi cả kích thước và cỡ chữ; có Màu viền, Màu bóng', async ({
  page,
}) => {
  await tool(page, 'Nút').click();
  await panel(page).getByRole('radio', { name: 'XL' }).click();
  expect(await one(page)).toMatchObject({ w: 600, h: 180, style: { size: 'XL' } });
  await page.keyboard.press('Control+z');
  expect(await one(page)).toMatchObject({ w: 360, h: 110 });
  await panel(page).getByRole('radio', { name: 'S', exact: true }).click();
  expect(await one(page)).toMatchObject({ w: 240, h: 72, style: { size: 'S' } });
  // Nền nằm trên Màu chữ.
  const tops = await panel(page).evaluate((el) =>
    ['Nền', 'Màu chữ'].map(
      (n) => el.querySelector(`button[aria-label="${n}"]`)!.getBoundingClientRect().top,
    ),
  );
  expect(tops[0]).toBeLessThan(tops[1]);
  await panel(page).getByRole('radio', { name: /Nhẹ/ }).click();
  await expect(panel(page).getByRole('button', { name: 'Màu bóng' })).toBeVisible();
  await panel(page).getByRole('checkbox', { name: 'Có viền' }).check();
  await expect(panel(page).getByRole('button', { name: 'Màu viền' })).toBeVisible();
});

// ---------- Nhóm B ----------

test('B1-01, B1-02, B1-04: 7 dạng Block; lề 5, khoảng cách 20 ở Block mẹ và con; không có Âm thanh', async ({
  page,
}) => {
  await tool(page, 'Block').click();
  await expect(picker(page).locator('[data-key^="block:"]')).toHaveText([
    /Trống/,
    /1 cột/,
    /2 cột/,
    /3 cột/,
    /Lưới/,
    /Ảnh – Chữ/,
    /Danh sách/,
  ]);
  await picker(page).getByRole('button', { name: 'Ảnh – Chữ' }).click();
  for (const o of (await objs(page)).filter((x) => x.type === 'block'))
    expect(o.layout, o.name).toMatchObject({ gap: 20, padding: 5 });
  await expect(panel(page).getByRole('button', { name: 'Âm thanh' })).toHaveCount(0);
  await expect(panel(page).getByTestId('audio-file')).toHaveCount(0);
});

test('B1-05: Kiểu của Block có Nền (kèm Tải ảnh lên), Viền, Bo góc, Bóng', async ({ page }) => {
  await pickFromSplit(page, 'Block', 'Trống');
  await panel(page).getByRole('button', { name: 'Kiểu', exact: true }).click();
  await panel(page).getByRole('button', { name: 'Nền', exact: true }).click();
  await panel(page)
    .getByTestId('block-bg-file')
    .setInputFiles({
      name: 'bg.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        'base64',
      ),
    });
  await expect.poll(async () => (await one(page)).style?.fillImage).toMatch(/^asset:/);
  await expect(canvas(page).locator('[data-type="block"]')).toHaveCSS('background-image', /url\(/);
  await expect(panel(page).getByRole('checkbox', { name: 'Có viền' })).toBeVisible();
  await expect(panel(page).getByRole('checkbox', { name: 'Có bo góc' })).toBeVisible();
  await expect(panel(page).getByRole('radiogroup', { name: 'Bóng' })).toBeVisible();
});

test('B1-06: quick menu Block = Hướng, Căn, + Cột / + Hàng, Khoảng cách; Lưu vào Mẫu của tôi ở ⋯', async ({
  page,
}) => {
  await pickFromSplit(page, 'Block', '2 cột');
  for (const name of ['Hướng dàn', 'Căn trong Block', '+ Cột', 'Khoảng cách'])
    await expect(qbtn(page, name)).toBeVisible();
  await expect(qbtn(page, 'Khoảng cách')).toContainText('20');
  for (const name of ['Nền', 'Lưu vào Mẫu của tôi…', 'Đặt lại khoảng cách, lề'])
    await expect(qbtn(page, name)).toHaveCount(0);
  await quick(page).locator('[data-qid="more"]').click();
  await expect(page.getByTestId('quick-menu-list')).toContainText('Lưu vào Mẫu của tôi…');
  await page.keyboard.press('Escape');
  // Lưới có cả "+ Cột" và "+ Hàng".
  await pickFromSplit(page, 'Block', 'Lưới');
  await expect(qbtn(page, '+ Cột')).toBeVisible();
  await expect(qbtn(page, '+ Hàng')).toBeVisible();
  // Ô Khoảng cách: đổi số ngay trên quick menu.
  await qbtn(page, 'Khoảng cách').click();
  await page.getByTestId('quick-gap').getByRole('button', { name: 'Tăng khoảng cách' }).click();
  expect((await objByName(page, 'Lưới')).layout.gap).toBe(24);
});

// ---------- Nhóm C ----------

test('C1-01: Content Card bật phần Ảnh thì khung ảnh hiện trên màn thao tác dù chưa có ảnh', async ({
  page,
}) => {
  await tool(page, 'Content Card').click();
  await page.getByText('Ảnh trên', { exact: true }).click();
  const card = canvas(page).locator('[data-type="contentCard"]');
  await expect(card.locator('[data-part="img"]')).toBeVisible();
  // Bấm khung ảnh (card đang chọn) thì Panel sang cấp phần Ảnh.
  await card.locator('[data-part="img"]').click();
  await expect(page.getByTestId('breadcrumb')).toContainText('Ảnh');
});

test('C1-03: âm của card gom vào một cấp Âm thanh trên breadcrumb', async ({ page }) => {
  await tool(page, 'Content Card').click();
  await page.getByText('Ảnh trên', { exact: true }).click();
  await panel(page).getByTestId('card-sound-link').click();
  await expect(page.getByTestId('breadcrumb').locator('[aria-current="true"]')).toHaveText(
    'Âm thanh',
  );
  await expect(panel(page).getByTestId('card-sound')).toBeVisible();
  await expect(panel(page).getByTestId('audio-file')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(panel(page).getByTestId('card-sound')).toHaveCount(0);
});

test('C2-01: Quiz Card bật Nội dung chung thì có sẵn một khung hình trên màn thao tác', async ({
  page,
}) => {
  await legacyType(page);
  await tool(page, 'Quiz Card').click();
  await page.getByText('Trắc nghiệm A B C D', { exact: true }).click();
  await expect(canvas(page).getByTestId('quiz-shared')).toHaveCount(0);
  await panel(page).getByRole('switch', { name: 'Phần Nội dung chung' }).click();
  const shared = canvas(page).getByTestId('quiz-shared');
  await expect(shared).toBeVisible();
  await expect(shared.locator('.lq-shared__img')).toBeVisible();
  // Chưa có chữ / âm: không có dòng chữ, nút âm.
  await expect(shared.locator('.lq-shared__row')).toHaveCount(0);
});

test('C2-02: bỏ nền và viền Quiz Card thì ô đáp án vẫn giữ nền, viền; ô đáp án chỉnh riêng được', async ({
  page,
}) => {
  await tool(page, 'Quiz Card').click();
  await page.getByText('Trắc nghiệm A B C D', { exact: true }).click();
  const opt = canvas(page).locator('.lq-opt').first();
  const before = await opt.evaluate((el) => {
    const cs = getComputedStyle(el);
    return [cs.backgroundColor, cs.borderTopWidth];
  });
  expect(before[1]).not.toBe('0px');
  const id = (await one(page)).id;
  await page.evaluate((oid) => {
    const { store } = (window as any).__sc;
    store.edit('kiểm', (d: any) => {
      for (const sc of d.scenes)
        for (const sl of sc.slides)
          for (const l of sl.layers)
            for (const o of l.objects)
              if (o.id === oid) o.quiz.look = { ...(o.quiz.look ?? {}), noFill: true, border: 0 };
    });
  }, id);
  const after = await opt.evaluate((el) => {
    const cs = getComputedStyle(el);
    return [cs.backgroundColor, cs.borderTopWidth];
  });
  expect(after).toEqual(before);
  // Kiểu › Đáp án: bỏ viền đáp án.
  await panel(page).getByRole('button', { name: 'Kiểu', exact: true }).click();
  await panel(page).getByRole('checkbox', { name: 'Có viền đáp án' }).uncheck();
  await expect(opt).toHaveCSS('border-top-width', '0px');
  expect((await one(page)).quiz.look.optBorder).toBe(0);
});

test('C3-01, C3-02: Quiz đối tượng mới: khoảng cách 20; bảng chọn nội dung, mặc định Ảnh + Text', async ({
  page,
}) => {
  await tool(page, 'Quiz').click();
  const o = await one(page);
  expect(o.config).toMatchObject({
    gap: 20,
    qContent: { text: true, audio: false },
    optContent: { media: 'img', text: true },
  });
  await expect(panel(page).getByLabel('Khoảng cách', { exact: true })).toHaveValue('20');
  const table = panel(page).getByTestId('quiz-content-table');
  await expect(table.getByRole('checkbox', { name: 'Câu hỏi có Text' })).toBeChecked();
  await expect(table.getByRole('checkbox', { name: 'Câu hỏi có Audio' })).not.toBeChecked();
  await expect(table.getByLabel('Loại đáp án')).toHaveValue('img');
  await expect(table.getByRole('checkbox', { name: 'Đáp án có Text' })).toBeChecked();
  // Chỉ ô loại đáp án là ô sổ.
  await expect(table.locator('select')).toHaveCount(1);
  await expect(table.locator('select option')).toHaveText(['Ảnh', 'Video', 'Audio', 'None']);
});

test('C3-05, C3-06: trình bày đáp án theo loại media (Ảnh 4:3 trên chữ; Audio; chỉ chữ)', async ({
  page,
}) => {
  await tool(page, 'Quiz').click();
  const opts = canvas(page).locator('.lq-opts');
  await expect(opts).toHaveAttribute('data-view', 'media');
  const first = opts.locator('.lq-opt').first();
  // Ảnh + Text: ảnh trên, chữ dưới, ảnh 4:3 sát hai lề của khung đáp án.
  const g = await first.evaluate((el) => {
    const m = el.querySelector('.lq-opt__media')!.getBoundingClientRect();
    const t = el.querySelector('.lq-opt__text')!.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    return { ratio: m.width / m.height, above: m.bottom <= t.top + 1, w: m.width / b.width };
  });
  expect(g.ratio).toBeCloseTo(4 / 3, 1);
  expect(g.above).toBe(true);
  expect(g.w).toBeGreaterThan(0.9);
  const table = panel(page).getByTestId('quiz-content-table');
  // Ảnh không Text: chỉ còn khung ảnh.
  await table.getByRole('checkbox', { name: 'Đáp án có Text' }).uncheck();
  await expect(first).toHaveAttribute('data-bare', '1');
  await expect(first.locator('.lq-opt__text')).toHaveCount(0);
  // Audio + Text: nút nghe trên, chữ dưới.
  await table.getByLabel('Loại đáp án').selectOption('audio');
  await table.getByRole('checkbox', { name: 'Đáp án có Text' }).check();
  await expect(first.locator('.lq-opt__snd')).toBeVisible();
  await expect(first.locator('.lq-opt__text')).toBeVisible();
  // None: chỉ chữ, ô Text bị khóa ở trạng thái bật.
  await table.getByLabel('Loại đáp án').selectOption('none');
  await expect(table.getByRole('checkbox', { name: 'Đáp án có Text' })).toBeDisabled();
  await expect(first.locator('.lq-opt__media, .lq-opt__snd')).toHaveCount(0);
  await expect(first.locator('.lq-opt__text')).toBeVisible();
});

test('C3-03, C3-04, C3-07: nhập liệu câu hỏi / đáp án; Audio câu hỏi đứng trước Text; kiểu đáp án', async ({
  page,
}) => {
  await tool(page, 'Quiz').click();
  await panel(page).getByLabel('Câu hỏi', { exact: true }).fill('Quả nào màu đỏ?');
  await page.keyboard.press('Enter');
  await panel(page).getByRole('checkbox', { name: 'Câu hỏi có Audio' }).check();
  const prompt = canvas(page).locator('.lq--obj > .lq-prompt__text');
  await expect(prompt).toContainText('Quả nào màu đỏ?');
  const order = await prompt.evaluate((el) => [
    el.querySelector('.lc-snd')!.getBoundingClientRect().left,
    el.querySelector(':scope > span:last-child')!.getBoundingClientRect().left,
  ]);
  expect(order[0]).toBeLessThan(order[1]);
  await expect(panel(page).getByTestId('quiz-prompt-audio')).toHaveCount(1);
  // Mỗi đáp án có ô chữ, nút tải media, nút xóa; có nút thêm đáp án.
  await expect(panel(page).getByTestId('quiz-opt-media-0')).toHaveCount(1);
  await panel(page).getByRole('button', { name: '+ Đáp án' }).click();
  expect((await one(page)).config.options).toHaveLength(4);
  // Kiểu đáp án: viền và bo chỉ có ô tích, mặc định có.
  const style = panel(page).getByTestId('quiz-opt-style');
  await expect(style.getByRole('checkbox', { name: 'Đáp án có viền' })).toBeChecked();
  await expect(style.getByRole('checkbox', { name: 'Đáp án có bo góc' })).toBeChecked();
  await style.getByRole('checkbox', { name: 'Đáp án có viền' }).uncheck();
  expect((await one(page)).config.optStyle).toEqual({ border: false });
  await expect(canvas(page).locator('.lq-opt').first()).toHaveCSS('border-top-width', '0px');
});

test('0-01: kéo đối tượng tới gần lề trang 30 thì bắt dính vào lề', async ({ page }) => {
  await addObjects(page, [{ name: 'A', type: 'image', x: 400, y: 400, w: 200, h: 200 }]);
  await selectInTree(page, 'A');
  const box = (await canvas(page).boundingBox())!;
  const k = box.width / 1920;
  const from = { x: box.x + 500 * k, y: box.y + 500 * k };
  // Đưa mép trái tới x ≈ 33 (cách lề 30 trong tầm bắt dính).
  const to = { x: from.x - 367 * k, y: from.y };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, from.y, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
  expect((await objByName(page, 'A')).x).toBe(30);
});
