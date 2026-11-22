// Mốc 10 · đợt 24–28 (0.10.27–0.10.31; docs/DE-XUAT-NANG-CHUAN-CHU.md): khoảng bậc tối thiểu, khoảng dòng tiêu đề,
// chữ chiếu xa, cuộn khi dạy. Course mẫu là course cũ: bật thang chữ bằng dữ liệu (`type`).
import { expect, test, type Page } from './fixtures';
import { editCourse, openSample } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const frame = (page: Page) => page.getByTestId('play-frame');
async function teachLesson(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
  await frame(page).locator('[data-oid="o_start"]').click();
  await expect(frame(page).getByTestId('lesson-shell')).toBeVisible();
}
const ROLES = ['aux', 'label', 'cmd', 'body', 'h3', 'h2', 'h1', 'lg'] as const;
/** Thêm một Text cho mỗi vai trò vào Block gốc của Task 1, mật độ Gọn, thang chữ mới (kèm tùy chọn). */
async function withRoles(page: Page, typeExtra = '{}', layerExtra = '') {
  await openSample(page);
  await editCourse(
    page,
    `d.theme.tokens.type = { base: 32, ...${typeExtra} };
     const l = d.scenes[0].slides[0].layers.find((x) => x.id === 'tk1');
     l.density = 'compact';
     ${layerExtra}
     const root = l.objects.find((o) => !o.parent);
     ${JSON.stringify(ROLES)}.forEach((r, i) =>
       l.objects.push({
         id: 'e24_' + r, type: 'text', name: 'Vai trò ' + r, x: 0, y: 0, w: 400, h: 60, rot: 0,
         parent: root.id, order: 100 + i, text: 'Chữ ' + r, style: { role: r },
         sizing: { w: 'fill', h: 'hug' },
       }),
     );`,
  );
}
const style = (page: Page, role: string) =>
  frame(page)
    .locator(`[data-oid="e24_${role}"]`)
    .evaluate((e) => {
      const c = getComputedStyle(e);
      const fs = parseFloat(c.fontSize);
      return { fs, weight: Number(c.fontWeight), line: parseFloat(c.lineHeight) / fs };
    });

test('đợt 24: mật độ Gọn, bậc dưới không dồn, khoảng dòng tiêu đề ≥ 1,2, độ đậm Thân 400', async ({
  page,
}) => {
  await withRoles(page);
  await teachLesson(page);
  const got = Object.fromEntries(
    await Promise.all(ROLES.map(async (r) => [r, await style(page, r)])),
  );
  for (let i = 1; i < ROLES.length; i++)
    expect(got[ROLES[i]].fs, `${ROLES[i - 1]} < ${ROLES[i]}`).toBeGreaterThan(got[ROLES[i - 1]].fs);
  // Độ đậm mặc định 400 (chưa bật "Chiếu xa").
  expect(got.body.weight).toBe(400);
  for (const r of ['lg', 'h1', 'h2', 'h3'] as const)
    expect(got[r].line, r).toBeGreaterThanOrEqual(1.2 - 0.005);
});

test('đợt 24: bật "Chiếu xa" thì Thân, Lệnh, Phụ 500', async ({ page }) => {
  await withRoles(page, '{ far: true }');
  await teachLesson(page);
  expect((await style(page, 'body')).weight).toBe(500);
  expect((await style(page, 'aux')).weight).toBe(500);
});

test('đợt 25: layer bật "Cho cuộn khi dạy" thì Block gốc cuộn dọc', async ({ page }) => {
  await withRoles(page, '{}', 'l.scroll = true;');
  await teachLesson(page);
  const root = frame(page).locator('.lt-obj--scroll').first();
  await expect(root).toBeVisible();
  expect(await root.evaluate((e) => getComputedStyle(e).overflowY)).toBe('auto');
});
