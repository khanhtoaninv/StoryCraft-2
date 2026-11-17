// Đợt D–L 6 (docs/KE-HOACH-DOT-D-L.md, bản 0.7.19): luật tự cân chỉnh (đồng bộ cỡ chữ trong Block, bóng
// theo kích thước, viền / bóng suy từ màu nền, bảng màu từ màu chủ đạo) và mở liên kết trong app.
import { expect, test, type Page } from '@playwright/test';
import {
  addObjects,
  canvas,
  createCourse,
  editCourse,
  objByName,
  objs,
  openSample,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

const panel = (page: Page) => page.getByTestId('panel');
const frame = (page: Page) => page.getByTestId('play-frame');
const sizeOf = async (page: Page, id: string) =>
  (await objs(page)).find((o) => o.id === id)?.style?.size ?? 'M';

test('1. Block có Text cùng vai trò lệch cỡ: Panel cảnh báo; "Đồng bộ cỡ chữ" đưa về cùng cỡ, một bước hoàn tác', async ({
  page,
}) => {
  await openSample(page);
  await page.locator('[data-layer-row="tk2"]').click();
  // Ba dòng "Từ" là tiêu đề: cho một dòng lệch cỡ (XL), hai dòng còn lại L.
  await editCourse(
    page,
    `const tk = d.scenes.flatMap((s) => s.slides).flatMap((s) => s.layers).find((x) => x.id === 'tk2');
     const set = (id, size) => { const o = tk.objects.find((x) => x.id === id); o.style = { ...(o.style ?? {}), size }; };
     set('o_t2r0t', 'XL'); set('o_t2r1t', 'L'); set('o_t2r2t', 'L');
     set('o_t2r0d', 'M'); set('o_t2r1d', 'M'); set('o_t2r2d', 'S');`,
  );
  await page.locator('[data-oid-row="o_t2"]').click();
  await expect(panel(page).getByTestId('text-size-warn')).toContainText('2 Text');
  await panel(page).getByTestId('text-size-sync').click();
  for (const id of ['o_t2r0t', 'o_t2r1t', 'o_t2r2t']) expect(await sizeOf(page, id)).toBe('L');
  for (const id of ['o_t2r0d', 'o_t2r1d', 'o_t2r2d']) expect(await sizeOf(page, id)).toBe('M');
  await expect(panel(page).getByTestId('text-size-warn')).toHaveCount(0);
  await page.getByRole('button', { name: 'Hoàn tác (Ctrl Z)' }).click();
  expect(await sizeOf(page, 'o_t2r0t')).toBe('XL');
  expect(await sizeOf(page, 'o_t2r2d')).toBe('S');
});

test('2. Bóng theo kích thước: khối lớn bóng lớn hơn khối nhỏ; viền và bóng suy từ màu nền chỉnh riêng', async ({
  page,
}) => {
  await createCourse(page, 'Luật thiết kế');
  await addObjects(page, [
    { name: 'Nhỏ', x: 100, y: 100, w: 200, h: 200, style: { shadow: 'soft' } },
    { name: 'Lớn', x: 500, y: 100, w: 800, h: 800, style: { shadow: 'soft' } },
    {
      name: 'Vàng',
      x: 1400,
      y: 100,
      w: 400,
      h: 400,
      style: { fill: '#FFC233', borderW: 6, shadow: 'soft' },
    },
  ]);
  const css = async (name: string) => {
    const o = await objByName(page, name);
    return canvas(page)
      .locator(`[data-oid="${o.id}"]`)
      .evaluate((el) => {
        const all = [el as HTMLElement, ...Array.from(el.querySelectorAll<HTMLElement>('*'))];
        const withShadow = all.find((x) => getComputedStyle(x).boxShadow !== 'none');
        const withBorder = all.find((x) => parseFloat(getComputedStyle(x).borderTopWidth) > 0);
        return {
          shadow: withShadow ? getComputedStyle(withShadow).boxShadow : 'none',
          border: withBorder ? getComputedStyle(withBorder).borderTopColor : '',
        };
      });
  };
  const blur = (s: string) => Number(/(-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px/.exec(s)?.[3] ?? 0);
  const small = await css('Nhỏ');
  const big = await css('Lớn');
  expect(blur(big.shadow)).toBeGreaterThan(blur(small.shadow) * 3);
  // Viền của khối vàng không phải màu đường kẻ chung của theme: cùng sắc vàng, đậm hơn.
  const yellow = await css('Vàng');
  const [r, g, b] = (/rgb\((\d+), (\d+), (\d+)/.exec(yellow.border) ?? []).slice(1).map(Number);
  expect(r).toBeGreaterThan(b + 40);
  expect(g).toBeGreaterThan(b + 20);
  expect(r).toBeLessThan(255);
});

test('3. Liên kết trong Lesson plan khi dạy: hỏi cách mở; mở trong app phủ đúng khung, toàn màn hình, Esc lùi từng tầng', async ({
  page,
}) => {
  await openSample(page);
  await editCourse(
    page,
    `const l = d.scenes.flatMap((s) => s.slides).flatMap((s) => s.layers).find((x) => x.id === 'ly_lesson');
     l.lesson.plan = '<p>Xem <a href="https://example.com/" data-open="ask">trang mẫu</a> và <a href="https://example.org/" data-open="app">trang trong app</a></p>';`,
  );
  await page.getByRole('button', { name: 'Xem trước' }).click();
  await frame(page).getByText('Start').click();
  await frame(page).getByTestId('lesson-plan').click();
  await frame(page).getByText('trang mẫu').click();
  const menu = page.getByTestId('doc-link-menu');
  await expect(menu.getByRole('menuitem')).toHaveText(['Mở trong app', 'Mở cửa sổ mới', 'Thôi']);
  await menu.getByRole('menuitem', { name: 'Mở trong app' }).click();
  const box = page.getByTestId('doc-link-frame');
  await expect(box).toBeVisible();
  const a = (await box.boundingBox())!;
  const b = (await frame(page).getByTestId('lesson-info').boundingBox())!;
  for (const k of ['x', 'y', 'width', 'height'] as const)
    expect(Math.abs(a[k] - b[k])).toBeLessThan(2);
  await expect(box.locator('iframe')).toHaveAttribute('src', 'https://example.com/');
  await page.getByTestId('doc-link-full').click();
  const full = (await box.boundingBox())!;
  expect(full.width).toBe(1600);
  expect(full.height).toBe(900);
  await page.keyboard.press('Escape');
  await expect(box).not.toHaveAttribute('data-full', '1');
  await page.keyboard.press('Escape');
  await expect(box).toHaveCount(0);
  // Trình dạy không thoát; bài học vẫn mở.
  await expect(frame(page).getByTestId('lesson-info')).toBeVisible();
  // Liên kết đặt sẵn "trong app": mở thẳng, không hỏi.
  await frame(page).getByText('trang trong app').click();
  await expect(menu).toHaveCount(0);
  await expect(box.locator('iframe')).toHaveAttribute('src', 'https://example.org/');
});

test('4. Khi soạn: thanh nổi của liên kết có ô "Cách mở", lưu `data-open`', async ({ page }) => {
  await openSample(page);
  await editCourse(
    page,
    `const l = d.scenes.flatMap((s) => s.slides).flatMap((s) => s.layers).find((x) => x.id === 'ly_lesson');
     l.lesson.plan = '<p><a href="https://example.com/">LINKME</a></p>';`,
  );
  await page.locator('[data-layer-row="tk2"]').click();
  await page.getByTestId('info-row').filter({ hasText: 'Lesson plan' }).click();
  const stage = page.getByTestId('stage-info');
  await stage.getByText('LINKME').dblclick();
  // Bản 7: cách mở là 3 icon (cửa sổ mới / trong app / hỏi mỗi lần), mặc định cửa sổ mới.
  await stage.getByTestId('doc-link-open').getByRole('radio', { name: 'Mở: trong app' }).click();
  await page.getByTestId('breadcrumb').click({ position: { x: 2, y: 2 } });
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (
            window as unknown as {
              __sc: { store: { slide: { layers: { id: string; lesson?: { plan?: string } }[] } } };
            }
          ).__sc.store.slide.layers.find((l) => l.id === 'ly_lesson')?.lesson?.plan ?? '',
      ),
    )
    .toContain('<a href="https://example.com/" data-open="app">LINKME</a>');
});
