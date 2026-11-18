// Phiên 22, đợt 0.7.32 (SPEC bản 2.1): khung không nhảy khi chọn đối tượng thò ra ngoài khung bài;
// menu "Note", "Vùng bấm"; FreeQuiz: Quick menu ‹ Câu x/y ▾ › có danh sách câu và "+ Câu mới", Panel có hàng ô tích.
import { expect, test, type Page } from '@playwright/test';
import {
  addObjects,
  canvas,
  confirmIn,
  createCourse,
  dragScreen,
  editCourse,
  objs,
  openSample,
  rectOf,
  selectInTree,
  toScreen,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const qm = (page: Page) => page.getByTestId('quick-menu');
const panel = (page: Page) => page.getByTestId('panel');

test('chọn đối tượng thò ra ngoài khung bài: vùng cuộn không giãn, khung không nhảy', async ({
  page,
}) => {
  await createCourse(page);
  const stage = () =>
    page.evaluate(() => {
      const st = document.querySelector('.stage') as HTMLElement;
      const c = document.querySelector('[data-testid=canvas]')!.getBoundingClientRect();
      return {
        sw: st.scrollWidth - st.clientWidth,
        sh: st.scrollHeight - st.clientHeight,
        x: c.x,
        y: c.y,
      };
    });
  await addObjects(page, [
    { id: 'o_out', name: 'Ra ngoài', type: 'image', x: 1300, y: 700, w: 700, h: 500 },
  ]);
  const before = await stage();
  for (const round of [1, 2, 3]) {
    await selectInTree(page, 'Ra ngoài');
    const sel = await stage();
    expect(sel.sw, `lần ${round}: chiều ngang`).toBeLessThanOrEqual(0);
    expect(sel.sh, `lần ${round}: chiều dọc`).toBeLessThanOrEqual(0);
    expect(sel.x).toBeCloseTo(before.x, 1);
    expect(sel.y).toBeCloseTo(before.y, 1);
    await page.keyboard.press('Escape');
    const off = await stage();
    expect(off.y).toBeCloseTo(before.y, 1);
  }
});

test('menu Nút có "Note", menu Quiz có "Vùng bấm" và "FreeQuiz"', async ({ page }) => {
  await createCourse(page);
  const tb = page.getByTestId('toolbar');
  await tb.getByRole('button', { name: 'Danh sách Nút' }).click();
  await expect(page.getByRole('menuitem', { name: 'Note', exact: true })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Icon Note' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await tb.getByRole('button', { name: 'Danh sách Quiz' }).click();
  await expect(page.getByRole('menuitem', { name: 'Vùng bấm', exact: true })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Quiz vùng bấm' })).toHaveCount(0);
  await expect(page.getByRole('menuitem', { name: 'FreeQuiz', exact: true })).toBeVisible();
});

test('FreeQuiz: Quick menu ‹ Câu x/y ▾ › mở danh sách câu và "+ Câu mới"', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [
    { id: 'a', name: 'A', type: 'text', text: 'A', x: 200, y: 200, w: 200, h: 120 },
    { id: 'b', name: 'B', type: 'text', text: 'B', x: 500, y: 200, w: 200, h: 120 },
    {
      id: 'o_fd',
      name: 'FD',
      type: 'freequiz',
      x: 1500,
      y: 900,
      w: 300,
      h: 70,
      config: {
        submit: 'question',
        questions: [
          { id: 'q1', kind: 'pickOne', options: [{ obj: 'a' }], correct: [] },
          { id: 'q2', kind: 'pickOne', options: [{ obj: 'b' }], correct: [] },
        ],
      },
    },
  ]);
  await selectInTree(page, 'FD');
  await qm(page).getByRole('button', { name: 'Câu 1 / 2' }).click();
  const pop = page.getByTestId('quick-pop');
  await expect(pop.getByRole('button')).toHaveText(['Câu 1', 'Câu 2', '+ Câu mới']);
  await pop.getByRole('button', { name: 'Câu 2', exact: true }).click();
  await expect(qm(page).getByRole('button', { name: 'Câu 2 / 2' })).toBeVisible();
  await qm(page).getByRole('button', { name: 'Câu 2 / 2' }).click();
  await page.getByTestId('quick-pop').getByRole('button', { name: '+ Câu mới' }).click();
  await expect(qm(page).getByRole('button', { name: 'Câu 3 / 3' })).toBeVisible();
  const fd = (await objs(page)).find((o) => o.id === 'o_fd');
  expect(fd.config.questions).toHaveLength(3);
  expect(fd.config.questions[2].kind).toBe('pickOne');
});

test('FreeQuiz: Panel có hàng ô tích "Nút làm lại" và "Ẩn đáp án" cùng một hàng', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [
    {
      id: 'o_fd',
      name: 'FD',
      type: 'freequiz',
      x: 1500,
      y: 900,
      w: 300,
      h: 70,
      config: { submit: 'question', questions: [] },
    },
  ]);
  await selectInTree(page, 'FD');
  const row = panel(page).getByTestId('freequiz-checks');
  const retry = row.getByLabel(/Làm lại/);
  const hide = row.getByLabel(/Ẩn đáp án/);
  await expect(retry).toBeChecked();
  await expect(hide).toBeChecked();
  const [a, b] = [await retry.boundingBox(), await hide.boundingBox()];
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(4);
  await hide.uncheck();
  expect((await objs(page)).find((o: any) => o.id === 'o_fd').config.hideAnswer).toBe(false);
});

// ---------- 0.7.32: ký hiệu tắt trong Text ----------
test('gõ [1], [T2], (a) trong Text thì thành nhãn theo theme; Backspace ngay sau đó trả về chữ thô', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [
    { id: 'o_t', name: 'T', type: 'text', text: '', x: 300, y: 300, w: 900, h: 200 },
  ]);
  const el = canvas(page).locator('[data-oid="o_t"]');
  const text = async () => (await objs(page)).find((o: any) => o.id === 'o_t').text as string;
  await el.dblclick();
  await page.keyboard.type('[1]');
  await page.keyboard.type('Pick ');
  await page.keyboard.type('[T2]');
  await page.keyboard.type('(b)');
  await expect(el.locator('[data-tag="box"]')).toHaveText('1');
  await expect(el.locator('[data-tag="task"]')).toHaveText('Task 2');
  await expect(el.locator('[data-tag="ans"]')).toHaveText('b');
  // Bản 2.2: nền ô số = màu chữ của đoạn chứa nhãn (không phải màu chủ đạo của theme).
  const colors = await el.locator('[data-tag="box"]').evaluate((n) => ({
    bg: getComputedStyle(n).backgroundColor,
    ink: getComputedStyle(n.parentElement!).color,
  }));
  expect(colors.bg).toBe(colors.ink);
  await page.mouse.click(1500, 800);
  const saved = await text();
  expect(saved).toContain('<span data-tag="box">1</span>');
  expect(saved).toContain('<span data-tag="task">Task 2</span>');
  expect(saved).toContain('<span data-tag="ans">b</span>');
  // Backspace ngay sau khi tạo nhãn: về chữ thô.
  await el.dblclick();
  await page.keyboard.press('Control+End');
  await page.keyboard.type('(c)');
  await expect(el.locator('[data-tag="ans"]')).toHaveCount(2);
  await page.keyboard.press('Backspace');
  await expect(el.locator('[data-tag="ans"]')).toHaveCount(1);
  await expect(el).toContainText('(c)');
});

// ---------- 0.7.35: nút chèn nhãn, nhãn theo màu chữ, gõ tắt khi chữ vào theo cụm ----------
test('thanh Text có 3 nút chèn nhãn: số tự tăng, bôi đen thành nội dung nhãn, Ctrl Z gỡ', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [
    { id: 'o_t', name: 'T', type: 'text', text: 'Pick', x: 300, y: 300, w: 900, h: 200 },
  ]);
  const el = canvas(page).locator('[data-oid="o_t"]');
  await el.dblclick();
  await page.keyboard.press('Control+End');
  const bar = page.getByTestId('text-bar');
  await bar.getByTestId('tag-box').click();
  await bar.getByTestId('tag-box').click();
  await bar.getByTestId('tag-task').click();
  await bar.getByTestId('tag-ans').click();
  await bar.getByTestId('tag-ans').click();
  await expect(el.locator('[data-tag="box"]')).toHaveText(['1', '2']);
  await expect(el.locator('[data-tag="task"]')).toHaveText('Task 1');
  await expect(el.locator('[data-tag="ans"]')).toHaveText(['a', 'b']);
  // Ctrl Z gỡ nhãn vừa chèn.
  await page.keyboard.press('Control+z');
  await expect(el.locator('[data-tag="ans"]')).toHaveCount(1);
  // Bôi đen chữ thì chữ đó thành nội dung nhãn.
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Delete');
  await page.keyboard.type('Pick');
  await page.keyboard.press('Control+a');
  await bar.getByTestId('tag-box').click();
  await expect(el.locator('[data-tag="box"]')).toHaveText('Pick');
});

test('nhãn theo màu chữ và đổi theo khi đổi màu chữ; chữ trong ô tương phản với nền ô', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [
    { id: 'o_t', name: 'T', type: 'text', text: '', x: 300, y: 300, w: 900, h: 200 },
  ]);
  const el = canvas(page).locator('[data-oid="o_t"]');
  await el.dblclick();
  await page.keyboard.type('[1]');
  const box = el.locator('[data-tag="box"]');
  const read = () =>
    box.evaluate((n) => ({
      bg: getComputedStyle(n).backgroundColor,
      ink: getComputedStyle(n.parentElement!).color,
      on: getComputedStyle(n).webkitTextFillColor,
    }));
  const before = await read();
  expect(before.bg).toBe(before.ink);
  expect(before.on).not.toBe(before.ink);
  // Đổi màu chữ bằng thanh định dạng: nền ô đổi theo màu chữ mới.
  await page.keyboard.press('Control+a');
  await page.getByTestId('text-bar').getByLabel('Màu chữ danger').click();
  const after = await read();
  expect(after.ink).not.toBe(before.ink);
  expect(after.bg).toBe(after.ink);
  expect(after.on).not.toBe(after.ink);
});

test('gõ tắt chạy cả khi chữ vào một lần (dán, bộ gõ): [3] [T4] (c)', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [
    { id: 'o_t', name: 'T', type: 'text', text: '', x: 300, y: 300, w: 900, h: 200 },
  ]);
  const el = canvas(page).locator('[data-oid="o_t"]');
  await el.dblclick();
  await page.keyboard.insertText('[3]');
  await expect(el.locator('[data-tag="box"]')).toHaveText('3');
  await page.keyboard.insertText('[T4]');
  await expect(el.locator('[data-tag="task"]')).toHaveText('Task 4');
  await page.keyboard.insertText('(c)');
  await expect(el.locator('[data-tag="ans"]')).toHaveText('c');
  // Backspace ngay sau đó trả về chữ thô.
  await page.keyboard.press('Backspace');
  await expect(el.locator('[data-tag="ans"]')).toHaveCount(0);
  await expect(el).toContainText('(c)');
});

// ---------- 0.7.32: popover trigger nhanh của Hình ----------
test('Hình: popover trigger chia vùng (Quick Trigger, + Trigger mới, gạch ngang, trigger gần nhất)', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [
    {
      id: 'o_im',
      name: 'H',
      type: 'image',
      x: 300,
      y: 300,
      w: 400,
      h: 300,
      img: { items: [{ kind: 'color' }, { kind: 'color' }] },
    },
  ]);
  await editCourse(
    page,
    `const sl = d.scenes[0].slides[0];
     for (let i = 1; i <= 4; i++) sl.triggers.push({ id: 't' + i, event: 'click', source: 'o_im', action: 'zoomObj', target: null, value: null, conds: [] });`,
  );
  await selectInTree(page, 'H');
  await qm(page).getByRole('button', { name: 'Trigger khi bấm' }).click();
  const pop = page.getByTestId('quick-pop');
  const buttons = pop.getByRole('button');
  await expect(buttons.nth(0)).toHaveText('Bấm để phóng to');
  await expect(buttons.nth(1)).toHaveText('Bấm để Hình / Chữ tiếp theo');
  await expect(buttons.nth(2)).toHaveText('+ Trigger mới (chỉnh ở Panel)');
  await expect(pop.getByRole('separator')).toHaveCount(1);
  // Tối đa 3 trigger mới nhất của Hình (4 trigger có sẵn → 3 dòng).
  await expect(buttons).toHaveCount(3 + 3);
  // Không liệt kê layer Task / "trình chiếu".
  await expect(pop.getByText('trình chiếu')).toHaveCount(0);
});

// ---------- 0.7.32: chế độ Block của Hình ----------
test('Hình: bật chế độ Block, kéo text vào khung thành con tự do; tắt chế độ thì con giữ nguyên, không nhận thêm', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [
    { id: 'o_h', name: 'H', type: 'image', x: 200, y: 200, w: 800, h: 500 },
    { id: 'o_t', name: 'T', type: 'text', text: 'chữ', x: 1300, y: 200, w: 300, h: 120 },
    { id: 'o_u', name: 'U', type: 'text', text: 'khác', x: 1300, y: 500, w: 300, h: 120 },
  ]);
  const get = async (id: string) => (await objs(page)).find((o: any) => o.id === id);
  await selectInTree(page, 'H');
  await qm(page).getByRole('button', { name: 'Chế độ Block' }).click();
  expect((await get('o_h')).config.blockMode).toBe(true);
  const center = async (name: string) => {
    const r = await rectOf(page, name);
    return toScreen(page, r.x + r.w / 2, r.y + r.h / 2);
  };
  await page.keyboard.press('Escape');
  await dragScreen(page, await center('T'), await center('H'));
  const t = await get('o_t');
  expect(t.parent).toBe('o_h');
  expect(t.free).toBe(true);
  // Con hiện trong khung Hình (nằm trong DOM của Hình) và có hàng riêng ở cây thanh bên.
  await expect(canvas(page).locator('[data-oid="o_h"] [data-oid="o_t"]')).toHaveCount(1);
  // Tắt chế độ: con giữ nguyên.
  await selectInTree(page, 'H');
  await qm(page).getByRole('button', { name: 'Chế độ Block' }).click();
  const h = await get('o_h');
  expect(h.config?.blockMode).toBeUndefined();
  expect((await get('o_t')).parent).toBe('o_h');
  // Chế độ tắt: thả thêm đối tượng khác vào khung thì không thành con.
  await page.keyboard.press('Escape');
  await dragScreen(page, await center('U'), await center('H'));
  expect((await get('o_u')).parent ?? null).toBeNull();
});

// ---------- 0.7.32: mẫu bố cục cho Block con trong Task ----------
test('Task: chọn Block con thì Panel có "Bố cục Block"; áp mẫu chỉ đổi cây bên trong Block đó', async ({
  page,
}) => {
  await openSample(page);
  await page.locator('[data-layer-row="tk3"]').click();
  await page.getByTestId('panel').locator('[data-preset="two-50"]').click();
  await confirmIn(page, 'Đổi bố cục');
  const left = (await objs(page)).find((o: any) => o.name === 'Màn trái');
  const before = (await objs(page)).length;
  await selectInTree(page, 'Màn trái');
  const preset = (id: string) =>
    page.getByTestId('panel').locator(`[data-testid="block-preset"][data-preset="${id}"]`);
  await expect(preset('one')).toHaveAttribute('aria-pressed', 'true');
  await preset('rows3').click();
  await confirmIn(page, 'Đổi bố cục');
  await expect(preset('rows3')).toHaveAttribute('aria-pressed', 'true');
  const list = await objs(page);
  expect(list).toHaveLength(before + 3);
  const rows = list.filter((o: any) => o.parent === left.id && !o.free);
  expect(rows.map((o: any) => o.name)).toEqual(['Hàng 1', 'Hàng 2', 'Hàng 3']);
  // Hai màn của Task (con của Block gốc) vẫn còn nguyên.
  const names = (await objs(page)).filter((o: any) => o.type === 'block').map((o: any) => o.name);
  expect(names).toEqual(expect.arrayContaining(['Màn trái', 'Màn phải']));
});
