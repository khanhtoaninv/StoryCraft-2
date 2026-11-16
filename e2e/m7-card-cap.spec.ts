// Mốc 7 · đợt 7.7: Panel của card theo cấp (SPEC §8.5.1). Content Card › Phần; Quiz Card › Phần
// hoặc Quiz Card › Câu n › Đáp án k. Mỗi cấp một Panel riêng; breadcrumb và Esc lùi từng cấp.
import { expect, test, type Page } from '@playwright/test';
import { openSample } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

const QUIZ = { slide: 'sl1', layer: 'tk4', id: 'o_t4q' };
const CARD = { slide: 'sl2', layer: 'ly_base2', id: 'o_card' };

const panel = (page: Page) => page.getByTestId('panel');
const canvas = (page: Page) => page.getByTestId('canvas');
const crumb = (page: Page) => page.getByTestId('breadcrumb');
const sub = (page: Page) => panel(page).getByTestId('card-sub');
const ed = (page: Page) =>
  page.evaluate(() => {
    const s = (window as any).__sc.store.getState();
    return {
      sel: s.sel as string[],
      part: s.part as string | null,
      shown: s.shown,
      layerId: s.layerId,
    };
  });
const quizOf = (page: Page, id = QUIZ.id) =>
  page.evaluate(
    (id) => (window as any).__sc.store.layer.objects.find((o: any) => o.id === id).quiz,
    id,
  );
async function pick(page: Page, x: { slide: string; layer: string; id: string }) {
  await page.evaluate((x) => {
    const st = (window as any).__sc.store;
    if (st.getState().slideId !== x.slide) st.gotoSlide(x.slide);
    st.gotoLayer(x.layer);
    st.select([x.id], { scope: null, groupScope: null });
    st.ui({ part: null });
  }, x);
  await expect(panel(page).getByTestId('panel-head')).toBeVisible();
}
const sections = (page: Page) =>
  panel(page)
    .locator('.ui-section__head')
    .evaluateAll((els) =>
      els.map((e) => ({
        title: (e.textContent ?? '').trim(),
        open: e.getAttribute('aria-expanded') === 'true',
      })),
    );
const obj = (page: Page, id: string) => canvas(page).locator(`[data-oid="${id}"]`);

test.beforeEach(async ({ page }) => {
  await openSample(page);
});

test('Content Card cấp card: thứ tự mục, mục gập sẵn, không còn mục "Ảnh, video, âm thanh"', async ({
  page,
}) => {
  await pick(page, CARD);
  const secs = await sections(page);
  const titles = secs.map((s) => s.title);
  expect(titles.slice(0, 2)).toEqual(['Dạng và mẫu', 'Phần']);
  expect(titles[2]).toMatch(/^Riêng của /);
  expect(titles[3]).toBe('Kiểu');
  expect(titles).not.toContain('Ảnh, video, âm thanh');
  expect(titles.filter((t) => t.startsWith('Phần:'))).toEqual([]);
  // Kích thước nằm sau Kiểu (SPEC §8.5.1).
  expect(titles.indexOf('Kích thước và vị trí')).toBeGreaterThan(titles.indexOf('Kiểu'));
  const open = (t: string) => secs.find((s) => s.title === t)?.open;
  for (const t of ['Dạng và mẫu', 'Phần', 'Trigger', 'Thứ tự và thao tác'])
    expect(open(t)).toBe(true);
  for (const t of ['Kiểu', 'Kích thước và vị trí', 'Trạng thái', 'Hiệu ứng'])
    expect(open(t)).toBe(false);
  // Panel cấp card ngắn: không quá 2,2 màn ở khung 1280 × 720.
  const ratio = await panel(page).evaluate((e) => e.scrollHeight / e.clientHeight);
  expect(ratio).toBeLessThanOrEqual(2.2);
});

test('mục gập sẵn của card không làm gập mục cùng tên của đối tượng khác', async ({ page }) => {
  await pick(page, CARD);
  expect((await sections(page)).find((s) => s.title === 'Kích thước và vị trí')?.open).toBe(false);
  // Chọn một đối tượng khác loại ở cùng layer: mục Kích thước vẫn mở như cũ.
  const other = await page.evaluate(() => {
    const st = (window as any).__sc.store;
    st.gotoSlide('sl1');
    st.gotoLayer('ly_base1');
    const o = st.layer.objects.find((x: any) => x.type === 'image' && !x.parent);
    if (o) st.select([o.id]);
    return o?.id;
  });
  expect(other).toBeTruthy();
  expect((await sections(page)).find((s) => s.title === 'Kích thước và vị trí')?.open).toBe(true);
});

test('Content Card › Phần: bấm dòng phần → Panel riêng; breadcrumb, "← Card", Esc lùi một cấp', async ({
  page,
}) => {
  await pick(page, CARD);
  await panel(page).locator('[data-part-row="title"] .pc-part__name').click();
  expect((await ed(page)).part).toBe('title');
  await expect(sub(page)).toHaveAttribute('data-level', 'part');
  await expect(panel(page).getByTestId('sub-title')).toHaveText('Tiêu đề');
  await expect(crumb(page).locator('b[aria-current]')).toHaveText('Tiêu đề');
  await expect(crumb(page).getByRole('button', { name: 'Card ảnh' })).toBeVisible();
  // Panel phần không kèm mục nào của cả card.
  expect((await sections(page)).map((s) => s.title)).toEqual(['Nội dung']);
  await expect(panel(page).getByTestId('panel-head')).toHaveCount(0);
  // Sửa chữ của phần ngay tại Panel phần.
  await panel(page).getByLabel('Tiêu đề', { exact: true }).fill('Tiêu đề mới');
  await panel(page).getByLabel('Tiêu đề', { exact: true }).blur();
  await expect(obj(page, CARD.id).locator('[data-part="title"]').first()).toContainText(
    'Tiêu đề mới',
  );
  // Esc: Phần → Card (vẫn chọn card) → bỏ chọn.
  await page.keyboard.press('Escape');
  let st = await ed(page);
  expect(st.part).toBeNull();
  expect(st.sel).toEqual([CARD.id]);
  await expect(panel(page).getByTestId('panel-head')).toBeVisible();
  await page.keyboard.press('Escape');
  st = await ed(page);
  expect(st.sel).toEqual([]);
  // Nút "← Card" và breadcrumb cũng lùi về cấp card.
  await pick(page, CARD);
  await panel(page).locator('[data-part-row="title"] .pc-part__name').click();
  await panel(page).getByTestId('sub-back').click();
  expect((await ed(page)).part).toBeNull();
});

test('phần đang tắt chỉ có công tắc; "Hiện phần" tắt thì về cấp card; tệp ảnh nằm ở Panel phần Ảnh', async ({
  page,
}) => {
  await pick(page, CARD);
  const off = panel(page).locator('.pc-part:has([role="switch"][aria-checked="false"])').first();
  await expect(off.locator('.pc-part__name')).toBeDisabled();
  // Phần Ảnh (đang bật): Panel phần có nút tải ảnh; cấp card không còn nút tải ảnh.
  await expect(panel(page).getByTestId('card-root-img-file')).toHaveCount(0);
  await panel(page).locator('[data-part-row="img"] .pc-part__name').click();
  await expect(panel(page).getByTestId('card-img-file')).toHaveCount(1);
  // Tắt "Hiện phần": phần tắt, Panel về cấp card.
  await panel(page).getByRole('switch', { name: 'Hiện phần Ảnh' }).click();
  expect((await ed(page)).part).toBeNull();
  await expect(panel(page).getByRole('switch', { name: 'Phần Ảnh', exact: true })).toHaveAttribute(
    'aria-checked',
    'false',
  );
});

test('Quiz Card cấp card: có mục Phần, Câu, Chấm; không còn "Câu và đáp án", "Chữ của card"', async ({
  page,
}) => {
  await pick(page, QUIZ);
  const secs = await sections(page);
  const titles = secs.map((s) => s.title);
  expect(titles.slice(0, 4)).toEqual(['Dạng và mẫu', 'Phần', 'Câu', 'Chấm']);
  for (const t of ['Câu và đáp án', 'Chữ của card', 'Nội dung chung'])
    expect(titles).not.toContain(t);
  expect(secs.find((s) => s.title === 'Kiểu')?.open).toBe(false);
  // 0.7.11: Quiz Card gập sẵn thêm "Dạng và mẫu" và "Chấm"; "Phần" và "Câu" vẫn mở.
  for (const t of ['Dạng và mẫu', 'Chấm'])
    expect(secs.find((s) => s.title === t)?.open).toBe(false);
  for (const t of ['Phần', 'Câu']) expect(secs.find((s) => s.title === t)?.open).toBe(true);
  // Cấp Quiz Card không quá 2 màn ở khung 1280 × 720.
  expect(await panel(page).evaluate((e) => e.scrollHeight / e.clientHeight)).toBeLessThanOrEqual(2);
  await expect(panel(page).locator('[data-question]')).toHaveCount(
    (await quizOf(page)).questions.length,
  );
  // Cấp card không còn ô sửa câu hỏi, đáp án.
  await expect(panel(page).getByLabel('Câu hỏi', { exact: true })).toHaveCount(0);
  await expect(panel(page).getByLabel('Chữ đáp án 1')).toHaveCount(0);
});

test('Quiz Card › Câu › Đáp án: đi vào từng cấp, breadcrumb đúng, Esc lùi ba cấp', async ({
  page,
}) => {
  await pick(page, QUIZ);
  await panel(page).locator('[data-question="0"]').click();
  await expect(sub(page)).toHaveAttribute('data-level', 'question');
  await expect(panel(page).getByTestId('sub-title')).toHaveText(/^Câu 1 \/ \d+$/);
  await expect(crumb(page).locator('b[aria-current]')).toHaveText('Câu 1');
  expect((await sections(page)).map((s) => s.title)).toEqual([
    'Kiểu câu',
    'Câu hỏi',
    'Đáp án',
    'Gợi ý, giải thích, điểm',
    'Thao tác câu',
  ]);
  // Sửa chữ đáp án ngay trên dòng.
  await panel(page).getByLabel('Chữ đáp án 2').fill('Đáp án sửa');
  await panel(page).getByLabel('Chữ đáp án 2').blur();
  expect((await quizOf(page)).questions[0].options[1].text).toBe('Đáp án sửa');
  // › trên dòng đáp án → cấp Đáp án.
  await panel(page).getByRole('button', { name: 'Mở đáp án 2' }).click();
  await expect(sub(page)).toHaveAttribute('data-level', 'option');
  await expect(panel(page).getByTestId('sub-title')).toHaveText('Đáp án B');
  await expect(crumb(page).locator('b[aria-current]')).toHaveText('Đáp án B');
  await expect(crumb(page).getByRole('button', { name: 'Câu 1' })).toBeVisible();
  // Đánh dấu đúng ở cấp Đáp án.
  const opt = (await quizOf(page)).questions[0].options[1].id;
  const sw = panel(page).getByRole('switch', { name: 'Đáp án đúng' });
  if ((await sw.getAttribute('aria-checked')) !== 'true') await sw.click();
  expect((await quizOf(page)).questions[0].answer).toContain(opt);
  // Esc: Đáp án → Câu → Quiz Card → bỏ chọn.
  await page.keyboard.press('Escape');
  await expect(sub(page)).toHaveAttribute('data-level', 'question');
  await page.keyboard.press('Escape');
  expect((await ed(page)).part).toBeNull();
  expect((await ed(page)).sel).toEqual([QUIZ.id]);
  await page.keyboard.press('Escape');
  expect((await ed(page)).sel).toEqual([]);
});

test('màn thao tác theo cấp: bấm câu hỏi → Câu; bấm một đáp án → Đáp án; bấm phần chung → Phần', async ({
  page,
}) => {
  await pick(page, QUIZ);
  await obj(page, QUIZ.id).locator('[data-part="q"]').first().click();
  await expect(sub(page)).toHaveAttribute('data-level', 'question');
  await obj(page, QUIZ.id).locator('[data-opt]').nth(1).click();
  await expect(sub(page)).toHaveAttribute('data-level', 'option');
  await expect(panel(page).getByTestId('sub-title')).toHaveText('Đáp án B');
  await obj(page, QUIZ.id).locator('[data-part="chip"]').first().click();
  await expect(sub(page)).toHaveAttribute('data-level', 'part');
  await expect(panel(page).getByTestId('sub-title')).toHaveText('Nhãn');
  // Chữ của phần chung nằm ở Panel phần.
  await panel(page).getByLabel('Nhãn', { exact: true }).fill('Nhãn mới');
  await panel(page).getByLabel('Nhãn', { exact: true }).blur();
  expect((await quizOf(page)).text.chip).toBe('Nhãn mới');
});

test('danh sách Câu: thêm, nhân đôi, đổi thứ tự, xóa có hỏi; mọi bước hoàn tác được', async ({
  page,
}) => {
  await pick(page, QUIZ);
  const n0 = (await quizOf(page)).questions.length;
  await panel(page).getByTestId('add-question').click();
  expect((await quizOf(page)).questions).toHaveLength(n0 + 1);
  await expect(panel(page).locator(`[data-question="${n0}"]`)).toHaveAttribute(
    'aria-current',
    'true',
  );
  // Vào câu mới, ‹ › vẫn ở cấp Câu.
  await panel(page).locator(`[data-question="${n0}"]`).click();
  await expect(panel(page).getByTestId('sub-title')).toHaveText(`Câu ${n0 + 1} / ${n0 + 1}`);
  await panel(page).getByRole('button', { name: 'Câu trước' }).click();
  await expect(sub(page)).toHaveAttribute('data-level', 'question');
  await expect(panel(page).getByTestId('sub-title')).toHaveText(`Câu ${n0} / ${n0 + 1}`);
  // Đưa câu xuống: câu đang hiện đi theo.
  const id = (await quizOf(page)).questions[n0 - 1].id;
  await panel(page).getByRole('button', { name: 'Đưa câu xuống' }).click();
  expect((await quizOf(page)).questions[n0].id).toBe(id);
  await expect(panel(page).getByTestId('sub-title')).toHaveText(`Câu ${n0 + 1} / ${n0 + 1}`);
  // Nhân đôi.
  await panel(page).getByRole('button', { name: 'Nhân đôi câu' }).click();
  expect((await quizOf(page)).questions).toHaveLength(n0 + 2);
  // Xóa câu luôn hỏi.
  await panel(page).getByRole('button', { name: 'Xóa câu' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa' }).click();
  expect((await quizOf(page)).questions).toHaveLength(n0 + 1);
  // Hoàn tác từng bước về số câu ban đầu.
  for (let i = 0; i < 4; i++) await page.keyboard.press('Control+z');
  expect((await quizOf(page)).questions).toHaveLength(n0);
});

test('kéo một câu trong danh sách để đổi thứ tự (một bước hoàn tác)', async ({ page }) => {
  await pick(page, QUIZ);
  await panel(page).getByTestId('add-question').click();
  const before = (await quizOf(page)).questions.map((q: any) => q.id);
  const last = before.length - 1;
  await panel(page)
    .locator(`[data-question="${last}"]`)
    .dragTo(panel(page).locator('[data-question="0"]'));
  const after = (await quizOf(page)).questions.map((q: any) => q.id);
  expect(after[0]).toBe(before[last]);
  await page.keyboard.press('Control+z');
  expect((await quizOf(page)).questions.map((q: any) => q.id)).toEqual(before);
});

test('đổi Task giữ cấp Câu n nếu Quiz Card ở Task mới có câu đó; không có thì về cấp Quiz Card', async ({
  page,
}) => {
  await pick(page, QUIZ);
  // Câu 1 có ở Quiz Card của Task trước: giữ cấp Câu 1.
  await panel(page).locator('[data-question="0"]').click();
  await page.keyboard.press('Alt+ArrowUp');
  let st = await ed(page);
  expect(st.layerId).not.toBe(QUIZ.layer);
  expect(st.sel).toHaveLength(1);
  await expect(sub(page)).toHaveAttribute('data-level', 'question');
  await expect(crumb(page).locator('b[aria-current]')).toHaveText('Câu 1');
  const count = (await quizOf(page, st.sel[0])).questions.length;
  // Về Task cũ, thêm câu vượt số câu của Task trước, rồi đổi Task: về cấp Quiz Card.
  await page.keyboard.press('Alt+ArrowDown');
  await page.keyboard.press('Escape');
  for (let i = (await quizOf(page)).questions.length; i <= count; i++)
    await panel(page).getByTestId('add-question').click();
  const n = (await quizOf(page)).questions.length;
  await panel(page)
    .locator(`[data-question="${n - 1}"]`)
    .click();
  await page.keyboard.press('Alt+ArrowUp');
  st = await ed(page);
  expect(st.sel).toHaveLength(1);
  expect(st.part).toBeNull();
  await expect(sub(page)).toHaveCount(0);
});

test('Panel các cấp ngắn: cấp con không quá 1,5 màn', async ({ page }) => {
  await pick(page, QUIZ);
  const ratio = () => panel(page).evaluate((e) => e.scrollHeight / e.clientHeight);
  await panel(page).locator('[data-question="0"]').click();
  expect(await ratio()).toBeLessThanOrEqual(1.5);
  await panel(page).getByRole('button', { name: 'Mở đáp án 1' }).click();
  expect(await ratio()).toBeLessThanOrEqual(1.5);
  await pick(page, CARD);
  await panel(page).locator('[data-part-row="title"] .pc-part__name').click();
  expect(await ratio()).toBeLessThanOrEqual(1.5);
});
