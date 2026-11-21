// Soft Mono (SPEC §9 bản 2.3, skill storycraft-soft-mono): khối nổi, nút chính đen / trắng,
// một màu nhấn cho thao tác, tiêu đề mục viết thường, chữ ≥ 12 px. Kiểm ở cả sáng và tối.
import { expect, test, type Page } from './fixtures';
import { addObjects, clickObject, createCourse } from './helpers';

const LIGHT = {
  primary: 'rgb(24, 24, 27)',
  onPrimary: 'rgb(255, 255, 255)',
  accent: 'rgb(11, 140, 233)',
};
const DARK = {
  primary: 'rgb(250, 250, 250)',
  onPrimary: 'rgb(24, 24, 27)',
  accent: 'rgb(59, 173, 255)',
};

const style = (page: Page, sel: string, prop: string) =>
  page
    .locator(sel)
    .first()
    .evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

for (const [mode, c] of [
  ['light', LIGHT],
  ['dark', DARK],
] as const) {
  test.describe(`Soft Mono (${mode})`, () => {
    test.use({ viewport: { width: 1280, height: 720 }, colorScheme: mode });

    test('khối nổi bo 14, khe 8 px, thanh trên 52 px', async ({ page }) => {
      await createCourse(page);
      await expect(page.locator('html')).toHaveAttribute('data-ui-theme', mode);
      const box = async (id: string) => (await page.getByTestId(id).boundingBox())!;
      const top = await box('topbar');
      const side = await box('sidebar');
      const panel = await box('panel');
      expect(top.x).toBe(8);
      expect(top.y).toBe(8);
      expect(top.height).toBe(52);
      expect(side.y - (top.y + top.height)).toBe(8);
      expect(side.x).toBe(8);
      expect(1280 - (panel.x + panel.width)).toBe(8);
      for (const sel of ['.topbar', '.sidebar', '.panel', '.center']) {
        expect(await style(page, sel, 'border-top-left-radius'), sel).toBe('14px');
      }
    });

    test('nút chính đen / trắng, bo viên thuốc; mỗi vùng nhiều nhất một nút chính', async ({
      page,
    }) => {
      await createCourse(page);
      const btn = '[data-testid="topbar"] .ui-btn--primary';
      expect(await style(page, btn, 'background-color')).toBe(c.primary);
      expect(await style(page, btn, 'color')).toBe(c.onPrimary);
      expect(parseFloat(await style(page, btn, 'border-top-left-radius'))).toBeGreaterThan(100);
      for (const id of ['topbar', 'sidebar', 'toolbar', 'panel']) {
        expect(
          await page.getByTestId(id).locator('.ui-btn--primary').count(),
          id,
        ).toBeLessThanOrEqual(1);
      }
    });

    test('Tab hiện vòng tiêu điểm màu nhấn', async ({ page }) => {
      await createCourse(page);
      await page.getByTestId('topbar').getByRole('button').first().focus();
      await page.keyboard.press('Tab');
      const ring = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        const s = getComputedStyle(el);
        return { style: s.outlineStyle, color: s.outlineColor, w: s.outlineWidth };
      });
      expect(ring.style).toBe('solid');
      expect(ring.w).toBe('2px');
      expect(ring.color).toBe(c.accent);
    });

    test('khung chọn trên canvas: viền nhấn 2 px kèm viền sáng', async ({ page }) => {
      await createCourse(page);
      await addObjects(page, [{ name: 'Ô thử', x: 200, y: 150, w: 200, h: 120 }]);
      await clickObject(page, 'Ô thử');
      const sel = page.locator('.ov-sel').first();
      await expect(sel).toBeVisible();
      const s = await sel.evaluate((el) => {
        const st = getComputedStyle(el);
        return { color: st.borderTopColor, shadow: st.boxShadow };
      });
      expect(s.color).toBe(c.accent);
      expect(s.shadow).toContain('rgb(255, 255, 255)');
    });

    test('tiêu đề mục viết thường, không chữ dưới 12 px trong khung app', async ({ page }) => {
      await createCourse(page);
      const bad = await page.evaluate(() => {
        const out: string[] = [];
        for (const sel of ['.topbar', '.sidebar', '.toolbar', '.panel', '.trashbar']) {
          document.querySelectorAll(`${sel} *`).forEach((el) => {
            const s = getComputedStyle(el);
            if (!(el as HTMLElement).innerText?.trim()) return;
            if (el.closest('.lt-frame, [data-lecture]')) return; // ảnh thu nhỏ bài giảng
            if (parseFloat(s.fontSize) < 12) out.push(`${sel}: ${el.className} ${s.fontSize}`);
            if (s.textTransform === 'uppercase') out.push(`${sel}: ${el.className} chữ hoa`);
          });
        }
        return out;
      });
      expect(bad).toEqual([]);
    });
  });
}
