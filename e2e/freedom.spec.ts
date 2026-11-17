// Phiên 19: Quiz Freedom (gắn tương tác lên đối tượng thường của layer) và hai luật kéo mới
// (Task không bắt dính; Shift khi kéo chỉ đi ngang hoặc dọc).
import { expect, test, type Page } from '@playwright/test';
import {
  addObjects,
  canvas,
  clickObject,
  confirmIn,
  createCourse,
  objByName,
  objs,
  openSample,
  rectOf,
  selectInTree,
  state,
  toScreen,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const panel = (page: Page) => page.getByTestId('panel');
const qm = (page: Page) => page.getByTestId('quick-menu');
const frame = (page: Page) => page.getByTestId('play-frame');
const run = (page: Page, id = 'o_fd') =>
  page.evaluate((x) => (window as any).__scPlay.rt.run.quiz[x], id);
const box = (name: string, x: number, y: number, extra: Record<string, unknown> = {}) => ({
  name,
  type: 'text',
  text: name,
  x,
  y,
  w: 200,
  h: 120,
  ...extra,
});
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
}
/** Kéo có giữ Shift ngay từ đầu (khóa phương). */
async function dragShift(page: Page, name: string, dx: number, dy: number) {
  const r = await rectOf(page, name);
  const from = await toScreen(page, r.x + r.w / 2, r.y + r.h / 2);
  const to = await toScreen(page, r.x + r.w / 2 + dx, r.y + r.h / 2 + dy);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.keyboard.down('Shift');
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
  await page.keyboard.up('Shift');
}
async function addFreedom(page: Page, config: Record<string, unknown>) {
  await addObjects(page, [
    { id: 'o_fd', name: 'FD', type: 'freedom', x: 1500, y: 900, w: 300, h: 70, config },
  ]);
}

test.describe('kéo trên màn thao tác', () => {
  test('Shift khi kéo: chỉ đi theo phương dịch xa hơn', async ({ page }) => {
    await createCourse(page);
    await addObjects(page, [box('A', 300, 300)]);
    await dragShift(page, 'A', 300, 70);
    expect(await objByName(page, 'A')).toMatchObject({ x: 600, y: 300 });
    await dragShift(page, 'A', 40, 200);
    expect(await objByName(page, 'A')).toMatchObject({ x: 600, y: 500 });
  });
  test('Shift + bấm không kéo vẫn thêm vào vùng chọn', async ({ page }) => {
    await createCourse(page);
    await addObjects(page, [box('A', 200, 200), box('B', 700, 200)]);
    await clickObject(page, 'A');
    await clickObject(page, 'B', { modifiers: ['Shift'] });
    expect((await state(page)).sel).toHaveLength(2);
  });
  test('layer Task: kéo đối tượng tự do không bắt dính, không vạch hướng dẫn', async ({ page }) => {
    await openSample(page);
    await page.evaluate(() => (window as any).__sc.store.gotoLayer('tk1'));
    const root = (await objs(page)).find((o: any) => !o.parent && o.type === 'block');
    // Một Block lớn trong Block gốc, hai đối tượng "Tự do trong Block" bên trong.
    await addObjects(page, [
      {
        id: 'o_big',
        name: 'Big',
        type: 'block',
        parent: root.id,
        order: 90,
        sizing: { w: 'fill', h: 'fill' },
        layout: { mode: 'flex', dir: 'column' },
        img: undefined,
      },
      box('TA', 0, 0, { parent: 'o_big', order: 0, free: true, x: 100, y: 100 }),
      box('TB', 0, 0, { parent: 'o_big', order: 1, free: true, x: 140, y: 400 }),
    ]);
    await selectInTree(page, 'TB');
    // Đưa mép trái TB gần mép trái TA (lệch 3 đơn vị): layer thường sẽ hít, Task thì không.
    const ta = await rectOf(page, 'TA');
    const tb = await rectOf(page, 'TB');
    const r = await toScreen(page, tb.x + tb.w / 2, tb.y + tb.h / 2);
    const to = await toScreen(page, tb.x - (tb.x - ta.x - 3) + tb.w / 2, tb.y + tb.h / 2);
    await page.mouse.move(r.x, r.y);
    await page.mouse.down();
    await page.mouse.move((r.x + to.x) / 2, r.y, { steps: 3 });
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await expect(page.getByTestId('snap-guide')).toHaveCount(0);
    await page.mouse.up();
    const after = await objByName(page, 'TB');
    // Không hít: lệch đúng 3 so với mép TA (bắt dính sẽ cho 0).
    const taNow = await objByName(page, 'TA');
    expect(Math.abs(after.x - taNow.x - 3)).toBeLessThanOrEqual(1);
  });
});

test.describe('Quiz Freedom: Chọn một / Chọn nhiều', () => {
  test.beforeEach(async ({ page }) => createCourse(page));

  test('Cách 2: chọn nhiều đối tượng rồi bấm Freedom ở quick menu: một câu Chọn một theo vị trí', async ({
    page,
  }) => {
    await addObjects(page, [box('Phải', 700, 200), box('Trái', 200, 210), box('Dưới', 200, 600)]);
    for (const [i, n] of ['Phải', 'Trái', 'Dưới'].entries()) await selectInTree(page, n, i > 0);
    await qm(page)
      .getByRole('button', { name: /Freedom/ })
      .first()
      .click();
    const fd = (await objs(page)).find((o: any) => o.type === 'freedom');
    expect(fd).toBeTruthy();
    const q = fd.config.questions[0];
    expect(q.kind).toBe('pickOne');
    expect(q.correct).toEqual([]);
    const name = async (r: any) => (await objs(page)).find((o: any) => o.id === r.obj).name;
    expect([await name(q.options[0]), await name(q.options[1]), await name(q.options[2])]).toEqual([
      'Trái',
      'Phải',
      'Dưới',
    ]);
    await expect(panel(page).getByTestId('freedom-panel')).toBeVisible();
  });

  test('Panel: thêm câu, chọn đáp án ở danh sách có cây nhóm, đặt đáp án đúng, nhắc trigger', async ({
    page,
  }) => {
    await addObjects(page, [
      box('A', 200, 200),
      box('M1', 600, 200, { group: 'g1', groupName: 'Cặp' }),
      box('M2', 600, 400, { group: 'g1', groupName: 'Cặp' }),
    ]);
    await addFreedom(page, { submit: 'question', questions: [] });
    await selectInTree(page, 'FD');
    await panel(page).getByTestId('freedom-add-question').selectOption('pickOne');
    const add = panel(page).getByTestId('freedom-add');
    // Cây: nhóm đứng trước các thành viên, chọn được cả nhóm hoặc từng thành viên.
    await expect(add.locator('option')).toContainText([
      '+ Đáp án',
      'A',
      '▣ Nhóm Cặp',
      '↳ M1',
      '↳ M2',
    ]);
    await add.selectOption({ label: 'A' });
    await add.selectOption({ index: 1 }); // nhóm
    await expect(panel(page).getByTestId('freedom-option')).toHaveCount(2);
    await panel(page).getByLabel('Nhóm Cặp là đáp án đúng').check();
    const fd = await objByName(page, 'FD');
    expect(fd.config.questions[0]).toMatchObject({
      options: [{ obj: expect.any(String) }, { group: 'g1' }],
      correct: [1],
    });
  });

  test('xóa đối tượng đang là đáp án: luôn hỏi, rồi gỡ khỏi câu; bỏ nhóm thì đáp án nhóm mất', async ({
    page,
  }) => {
    await addObjects(page, [
      box('A', 200, 200),
      box('M1', 600, 200, { group: 'g1' }),
      box('M2', 600, 400, { group: 'g1' }),
    ]);
    const a = await objByName(page, 'A');
    await addFreedom(page, {
      submit: 'question',
      questions: [
        { id: 'q1', kind: 'pickOne', options: [{ obj: a.id }, { group: 'g1' }], correct: [1] },
      ],
    });
    await selectInTree(page, 'A');
    await page.keyboard.press('Delete');
    await expect(page.getByRole('alertdialog')).toContainText('Đáp án của "FD" sẽ bị gỡ khỏi câu.');
    await confirmIn(page, 'Xóa');
    expect((await objByName(page, 'FD')).config.questions[0]).toMatchObject({
      options: [{ group: 'g1' }],
      correct: [0],
    });
    await selectInTree(page, 'M1');
    await page.keyboard.press('Control+Shift+G');
    expect((await objByName(page, 'FD')).config.questions[0].options).toEqual([]);
    await page.keyboard.press('Control+Z');
    expect((await objByName(page, 'FD')).config.questions[0].options).toEqual([{ group: 'g1' }]);
  });

  test('khi dạy: bấm đối tượng là chọn; Submit theo câu chấm; mở đáp án; làm lại', async ({
    page,
  }) => {
    await addObjects(page, [box('A', 200, 200), box('B', 500, 200), box('C', 800, 200)]);
    const [a, b, c] = await Promise.all(['A', 'B', 'C'].map((n) => objByName(page, n)));
    await addFreedom(page, {
      submit: 'question',
      questions: [
        {
          id: 'q1',
          kind: 'pickMany',
          tries: 1,
          options: [{ obj: a.id }, { obj: b.id }, { obj: c.id }],
          correct: [0, 2],
        },
      ],
    });
    await preview(page);
    const bar = frame(page).getByTestId('freedom-bar-q1');
    await expect(bar.getByTestId('freedom-submit')).toBeDisabled();
    await frame(page).locator(`[data-oid="${a.id}"]`).click();
    await frame(page).locator(`[data-oid="${b.id}"]`).click();
    await expect(frame(page).getByTestId('freedom-mark-sel')).toHaveCount(2);
    await bar.getByTestId('freedom-submit').click();
    expect(await run(page)).toMatchObject({ complete: true, passed: false });
    await expect(frame(page).getByTestId('freedom-mark-no')).toHaveCount(1);
    // Hết lượt: đáp án đúng chưa chọn được đánh dấu.
    await expect(frame(page).getByTestId('freedom-mark-key')).toHaveCount(1);
    await bar.getByTestId('freedom-retry').click();
    expect((await run(page)).qs.q1).toMatchObject({ done: false, resp: [] });
    await frame(page).locator(`[data-oid="${a.id}"]`).click();
    await frame(page).locator(`[data-oid="${c.id}"]`).click();
    await bar.getByTestId('freedom-submit').click();
    expect(await run(page)).toMatchObject({ complete: true, passed: true });
    await expect(bar.getByTestId('freedom-feedback')).toHaveAttribute('data-kind', 'ok');
  });

  test('Submit toàn trang: một nút ở chỗ của Freedom, chấm mọi câu, điểm là tổng', async ({
    page,
  }) => {
    await addObjects(page, [box('A', 200, 200), box('B', 500, 200), box('C', 200, 500)]);
    const [a, b, c] = await Promise.all(['A', 'B', 'C'].map((n) => objByName(page, n)));
    await addFreedom(page, {
      submit: 'page',
      questions: [
        { id: 'q1', kind: 'pickOne', options: [{ obj: a.id }, { obj: b.id }], correct: [0] },
        { id: 'q2', kind: 'pickOne', points: 2, options: [{ obj: c.id }], correct: [0] },
      ],
    });
    await preview(page);
    await frame(page).locator(`[data-oid="${a.id}"]`).click();
    await frame(page).locator(`[data-oid="${c.id}"]`).click();
    await frame(page).getByTestId('freedom-bar').getByTestId('freedom-submit').click();
    expect(await run(page)).toMatchObject({ score: 3, max: 3, complete: true });
    await expect(
      frame(page).getByTestId('freedom-bar').getByTestId('freedom-feedback'),
    ).toContainText('3/3');
  });

  test('đảo vị trí: đáp án đổi chỗ cho nhau trong câu', async ({ page }) => {
    await addObjects(page, [box('A', 200, 200), box('B', 600, 200), box('C', 1000, 200)]);
    const ids = await Promise.all(['A', 'B', 'C'].map(async (n) => (await objByName(page, n)).id));
    await addFreedom(page, {
      submit: 'question',
      questions: [
        {
          id: 'q1',
          kind: 'pickOne',
          shuffle: true,
          options: ids.map((obj) => ({ obj })),
          correct: [0],
        },
      ],
    });
    await preview(page);
    const xs = async () =>
      Promise.all(
        ids.map(async (id) => (await frame(page).locator(`[data-oid="${id}"]`).boundingBox())!.x),
      );
    const order = (await run(page)).qs.q1.order;
    // Chỗ thứ i (theo vị trí soạn) là đáp án order[i]: các đáp án đã đổi chỗ cho nhau.
    await expect
      .poll(async () => {
        const now = await xs();
        const sorted = [...now].sort((p, q) => p - q);
        return (
          order.map((id: string) => Math.round(now[ids.indexOf(id)])).join() ===
          sorted.map(Math.round).join()
        );
      })
      .toBe(true);
  });
});

test.describe('Quiz Freedom: ô trống trong Text, kiểu Điền (0.7.26)', () => {
  test.beforeEach(async ({ page }) => createCourse(page));

  test('bôi chữ trong Text rồi bấm "[ ]": thành ô trống; bấm lại trong ô thì bỏ', async ({
    page,
  }) => {
    await addObjects(page, [box('Câu', 200, 200, { w: 800, text: 'The cat says meow' })]);
    await clickObject(page, 'Câu', { double: true });
    const el = canvas(page).locator('[data-text-of]').first();
    await expect(el).toHaveAttribute('contenteditable', 'true');
    // Bôi chữ "cat".
    await el.evaluate((n) => {
      const t = n.firstChild!;
      const r = document.createRange();
      r.setStart(t, 4);
      r.setEnd(t, 7);
      const s = window.getSelection()!;
      s.removeAllRanges();
      s.addRange(r);
    });
    await page.getByTestId('text-blank').click();
    await page.keyboard.press('Escape');
    const t = await objByName(page, 'Câu');
    expect(t.text).toMatch(/^The <span data-blank="b[\w]+">cat<\/span> says meow$/);
  });

  test('Panel: thêm ô trống vào câu Điền, đáp án khác; khi dạy gõ đúng thì đúng', async ({
    page,
  }) => {
    await addObjects(page, [
      box('Câu', 200, 200, {
        w: 900,
        text: 'The <span data-blank="b1">cat</span> says <span data-blank="b2">meow</span>.',
      }),
    ]);
    await addFreedom(page, { submit: 'page', questions: [] });
    await selectInTree(page, 'FD');
    await panel(page).getByTestId('freedom-add-question').selectOption('fill');
    await panel(page).getByTestId('freedom-add-blank').selectOption({ label: 'Câu › [cat]' });
    await panel(page).getByTestId('freedom-add-blank').selectOption({ label: 'Câu › [meow]' });
    await expect(panel(page).getByTestId('freedom-blank-row')).toHaveCount(2);
    const other = panel(page).getByLabel('Đáp án khác của ô 1 (phân cách bằng |)');
    await other.fill('kitten');
    await other.press('Enter');
    expect((await objByName(page, 'Câu')).text).toContain('data-ans="kitten"');
    await preview(page);
    const inputs = frame(page).getByTestId('freedom-blank');
    await expect(inputs).toHaveCount(2);
    await inputs.nth(0).fill('Kitten');
    await inputs.nth(1).fill('meow');
    await frame(page).getByTestId('freedom-bar').getByTestId('freedom-submit').click();
    expect(await run(page)).toMatchObject({ complete: true, passed: true });
    await expect(inputs.nth(0)).toHaveAttribute('data-mark', 'ok');
  });
});

test.describe('Quiz Freedom: Ghép cặp, Sắp xếp, Phân loại (0.7.27)', () => {
  test.beforeEach(async ({ page }) => createCourse(page));
  const el = (page: Page, id: string) => frame(page).locator(`[data-oid="${id}"]`);

  test('Ghép cặp: bấm trái rồi phải vẽ đường nối; Sắp xếp: bấm lần lượt gắn số', async ({
    page,
  }) => {
    await addObjects(page, [
      box('L1', 100, 100),
      box('L2', 100, 300),
      box('R1', 600, 100),
      box('R2', 600, 300),
      box('O1', 1000, 100),
      box('O2', 1300, 100),
    ]);
    const id = async (n: string) => (await objByName(page, n)).id;
    const [l1, l2, r1, r2, o1, o2] = await Promise.all(
      ['L1', 'L2', 'R1', 'R2', 'O1', 'O2'].map(id),
    );
    await addFreedom(page, {
      submit: 'page',
      questions: [
        {
          id: 'm',
          kind: 'match',
          pairs: [
            { left: { obj: l1 }, right: { obj: r1 } },
            { left: { obj: l2 }, right: { obj: r2 } },
          ],
        },
        { id: 'o', kind: 'order', items: [{ obj: o2 }, { obj: o1 }] },
      ],
    });
    await preview(page);
    await el(page, l1).click();
    await expect(frame(page).getByTestId('freedom-mark-pick')).toHaveCount(1);
    await el(page, r1).click();
    await el(page, l2).click();
    await el(page, r2).click();
    await expect(frame(page).locator('.lfd-lines line')).toHaveCount(2);
    await el(page, o2).click();
    await el(page, o1).click();
    await expect(frame(page).locator('.lfd-num')).toHaveText(['1', '2']);
    await frame(page).getByTestId('freedom-bar').getByTestId('freedom-submit').click();
    expect(await run(page)).toMatchObject({ complete: true, passed: true, score: 2 });
  });

  test('Phân loại: kéo vật thả vào vùng (khi dạy), vật nằm lại chỗ thả; dữ liệu course không đổi', async ({
    page,
  }) => {
    await addObjects(page, [
      box('Z1', 100, 400, { w: 500, h: 400 }),
      box('Z2', 900, 400, { w: 500, h: 400 }),
      box('X', 300, 100, { w: 120, h: 80 }),
    ]);
    const [z1, z2, x] = await Promise.all(
      ['Z1', 'Z2', 'X'].map(async (n) => (await objByName(page, n)).id),
    );
    await addFreedom(page, {
      submit: 'question',
      questions: [
        {
          id: 's',
          kind: 'sort',
          zones: [{ obj: z1 }, { obj: z2 }],
          items: [{ obj: x }],
          answer: [1],
        },
      ],
    });
    const before = await objByName(page, 'X');
    await preview(page);
    const from = (await el(page, x).boundingBox())!;
    const to = (await el(page, z2).boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
    await page.mouse.up();
    expect((await run(page)).qs.s.resp).toEqual(['1']);
    await expect
      .poll(async () => {
        const n = (await el(page, x).boundingBox())!;
        return Math.abs(n.x + n.width / 2 - (to.x + to.width / 2));
      })
      .toBeLessThan(4);
    await frame(page).getByTestId('freedom-bar-s').getByTestId('freedom-submit').click();
    expect(await run(page)).toMatchObject({ complete: true, passed: true });
    await page.keyboard.press('Escape');
    expect(await objByName(page, 'X')).toMatchObject({ x: before.x, y: before.y });
  });

  test('Panel: Ghép cặp chọn vế trái rồi vế phải; Phân loại đặt vùng đúng của vật', async ({
    page,
  }) => {
    await addObjects(page, [box('A', 100, 100), box('B', 500, 100), box('V', 100, 500)]);
    await addFreedom(page, { submit: 'question', questions: [] });
    await selectInTree(page, 'FD');
    await panel(page).getByTestId('freedom-add-question').selectOption('match');
    await panel(page).getByLabel('+ Cặp: vế trái').selectOption({ label: 'A' });
    await panel(page).getByLabel('Vế phải').selectOption({ label: 'B' });
    await expect(panel(page).getByTestId('freedom-pair')).toContainText('A ↔ B');
    await panel(page).getByTestId('freedom-add-question').selectOption('sort');
    await panel(page).getByLabel('+ Vùng').selectOption({ label: 'V' });
    await panel(page).getByLabel('+ Vật kéo').selectOption({ label: 'A' });
    await panel(page).getByLabel('Vùng đúng của A').selectOption('0');
    const q = (await objByName(page, 'FD')).config.questions[1];
    expect(q).toMatchObject({ kind: 'sort', answer: [0] });
  });
});
