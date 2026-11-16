// Đợt D–L 5 (docs/KE-HOACH-DOT-D-L.md, bản 0.7.18): đổi theme khi có chỉnh riêng thì hỏi (giữ / đưa tất
// cả về theme, một bước hoàn tác); nút loa một kiểu cho mọi đối tượng.
import { expect, test, type Page } from '@playwright/test';
import { confirmIn, course, dialog, editCourse, openSample } from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

const styleOf = async (page: Page, id: string) => {
  const c = await course(page);
  for (const sc of c.scenes)
    for (const sl of sc.slides)
      for (const l of sl.layers) for (const o of l.objects) if (o.id === id) return o.style ?? null;
  return undefined;
};
async function pickTheme(page: Page, name: string) {
  await page
    .getByRole('button', { name: /^Theme/ })
    .first()
    .click();
  await page.getByRole('menuitem', { name: new RegExp(name) }).click();
}
const override = (page: Page) =>
  editCourse(
    page,
    `for (const sl of d.scenes.flatMap((s) => s.slides)) for (const l of sl.layers) for (const o of l.objects)
       if (o.id === 'o_title') o.style = { ...(o.style ?? {}), fill: '#ff00ff' };`,
  );

test('1. Course không có chỉnh riêng về màu: đổi theme không hỏi', async ({ page }) => {
  await openSample(page);
  // Course mẫu có thể có chỉnh riêng sẵn: đưa cả course về theme trước.
  await editCourse(
    page,
    `for (const sl of d.scenes.flatMap((s) => s.slides)) for (const l of sl.layers) for (const o of l.objects) {
       delete o.style;
       for (const k of ['card', 'quiz']) if (o[k] && o[k].look) o[k].look = {};
     }`,
  );
  await pickTheme(page, 'Biển đêm');
  await expect(dialog(page)).toHaveCount(0);
  expect((await course(page)).theme.name).toBe('Biển đêm');
});

test('2. Có chỉnh riêng: hỏi; "Giữ chỉnh riêng" giữ màu; một Ctrl Z về theme cũ', async ({
  page,
}) => {
  await openSample(page);
  await override(page);
  await pickTheme(page, 'Biển đêm');
  await expect(dialog(page)).toContainText('đối tượng đang chỉnh riêng');
  await confirmIn(page, 'Giữ chỉnh riêng');
  expect((await course(page)).theme.name).toBe('Biển đêm');
  expect((await styleOf(page, 'o_title')).fill).toBe('#ff00ff');
  await page.getByRole('button', { name: 'Hoàn tác (Ctrl Z)' }).click();
  expect((await course(page)).theme.name).toBe('Mặc định');
});

test('3. "Đưa tất cả về theme": màu riêng mất; một Ctrl Z trả lại cả theme cũ lẫn màu riêng; "Thôi" không đổi gì', async ({
  page,
}) => {
  await openSample(page);
  await override(page);
  await pickTheme(page, 'Biển đêm');
  await dialog(page).getByRole('button', { name: 'Thôi' }).click();
  expect((await course(page)).theme.name).toBe('Mặc định');
  await pickTheme(page, 'Biển đêm');
  await dialog(page).getByRole('button', { name: 'Đưa tất cả về theme' }).click();
  expect((await course(page)).theme.name).toBe('Biển đêm');
  expect((await styleOf(page, 'o_title'))?.fill).toBeUndefined();
  await page.getByRole('button', { name: 'Hoàn tác (Ctrl Z)' }).click();
  expect((await course(page)).theme.name).toBe('Mặc định');
  expect((await styleOf(page, 'o_title')).fill).toBe('#ff00ff');
});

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
