// Mốc 10 đợt 4 (0.10.7; SPEC §11.6; DE-XUAT-KE-HOACH-MOC-10.md mục 10 đợt 4): Thư viện tài nguyên của course.
// Lưới ảnh / âm / video, tải lên (trùng nội dung không thêm), đổi tên, "Nơi dùng" đúng, xóa tài nguyên không dùng
// (hỏi, liệt kê), "Xóa mọi tài nguyên không dùng" (hỏi, nêu số); tài nguyên đang dùng không xóa được.
import { expect, test, type Page } from './fixtures';
import { confirmIn, course, courseMenu, createCourse, dialog, editCourse } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const lib = (page: Page) => page.getByTestId('asset-library');
const item = (page: Page, id: string) => lib(page).locator(`[data-asset="${id}"]`);
const libIds = async (page: Page) => Object.keys((await course(page)).library).sort();

/** Course có: ảnh dùng ở một Hình, ảnh và âm không dùng ở đâu. */
async function setup(page: Page) {
  await createCourse(page);
  await editCourse(
    page,
    `d.library.a_dung = { name: 'meo.png', type: 'image', src: ${JSON.stringify(PNG)} };
     d.library.a_thua = { name: 'thua.png', type: 'image', src: 'data:image/png;base64,dGh1YQ==' };
     d.library.a_am = { name: 'thua.mp3', type: 'audio', src: 'data:audio/mpeg;base64,YW0=' };
     d.scenes[0].slides[0].layers[0].objects.push({ id: 'o_meo', type: 'image', name: 'Ảnh mèo',
       x: 100, y: 100, w: 200, h: 200, img: { items: [{ src: 'asset:a_dung' }] } });`,
  );
  await courseMenu(page, 'Thư viện tài nguyên…');
  await expect(lib(page)).toBeVisible();
}

test('nơi dùng đúng; tài nguyên đang dùng không xóa được; bấm nơi dùng thì tới đối tượng', async ({
  page,
}) => {
  await setup(page);
  await expect(lib(page).getByTestId('asset-item')).toHaveCount(3);
  await expect(item(page, 'a_dung')).toContainText('Dùng ở 1 chỗ');
  await expect(item(page, 'a_thua')).toContainText('Không dùng');
  // Đang dùng: nút xóa tắt.
  await expect(item(page, 'a_dung').getByRole('button', { name: /không xóa được/ })).toBeDisabled();
  // Nơi dùng.
  await item(page, 'a_dung').getByRole('button', { name: 'Nơi dùng' }).click();
  const places = lib(page).getByRole('list', { name: 'Nơi dùng meo.png' });
  await expect(places.getByRole('listitem')).toHaveCount(1);
  await expect(places).toContainText('Slide 1 · Layer nền · Ảnh mèo');
  await places.getByRole('button').click();
  await expect(lib(page)).toHaveCount(0);
  const sel = await page.evaluate(() => (window as any).__sc.store.getState().sel);
  expect(sel).toEqual(['o_meo']);
  // Lọc theo loại.
  await courseMenu(page, 'Thư viện tài nguyên…');
  await lib(page).getByRole('tab', { name: /^Âm/ }).click();
  await expect(lib(page).getByTestId('asset-item')).toHaveCount(1);
  await expect(item(page, 'a_am')).toBeVisible();
});

// Mốc 10 đợt 9 (0.10.12, D4-05 / D4-06): xóa = đưa vào thùng rác (giữ 30 ngày, khôi phục / xóa hẳn được).
const live = async (page: Page) =>
  Object.entries((await course(page)).library)
    .filter(([, a]: [string, any]) => !a.trashed)
    .map(([id]) => id)
    .sort();
test('bỏ một tài nguyên không dùng vào thùng rác (hỏi, liệt kê), hoàn tác được; bỏ hết tài nguyên không dùng (nêu số)', async ({
  page,
}) => {
  await setup(page);
  await item(page, 'a_thua').getByRole('button', { name: 'Xóa tài nguyên thua.png' }).click();
  await expect(dialog(page)).toContainText('Đưa tài nguyên "thua.png" vào thùng rác?');
  await expect(dialog(page).getByRole('listitem')).toHaveText(['thua.png']);
  await confirmIn(page, 'Đưa vào thùng rác');
  expect(await live(page)).toEqual(['a_am', 'a_dung']);
  expect(await libIds(page)).toEqual(['a_am', 'a_dung', 'a_thua']);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+z');
  await expect.poll(() => live(page)).toEqual(['a_am', 'a_dung', 'a_thua']);

  await courseMenu(page, 'Thư viện tài nguyên…');
  await lib(page).getByRole('button', { name: 'Xóa mọi tài nguyên không dùng (2)' }).click();
  await expect(dialog(page)).toContainText('Đưa 2 tài nguyên không dùng vào thùng rác?');
  await expect(dialog(page).getByRole('listitem')).toHaveCount(2);
  await confirmIn(page, 'Đưa vào thùng rác');
  expect(await live(page)).toEqual(['a_dung']);
  await expect(
    lib(page).getByRole('button', { name: 'Xóa mọi tài nguyên không dùng (0)' }),
  ).toBeDisabled();
});

test('tải lên: thêm tệp mới, tệp trùng nội dung không thêm; đổi tên', async ({ page }) => {
  await setup(page);
  const same = Buffer.from(PNG.slice(PNG.indexOf(',') + 1), 'base64');
  await lib(page)
    .getByTestId('asset-upload')
    .setInputFiles([
      { name: 'moi.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('ID3-mới') },
      { name: 'cung-meo.png', mimeType: 'image/png', buffer: same },
    ]);
  await expect(page.locator('.ui-toasts')).toContainText('Đã thêm 1 tài nguyên.');
  await expect(page.locator('.ui-toasts')).toContainText('1 tệp trùng nội dung');
  const c = await course(page);
  const added = Object.entries<any>(c.library).find(([, a]) => a.name === 'moi.mp3');
  expect(added).toBeTruthy();
  expect(added![1]).toMatchObject({ type: 'audio', hash: expect.stringMatching(/^[0-9a-f]{64}$/) });
  expect(Object.keys(c.library)).toHaveLength(4);
  // Đổi tên.
  await item(page, 'a_dung').getByRole('button', { name: 'Đổi tên meo.png' }).click();
  await dialog(page).getByRole('textbox', { name: 'Tên' }).fill('con-meo.png');
  await confirmIn(page, 'Đổi tên');
  expect((await course(page)).library.a_dung.name).toBe('con-meo.png');
  await expect(item(page, 'a_dung')).toContainText('con-meo.png');
});
