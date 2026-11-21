import { expect, test, type Page } from './fixtures';
import { createCourse } from './helpers';

const SIZES = [
  { name: '1280 × 720', width: 1280, height: 720 },
  { name: '1920 × 1080', width: 1920, height: 1080 },
];

async function box(page: Page, id: string) {
  const b = await page.getByTestId(id).boundingBox();
  if (!b) throw new Error(`không thấy ${id}`);
  return b;
}

for (const s of SIZES) {
  test.describe(`khung ứng dụng ở ${s.name}`, () => {
    test.use({ viewport: { width: s.width, height: s.height } });

    test('đủ 5 vùng, đúng kích thước (WIREFRAME §1)', async ({ page }) => {
      await createCourse(page);
      // Soft Mono (SPEC §9.2): các vùng là khối nổi, lề ngoài và khe 8 px, khối viền 1 px.
      const top = await box(page, 'topbar');
      expect(top.height).toBe(52);
      expect(top.width).toBe(s.width - 16);
      expect((await box(page, 'sidebar')).width).toBe(240);
      expect((await box(page, 'panel')).width).toBe(320);
      const center = await box(page, 'stage');
      expect(center.width).toBe(s.width - 16 - 16 - 240 - 320 - 2);
      await expect(page.getByTestId('toolbar')).toBeVisible();
    });

    test('không tràn trang, mọi vùng nằm trong cửa sổ', async ({ page }) => {
      await createCourse(page);
      const o = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
        sh: document.documentElement.scrollHeight,
        ch: document.documentElement.clientHeight,
      }));
      expect(o.sw).toBeLessThanOrEqual(o.cw);
      expect(o.sh).toBeLessThanOrEqual(o.ch);
      for (const id of ['topbar', 'sidebar', 'toolbar', 'stage', 'panel']) {
        const b = await box(page, id);
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.y).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width).toBeLessThanOrEqual(s.width);
        expect(b.y + b.height).toBeLessThanOrEqual(s.height);
      }
    });

    test('khung slide 16:9 nằm gọn trong màn thao tác', async ({ page }) => {
      await createCourse(page);
      const stage = await box(page, 'stage');
      const frame = await box(page, 'stage-frame');
      expect(frame.width / frame.height).toBeCloseTo(16 / 9, 1);
      expect(frame.x).toBeGreaterThanOrEqual(stage.x);
      expect(frame.y).toBeGreaterThanOrEqual(stage.y);
      expect(frame.x + frame.width).toBeLessThanOrEqual(stage.x + stage.width + 0.5);
      expect(frame.y + frame.height).toBeLessThanOrEqual(stage.y + stage.height + 0.5);
    });
  });
}

test.describe('sáng / tối', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  const cssVar = (page: Page, name: string) =>
    page.evaluate(
      (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(),
      name,
    );

  test('theo hệ thống lúc mở lần đầu', async ({ browser }) => {
    for (const scheme of ['light', 'dark'] as const) {
      const ctx = await browser.newContext({ colorScheme: scheme });
      const page = await ctx.newPage();
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-ui-theme', scheme);
      await ctx.close();
    }
  });

  test('đổi tay được, token và màu hiển thị đổi, được nhớ sau khi tải lại', async ({ browser }) => {
    const ctx = await browser.newContext({ colorScheme: 'light' });
    const page = await ctx.newPage();
    await createCourse(page);
    const lightBg = await cssVar(page, '--ui-bg');
    const lightPixel = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await page.getByTestId('theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-ui-theme', 'dark');
    expect(await cssVar(page, '--ui-bg')).not.toBe(lightBg);
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).not.toBe(
      lightPixel,
    );
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-ui-theme', 'dark');
    await ctx.close();
  });
});

test.describe('thanh bên và Panel', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('thu / mở được và nhớ trạng thái', async ({ page }) => {
    await createCourse(page);
    await page.getByRole('button', { name: 'Thu thanh bên' }).click();
    await expect(page.getByTestId('sidebar')).toHaveCount(0);
    await page.getByRole('button', { name: 'Thu Panel' }).click();
    await expect(page.getByTestId('panel')).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId('sidebar')).toHaveCount(0);
    await page.getByRole('button', { name: 'Mở thanh bên' }).click();
    await expect(page.getByTestId('sidebar')).toBeVisible();
  });

  test('kéo đổi độ rộng và nhớ sau khi tải lại', async ({ page }) => {
    await createCourse(page);
    const h = page.getByRole('separator', { name: 'Đổi độ rộng thanh bên' });
    const hb = (await h.boundingBox())!;
    await page.mouse.move(hb.x + hb.width / 2, hb.y + 100);
    await page.mouse.down();
    await page.mouse.move(hb.x + hb.width / 2 + 80, hb.y + 100, { steps: 5 });
    await page.mouse.up();
    expect((await box(page, 'sidebar')).width).toBe(320);
    await page.reload();
    expect((await box(page, 'sidebar')).width).toBe(320);
  });

  test('đổi độ rộng bằng bàn phím và có giới hạn', async ({ page }) => {
    await createCourse(page);
    const h = page.getByRole('separator', { name: 'Đổi độ rộng Panel' });
    await h.focus();
    await page.keyboard.press('ArrowLeft');
    expect((await box(page, 'panel')).width).toBe(330);
    for (let i = 0; i < 10; i++) await page.keyboard.press('Shift+ArrowLeft');
    expect((await box(page, 'panel')).width).toBe(480);
  });

  test('nút chỉ có icon đều có nhãn', async ({ page }) => {
    await createCourse(page);
    const btns = page.locator('button');
    const n = await btns.count();
    for (let i = 0; i < n; i++) {
      const b = btns.nth(i);
      const name = ((await b.getAttribute('aria-label')) ?? (await b.innerText())).trim();
      expect(name.length, `nút #${i}`).toBeGreaterThan(0);
    }
  });
});
