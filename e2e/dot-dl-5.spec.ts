// Đợt D–L 5 (docs/KE-HOACH-DOT-D-L.md, bản 0.7.18): nút loa một kiểu cho mọi đối tượng. Ca đổi theme trong
// trình soạn đã bỏ (một theme chung do Admin chọn, SPEC §7.6).
import { expect, test } from './fixtures';
import { editCourse, openSample } from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

test('4. Nút loa: mọi nút trên slide cùng màu nền và viền, dù đối tượng có nền khác nhau', async ({
  page,
}) => {
  await openSample(page);
  // Gắn âm cho ba Hình có nền khác nhau trong Task "Words" (xanh, vàng, xanh).
  await editCourse(
    page,
    `const lib = Object.keys(d.library).find((k) => d.library[k].type === 'audio');
     const tk = d.scenes.flatMap((s) => s.slides).flatMap((s) => s.layers).find((x) => x.id === 'tk2');
     for (const o of tk.objects) if (o.type === 'image') o.audios = ['asset:' + lib];`,
  );
  await page.locator('[data-layer-row="tk2"]').click();
  const badges = page.getByTestId('canvas').locator('[data-badge="audio"]');
  await expect(badges).toHaveCount(3);
  const looks = await badges.evaluateAll((els) =>
    els.map((e) => {
      const el = (e.querySelector('button') ?? e) as HTMLElement;
      const cs = getComputedStyle(el);
      return `${cs.backgroundColor}|${cs.borderTopColor}`;
    }),
  );
  expect(new Set(looks).size).toBe(1);
});
