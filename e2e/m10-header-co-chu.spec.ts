// Mốc 10 · đợt 20–23 (0.10.22, sửa 0.10.24; docs/KE-HOACH-HEADER-CO-CHU.md, KE-HOACH-HEADER-CO-CHU-2.md): header chung của Task / Lesson plan / Take note,
// nút cỡ chữ "Aa" (A1–A4) khi dạy, phóng to Block. Course mẫu là course cũ (không header): bật bằng dữ liệu.
import { expect, test, type Page } from './fixtures';
import { canvas, editCourse, openSample } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const frame = (page: Page) => page.getByTestId('play-frame');
async function teachLesson(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
  await frame(page).locator('[data-oid="o_start"]').click();
  await expect(frame(page).getByTestId('lesson-shell')).toBeVisible();
}
const num = (page: Page, task: string) =>
  frame(page).locator(`[data-testid="lesson-num"][data-task="${task}"]`);
/** Course mẫu với bài học có header (như course mới) và thang chữ theo vai trò. */
async function newStyle(
  page: Page,
  opts: { header?: boolean; type?: boolean; light?: boolean } = {},
) {
  await openSample(page);
  await editCourse(
    page,
    `${
      opts.header === false
        ? ''
        : `d.scenes[0].slides[0].layers.find((l) => l.id === 'ly_lesson').lesson.header = true;
           for (const l of d.scenes[0].slides[0].layers.filter((l) => l.kind === 'task')) {
             const r = l.objects.find((o) => !o.parent);
             if (r) { r.y += 96; r.h -= 96; }
           }`
    }
     ${
       opts.type
         ? `d.theme.tokens.type = { base: 32 };
            const t1 = d.scenes[0].slides[0].layers.find((l) => l.id === 'tk1');
            const a = t1.objects.find((o) => o.id === 'o_t1a');
            a.style = { ...(a.style || {}), role: 'body' };`
         : ''
     }
     ${
       opts.light
         ? `const t = d.scenes[0].slides[0].layers.find((l) => l.id === 'tk1');
            t.objects = t.objects.filter((o) => !['o_t1b', 'o_t1c'].includes(o.id));
            for (const o of t.objects) if (o.parent === 'o_t1tools') { o.w = 96; o.h = 96; }`
         : ''
     }`,
  );
}
const leftOf = (page: Page, testId: string) =>
  frame(page)
    .getByTestId(testId)
    .evaluate((e) => e.getBoundingClientRect().left);

test('đợt 20: header cao 96, chỉ còn tên Task (không hộp [Task x]), Focus ở mép phải', async ({
  page,
}) => {
  await newStyle(page);
  await teachLesson(page);
  const head = frame(page).getByTestId('lesson-header');
  await expect(head).toBeVisible();
  expect(await head.evaluate((e) => parseFloat((e as HTMLElement).style.height))).toBeCloseTo(
    96,
    0,
  );
  await expect(head.getByTestId('lesson-head-tag')).toHaveCount(0);
  const name = head.getByTestId('lesson-head-name');
  await expect(name).toBeVisible();
  const n1 = await name.innerText();
  // Header không có nền riêng: trong suốt, chỉ có gạch dưới.
  expect(await head.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  // Focus là nút cuối của header.
  const last = await head.evaluate(
    (e) => [...e.querySelectorAll('button')].pop()?.getAttribute('data-testid') ?? '',
  );
  expect(last).toBe('lesson-focus');
  // Đổi Task: số trong hộp đổi theo.
  await num(page, 'tk2').click();
  await expect(name).not.toHaveText(n1);
  // Focus bật: header vẫn bấm được (không bị phủ).
  await frame(page).getByTestId('lesson-focus').click();
  await expect(frame(page).getByTestId('lesson-dim')).toBeVisible();
  await frame(page).getByTestId('lesson-focus').click();
  await expect(frame(page).getByTestId('lesson-dim')).toHaveCount(0);
});

test('0.10.25: khi soạn header cùng nền khung, có tên Task (không lớp mờ), tên theo vai trò Tiêu đề 1', async ({
  page,
}) => {
  await newStyle(page, { type: true });
  // 0.10.27: khung bài học (và header) chỉ vẽ khi đang soạn layer bài học / Task: mở Task 1 trước.
  await page.evaluate(() => (window as any).__sc.store.gotoLayer('tk1'));
  const head = canvas(page).getByTestId('lesson-header');
  await expect(head).toBeVisible();
  await expect(canvas(page).getByTestId('task-menu-zone')).toHaveCount(0);
  expect(await head.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  const name = head.getByTestId('lesson-head-name');
  await expect(name).toBeVisible();
  await expect(name).not.toHaveText(/^\s*$/);
  const fs = await name.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  const h1 = await canvas(page)
    .locator('[data-testid="lesson-shell"]')
    .evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(fs).toBeGreaterThan(h1);
});

test('đợt 20: course cũ giữ menu Task nổi, không có header', async ({ page }) => {
  await newStyle(page, { header: false });
  await teachLesson(page);
  await expect(frame(page).getByTestId('lesson-header')).toHaveCount(0);
  await expect(frame(page).getByTestId('task-menu')).toBeVisible();
});

test('đợt 20: Lesson plan và Take note dùng cùng header, không có chữ nhận diện; Focus cùng chỗ khi đổi Task ↔ Lesson plan ↔ Take note', async ({
  page,
}) => {
  await newStyle(page);
  await teachLesson(page);
  const x0 = await leftOf(page, 'lesson-focus');
  await frame(page).getByTestId('lesson-plan').click();
  await expect(frame(page).getByTestId('lesson-header')).not.toContainText('Lesson plan');
  await expect(frame(page).getByTestId('lesson-head-tag')).toHaveCount(0);
  expect(await leftOf(page, 'lesson-focus')).toBeCloseTo(x0, 0);
  await frame(page).getByTestId('lesson-note').click();
  const bar = frame(page).locator('.lt-noteed[data-head] > .lt-noteed__bar');
  await expect(bar).toBeVisible();
  await expect(bar).not.toContainText('Take note');
  await expect(bar.getByTestId('lesson-head-tag')).toHaveCount(0);
  expect(await leftOf(page, 'lesson-focus')).toBeCloseTo(x0, 0);
  // Một hàng: thanh soạn không xuống dòng.
  expect(await bar.evaluate((e) => getComputedStyle(e).flexWrap)).toBe('nowrap');
});

test('đợt 22: nút Aa: rê hoặc bấm mở viên thuốc A1–A4; chọn A3 chữ to lên; đổi Task thì về mặc định', async ({
  page,
}) => {
  await newStyle(page, { type: true, light: true });
  await teachLesson(page);
  const btn = frame(page).getByTestId('size-btn');
  await expect(btn).toBeVisible();
  await btn.hover();
  await expect(frame(page).getByTestId('size-pill')).toBeVisible();
  await expect(frame(page).locator('[data-testid="size-step"][data-level="1"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const text = frame(page).locator('.lt-slide [data-oid="o_t1a"]');
  const f0 = await text.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  // Bậc cao nhất không tràn (bậc tràn bị mờ, không bấm được).
  const steps = frame(page).locator('[data-testid="size-step"]:not([disabled])');
  expect(await steps.count()).toBeGreaterThan(1);
  await steps.last().click();
  await expect
    .poll(() => text.evaluate((e) => parseFloat(getComputedStyle(e).fontSize)))
    .toBeGreaterThan(f0);
  // Đổi Task rồi quay lại (Task "Đặt lại"): về cỡ mặc định.
  await num(page, 'tk2').click();
  await num(page, 'tk1').click();
  await expect
    .poll(() => text.evaluate((e) => parseFloat(getComputedStyle(e).fontSize)))
    .toBeCloseTo(f0, 0);
});

test('đợt 22: Task mới đo mật độ từ Gọn', async ({ page }) => {
  await newStyle(page, { type: true });
  await teachLesson(page);
  const l = frame(page).locator('.lt-layer[data-layer="tk1"]');
  await expect(l).toHaveAttribute('data-density', /compact|tight/);
});

test('đợt 23: mọi Block cấp 2 có nút phóng; khung phủ cả khung bài học; ‹ ›; ✕, Esc, bấm nền ngoài đều đóng', async ({
  page,
}) => {
  await newStyle(page);
  await teachLesson(page);
  const btns = frame(page).getByTestId('block-zoom');
  await expect(btns).toHaveCount(2);
  await expect(frame(page).locator('[data-testid="block-zoom"][data-block="o_t1l"]')).toHaveCount(
    1,
  );
  await expect(frame(page).locator('[data-testid="block-zoom"][data-block="o_t1r"]')).toHaveCount(
    1,
  );
  // Block cấp 3 (o_t1tools) không có nút.
  await expect(
    frame(page).locator('[data-testid="block-zoom"][data-block="o_t1tools"]'),
  ).toHaveCount(0);
  await frame(page).locator('[data-testid="block-zoom"][data-block="o_t1l"]').click();
  const z = frame(page).getByTestId('block-zoom-frame');
  await expect(z).toHaveAttribute('data-block', 'o_t1l');
  // Khung phóng phủ cả khung bài học (che header): nút ✕ của khung nằm ở hàng điều khiển, không có hộp Task.
  await expect(z.getByTestId('lesson-head-tag')).toHaveCount(0);
  await expect(z.getByTestId('bzoom-close')).toBeVisible();
  // Bản trên trang ẩn đi, chỉ một bản thấy được.
  await expect(frame(page).locator('.lt-slide [data-oid="o_t1l"]').first()).toHaveCSS(
    'visibility',
    'hidden',
  );
  await z.getByTestId('bzoom-next').click();
  await expect(z).toHaveAttribute('data-block', 'o_t1r');
  await page.keyboard.press('Escape');
  await expect(frame(page).getByTestId('block-zoom-frame')).toHaveCount(0);
  // ✕ của khung phóng.
  await frame(page).locator('[data-testid="block-zoom"][data-block="o_t1r"]').click();
  await expect(frame(page).getByTestId('block-zoom-frame')).toBeVisible();
  await frame(page).getByTestId('bzoom-close').click();
  await expect(frame(page).getByTestId('block-zoom-frame')).toHaveCount(0);
  await expect(frame(page).getByTestId('lesson-shell')).toBeVisible();
  // Bấm nền ngoài khung bài học thì đóng.
  await frame(page).locator('[data-testid="block-zoom"][data-block="o_t1r"]').click();
  await expect(frame(page).getByTestId('block-zoom-frame')).toBeVisible();
  await frame(page)
    .getByTestId('bzoom-dim')
    .click({ position: { x: 4, y: 4 } });
  await expect(frame(page).getByTestId('block-zoom-frame')).toHaveCount(0);
});

test('đợt 23: tắt "Cho phóng to" (config.zoom = false) thì Block không có nút', async ({
  page,
}) => {
  await newStyle(page);
  await editCourse(
    page,
    `const tk = d.scenes[0].slides[0].layers.find((l) => l.id === 'tk1');
     tk.objects.find((o) => o.id === 'o_t1r').config = { zoom: false };`,
  );
  await teachLesson(page);
  await expect(frame(page).getByTestId('block-zoom')).toHaveCount(1);
});
