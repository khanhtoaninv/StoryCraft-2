// Đợt 0.6.17 (SPEC §3, §10.4): nút Audio / Video có cỡ XS–L và nền / viền / bóng; Video không phát
// tại chỗ mà mở khung xem nhanh giữa màn hình (nền tối, ✕, Esc, toàn màn hình).
import { expect, test, type Page } from '@playwright/test';
import { addObjects, canvas, createCourse, objByName, selectInTree } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const panel = (page: Page) => page.getByTestId('panel');
const frame = (page: Page) => page.getByTestId('play-frame');
const player = (page: Page) => page.getByTestId('player');
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(player(page)).toBeVisible();
}

test('Audio: cỡ XS–L đổi quanh tâm; có Nền, Viền, Bóng; mặc định nút tròn', async ({ page }) => {
  await addObjects(page, [
    { name: 'Loa', type: 'audio', x: 500, y: 300, w: 96, h: 96, config: { src: null } },
  ]);
  await selectInTree(page, 'Loa');
  const size = panel(page).getByLabel('Cỡ nút Audio');
  await expect(size.getByRole('radio', { name: 'M' })).toHaveAttribute('aria-checked', 'true');
  await size.getByRole('radio', { name: 'L' }).click();
  expect(await objByName(page, 'Loa')).toMatchObject({ x: 484, y: 284, w: 128, h: 128 });
  await size.getByRole('radio', { name: 'XS' }).click();
  expect(await objByName(page, 'Loa')).toMatchObject({ w: 48, h: 48 });
  for (const label of ['Nền', 'Viền', 'Bóng'])
    await expect(panel(page).getByText(label, { exact: true }).first()).toBeVisible();
  // Mặc định theo theme: tròn (bo = nửa cạnh), có viền.
  const css = await canvas(page)
    .locator('.lt-center')
    .first()
    .evaluate((n) => {
      const s = getComputedStyle(n);
      return { r: s.borderTopLeftRadius, b: s.borderTopWidth };
    });
  expect(css.r).not.toBe('0px');
  expect(css.b).not.toBe('0px');
});

test('Video: nút chữ nhật có Play đỏ, cỡ XS–L theo 16:9, không còn thumbnail', async ({ page }) => {
  await addObjects(page, [
    {
      name: 'Phim',
      type: 'video',
      x: 400,
      y: 300,
      w: 288,
      h: 162,
      config: { src: 'https://example.invalid/a.mp4' },
    },
  ]);
  await selectInTree(page, 'Phim');
  await expect(panel(page).getByTestId('video-poster')).toHaveCount(0);
  await expect(panel(page).getByRole('switch', { name: 'Tự phát' })).toHaveCount(0);
  await expect(canvas(page).getByTestId('video-play')).toHaveCount(1);
  await expect(canvas(page).locator('.lt-video video, .lt-video img')).toHaveCount(0);
  await panel(page).getByLabel('Cỡ nút Video').getByRole('radio', { name: 'L' }).click();
  // 0.6.21: cỡ Video cao bằng icon (L = 128), rộng theo 16:9 (228).
  expect(await objByName(page, 'Phim')).toMatchObject({ w: 228, h: 128, x: 430, y: 317 });
  for (const label of ['Nền', 'Viền', 'Bo góc', 'Bóng'])
    await expect(panel(page).getByText(label, { exact: true }).first()).toBeVisible();
});

test('Icon, Hình cũng có Nền, Viền, Bóng (quy tắc chung)', async ({ page }) => {
  await addObjects(page, [
    { name: 'Sao', type: 'icon', x: 200, y: 200, w: 96, h: 96, config: { icon: 'star' } },
  ]);
  await selectInTree(page, 'Sao');
  for (const label of ['Nền', 'Viền', 'Bóng'])
    await expect(panel(page).getByText(label, { exact: true }).first()).toBeVisible();
});

test('khi dạy: bấm Video mở khung xem nhanh; toàn màn hình; Esc lùi từng tầng; bấm nền tối thì đóng', async ({
  page,
}) => {
  await addObjects(page, [
    {
      id: 'o_vid',
      name: 'Phim',
      type: 'video',
      x: 400,
      y: 300,
      w: 288,
      h: 162,
      config: { src: 'https://example.invalid/a.mp4' },
    },
  ]);
  await preview(page);
  await frame(page).locator('[data-oid="o_vid"]').click();
  const quick = page.getByTestId('quick-video');
  await expect(quick).toBeVisible();
  await expect(quick.locator('video')).toHaveAttribute('src', 'https://example.invalid/a.mp4');
  expect(await page.evaluate(() => (window as any).__scPlay.rt.getState().quick)).toBe('o_vid');

  await quick.getByTestId('float-full').click();
  await expect(quick).toHaveAttribute('data-full', '1');
  await page.keyboard.press('Escape');
  await expect(quick).not.toHaveAttribute('data-full', '1');
  await page.keyboard.press('Escape');
  await expect(quick).toHaveCount(0);
  // Esc chỉ đóng khung, chưa thoát Xem trước.
  await expect(player(page)).toBeVisible();

  await frame(page).locator('[data-oid="o_vid"]').click();
  await expect(quick).toBeVisible();
  await page.getByTestId('float-dim').click({ position: { x: 5, y: 5 } });
  await expect(quick).toHaveCount(0);

  await frame(page).locator('[data-oid="o_vid"]').click();
  await quick.getByTestId('float-close').click();
  await expect(quick).toHaveCount(0);
});

test('YouTube mở trong khung xem nhanh bằng trang nhúng, tự phát', async ({ page }) => {
  await addObjects(page, [
    {
      id: 'o_yt',
      name: 'YT',
      type: 'video',
      x: 400,
      y: 300,
      w: 288,
      h: 162,
      config: { src: 'https://www.youtube.com/watch?v=abc123' },
    },
  ]);
  await preview(page);
  await frame(page).locator('[data-oid="o_yt"]').click();
  await expect(page.getByTestId('quick-video').locator('iframe')).toHaveAttribute(
    'src',
    /youtube\.com\/embed\/abc123\?autoplay=1/,
  );
});
