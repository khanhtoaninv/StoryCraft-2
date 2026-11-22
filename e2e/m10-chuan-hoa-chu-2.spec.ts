// Mốc 10 · đợt 17–19 · Chuẩn hóa chữ: mật độ tự động, báo tràn, chế độ 2, nút "Chuẩn hóa chữ", kiểm toàn diện
// (SPEC §7.5, §8.5; docs/KE-HOACH-CHUAN-HOA-CHU.md mục 4).
import { expect, test, type Page } from './fixtures';
import {
  addObjects,
  canvas,
  course,
  courseMenu,
  createCourse,
  editCourse,
  legacyType,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const TEST_COURSE = 'docs/vi-du/course-thu-nghiem.json';
const layerEl = (page: Page) =>
  page.evaluate(() => (window as any).__sc.store.getState().layerId as string);
const curLayer = async (page: Page) =>
  canvas(page).locator(`.lt-layer[data-layer="${await layerEl(page)}"]`);
/** Mọi Text dài trên layer hiện tại (đủ chữ để thành trang tài liệu). */
const PAGE = (body: string, n = 4) =>
  Array.from({ length: n }, (_, i) => ({
    type: 'text',
    name: `P${i}`,
    text: body,
    x: 100,
    y: 80 + i * 240,
    w: 1700,
    h: 200,
    style: { role: 'body' },
  }));

async function openFile(page: Page, path: string) {
  await page.goto('/');
  await page.getByTestId('course-file').setInputFiles(path);
  await expect(page.getByTestId('course-item')).toHaveCount(1);
  await page.getByTestId('course-item').first().getByRole('button').first().click();
  await expect(canvas(page)).toBeVisible();
}

test('đợt 17 + 22: trang nhiều chữ tự chọn mật độ (từ Gọn); chọn tay ở Panel lưu `density`, "Tự động" bỏ đi', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, PAGE('Ngắn.'));
  const l = await curLayer(page);
  // Đợt 22: mật độ tự động bắt đầu từ Gọn (0,85), không tự nâng lên Thoáng.
  await expect(l).toHaveAttribute('data-density', 'compact');
  const p0 = canvas(page).locator('[data-oid]').filter({ hasText: 'Ngắn.' }).first();
  await expect
    .poll(() => p0.evaluate((e) => parseFloat(getComputedStyle(e).fontSize)))
    .toBeCloseTo(28.04, 0);
  await page.getByTestId('layer-density').selectOption('airy');
  await expect(l).toHaveAttribute('data-density', 'airy');
  const d = await course(page);
  const ly = d.scenes[0].slides[0].layers.find((x: any) => x.base);
  expect(ly.density).toBe('airy');
  await expect
    .poll(() => p0.evaluate((e) => parseFloat(getComputedStyle(e).fontSize)))
    .toBeCloseTo(36.8, 0);
  await page.getByTestId('layer-density').selectOption('');
  await expect(l).toHaveAttribute('data-density', 'compact');
});

test('đợt 17: chữ dày hạ mật độ cho vừa; Rất gọn vẫn tràn thì báo tràn', async ({ page }) => {
  await createCourse(page);
  const long = 'Một câu khá dài để lấp đầy khung chữ của trang tài liệu này. '.repeat(6);
  await addObjects(
    page,
    PAGE(long).map((o) => ({ ...o, sizing: { w: 'fixed', h: 'fixed' } })),
  );
  const l = await curLayer(page);
  await expect(l).not.toHaveAttribute('data-density', 'airy');
  // Chữ quá nhiều: tràn cả ở Rất gọn.
  await editCourse(
    page,
    `for (const sc of d.scenes) for (const sl of sc.slides) for (const l of sl.layers) if (l.id === s.layerId) for (const o of l.objects) if (o.type === 'text') o.text = ${JSON.stringify(long.repeat(6))};`,
  );
  await expect(l).toHaveAttribute('data-density', 'tight');
  await expect(l).toHaveAttribute('data-text-over', '1');
  await expect(page.getByTestId('density-over')).toBeVisible();
  // Không ngắt giữa từ trên trang tài liệu.
  await expect(l).toHaveAttribute('data-words', 'whole');
  await expect(canvas(page).locator('.lt-text').first()).toHaveCSS('overflow-wrap', 'normal');
});

test('đợt 17: Nút anh em cùng hàng cùng một cỡ (chế độ 2)', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [
    { type: 'button', name: 'N1', text: 'Start', x: 100, y: 500, w: 360, h: 110 },
    { type: 'button', name: 'N2', text: 'Bắt đầu bài học hôm nay', x: 500, y: 500, w: 360, h: 110 },
  ]);
  const size = (n: string) =>
    canvas(page)
      .locator('[data-type="button"]')
      .filter({ hasText: n })
      .first()
      .evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(await size('Start')).toBe(await size('Bắt đầu'));
});

test('đợt 18: course cũ, "Chuẩn hóa chữ cả course" thêm thang, gán vai trò; một bước hoàn tác', async ({
  page,
}) => {
  await openFile(page, TEST_COURSE);
  expect((await course(page)).theme.tokens.type).toBeUndefined();
  await courseMenu(page, /Chuẩn hóa chữ cả course/);
  // Có chữ chỉnh cỡ tay thì hỏi; chọn "Đưa tất cả về chuẩn".
  const ask = page.getByRole('alertdialog');
  if (await ask.isVisible().catch(() => false))
    await ask.getByRole('button', { name: 'Đưa tất cả về chuẩn' }).click();
  await expect(page.getByText(/Đã chuẩn hóa \d+ chữ/)).toBeVisible();
  const c = await course(page);
  expect(c.theme.tokens.type.base).toBe(32);
  const tasks = c.scenes
    .flatMap((s: any) => s.slides)
    .flatMap((s: any) => s.layers)
    .filter((l: any) => l.kind === 'task');
  for (const t of tasks)
    for (const o of t.objects.filter((x: any) => x.type === 'text'))
      expect(o.style?.role, `${t.id} ${o.name}`).toBeTruthy();
  await page.keyboard.press('Control+z');
  expect((await course(page)).theme.tokens.type).toBeUndefined();
});

test('đợt 18: Panel layer course cũ có dòng "cỡ chữ cũ" và nút Chuẩn hóa chữ; font-size-adjust ở course mới', async ({
  page,
}) => {
  await createCourse(page);
  await expect(await curLayer(page)).toHaveCSS('font-size-adjust', '0.546');
  await legacyType(page);
  await expect(page.getByTestId('type-old-note')).toBeVisible();
  await page.getByTestId('normalize-text').first().click();
  await expect.poll(async () => (await course(page)).theme.tokens.type?.base).toBe(32);
});

/**
 * Đợt 19: kiểm toàn diện trên course thử nghiệm sau chuẩn hóa: mọi Task và layer thường, 4 cỡ khung.
 * (1) không chữ dưới sàn (24 ở khung 1080); (3) không tràn hoặc có báo tràn; (4) không ngắt giữa từ;
 * (5) Nút anh em cùng cỡ; (7) có font-size-adjust. (2) thứ bậc, (6) tương phản: kiểm đơn vị.
 */
for (const ratio of ['16:9', '4:3']) {
  test(`đợt 19: course thử nghiệm sau chuẩn hóa, khung ${ratio}: sàn, tràn, ngắt từ, anh em`, async ({
    page,
  }) => {
    await openFile(page, TEST_COURSE);
    if (ratio !== '16:9')
      await editCourse(page, `d.frame.ratio = '${ratio}'; d.frame.w = 1440; d.frame.h = 1080;`);
    await courseMenu(page, /Chuẩn hóa chữ cả course/);
    const ask = page.getByRole('alertdialog');
    if (await ask.isVisible().catch(() => false))
      await ask.getByRole('button', { name: 'Đưa tất cả về chuẩn' }).click();
    const c = await course(page);
    const u = Math.min(c.frame.w, c.frame.h) / 1080;
    const list: [string, string][] = c.scenes
      .flatMap((s: any) => s.slides)
      .flatMap((s: any) =>
        s.layers.filter((l: any) => !l.base && l.kind === 'task').map((l: any) => [s.id, l.id]),
      );
    expect(list.length).toBeGreaterThan(5);
    const bad: string[] = [];
    for (const [sid, lid] of list) {
      await page.evaluate(
        ([s, l]) => {
          const st = (window as any).__sc.store;
          st.gotoSlide(s);
          st.gotoLayer(l);
        },
        [sid, lid],
      );
      const el = canvas(page).locator(`.lt-layer[data-layer="${lid}"]`);
      await expect(el).toHaveAttribute('data-density', /airy|normal|compact|tight/);
      const r = await el.evaluate((root, unit) => {
        const out: string[] = [];
        for (const t of root.querySelectorAll<HTMLElement>('.lt-text')) {
          if (!t.innerText.trim()) continue;
          const fs = parseFloat(getComputedStyle(t).fontSize);
          if (fs < 24 * unit - 0.5) out.push(`sàn ${fs}`);
          if (t.scrollWidth > t.clientWidth + 2) out.push(`ngắt từ ${t.innerText.slice(0, 20)}`);
        }
        const btns = new Map<string, Set<string>>();
        for (const b of root.querySelectorAll<HTMLElement>('.lt-obj[data-type="button"]')) {
          const key = `${b.parentElement?.getAttribute('data-oid') ?? 'top'}:${b.style.top}:${b.style.height}`;
          if (!btns.has(key)) btns.set(key, new Set());
          btns.get(key)!.add(getComputedStyle(b).fontSize);
        }
        for (const [k, v] of btns) if (v.size > 1) out.push(`anh em ${k}`);
        const over = root.getAttribute('data-text-over') === '1';
        for (const b of root.querySelectorAll<HTMLElement>('.lt-obj[data-type="block"]'))
          if (!over && b.scrollHeight > b.clientHeight + 2) out.push('tràn không báo');
        return out;
      }, u);
      bad.push(...r.map((x) => `${lid}: ${x}`));
    }
    expect(bad).toEqual([]);
  });
}
