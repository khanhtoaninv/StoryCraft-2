// Mốc 10 đợt 6 (0.10.9; kế hoạch mốc 10 mục 5.2–5.3): khối và bố cục khôi phục được của Task. A → B → A dữ
// liệu y hệt; đổi bố cục thiếu chỗ, sửa chữ, quay lại: ảnh còn, chữ đã sửa; đổi bố cục là một bước hoàn tác;
// cỡ ảnh, chú thích; Task tự do không có ô đổi bố cục.
import { expect, test, type Page } from './fixtures';
import { objs, openSample, state } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const panel = (page: Page) => page.getByTestId('panel');
const layoutPick = (page: Page) => panel(page).getByRole('radiogroup', { name: 'Bố cục của Task' });
const byId = (list: any[]) => [...list].sort((a, b) => a.id.localeCompare(b.id));
const taskData = (page: Page) =>
  page.evaluate(() => {
    const s = (window as any).__sc.store.getState();
    const sl = s.course.scenes.flatMap((x: any) => x.slides).find((x: any) => x.id === s.slideId);
    return sl.layers.find((l: any) => l.id === s.layerId).task;
  });
const named = async (page: Page, name: string) => (await objs(page)).find((o) => o.name === name);

/** Course mẫu, bài học slide 1, thêm Task "Ảnh + câu hỏi". */
async function addPictureTask(page: Page) {
  await openSample(page);
  await page.evaluate(() => (window as any).__sc.store.gotoLayer('ly_lesson'));
  await panel(page).getByTestId('panel-add-task').click();
  await page.getByRole('menuitem', { name: 'Ảnh + câu hỏi', exact: true }).click();
  await expect(layoutPick(page)).toBeVisible();
}

test('Task "Ảnh + câu hỏi" có khối; A → B → A dữ liệu y hệt; mỗi lần đổi một bước hoàn tác', async ({
  page,
}) => {
  await addPictureTask(page);
  expect((await taskData(page)).blocks.map((b: any) => b.role)).toEqual([
    'title',
    'image',
    'prompt',
    'questions',
    'extra',
  ]);
  await expect(layoutPick(page).getByRole('radio', { name: 'Ảnh trái' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  const before = byId(await objs(page));
  await layoutPick(page).getByRole('radio', { name: 'Ảnh trên' }).click();
  expect((await taskData(page)).layout.active).toBe('top');
  expect(byId(await objs(page))).not.toEqual(before);
  await layoutPick(page).getByRole('radio', { name: 'Ảnh trái' }).click();
  expect(byId(await objs(page))).toEqual(before);
  // Hoàn tác một bước: về Ảnh trên.
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await taskData(page)).layout.active).toBe('top');
  await page.keyboard.press('Control+y');
  await expect.poll(async () => (await taskData(page)).layout.active).toBe('left');
});

test('bố cục thiếu chỗ: ảnh ẩn (không xóa), Panel báo; sửa chữ, quay lại: ảnh còn, chữ đã sửa', async ({
  page,
}) => {
  await addPictureTask(page);
  await layoutPick(page).getByRole('radio', { name: 'Không ảnh' }).click();
  expect(await named(page, 'Ảnh')).toMatchObject({ hidden: true });
  await expect(panel(page).getByTestId('hidden-blocks')).toContainText(
    '1 khối đang ẩn ở bố cục này: Ảnh toàn bài',
  );
  const prompt = await named(page, 'Đề');
  await page.evaluate((id) => {
    const st = (window as any).__sc.store;
    st.edit('Sửa chữ', (d: any) => {
      for (const sc of d.scenes)
        for (const sl of sc.slides)
          for (const l of sl.layers) for (const o of l.objects) if (o.id === id) o.text = 'Đề mới';
    });
  }, prompt.id);
  await layoutPick(page).getByRole('radio', { name: 'Ảnh trái' }).click();
  expect(await named(page, 'Ảnh')).toMatchObject({ hidden: false });
  expect((await named(page, 'Đề')).text).toBe('Đề mới');
  await expect(panel(page).getByTestId('hidden-blocks')).toHaveText('Mọi khối đều đang hiện.');
});

test('cỡ ảnh lưu riêng theo bố cục; chú thích ảnh bật / tắt không xóa', async ({ page }) => {
  await addPictureTask(page);
  const size = panel(page).getByRole('radiogroup', { name: 'Cỡ ảnh toàn bài' });
  await size.getByRole('radio', { name: 'Lớn' }).click();
  await layoutPick(page).getByRole('radio', { name: 'Ảnh phải' }).click();
  await expect(size.getByRole('radio', { name: 'Vừa' })).toHaveAttribute('aria-checked', 'true');
  await layoutPick(page).getByRole('radio', { name: 'Ảnh trái' }).click();
  await expect(size.getByRole('radio', { name: 'Lớn' })).toHaveAttribute('aria-checked', 'true');

  const cap = panel(page).getByRole('switch', { name: 'Chú thích ảnh' });
  await cap.click();
  expect(await named(page, 'Chú thích')).toMatchObject({ text: 'Chú thích ảnh', hidden: false });
  await cap.click();
  expect(await named(page, 'Chú thích')).toMatchObject({ hidden: true });
});

test('Task tự do không có ô đổi bố cục (T9)', async ({ page }) => {
  await openSample(page);
  await page.evaluate(() => (window as any).__sc.store.gotoLayer('tk1'));
  expect((await state(page)).layerId).toBe('tk1');
  await expect(panel(page).getByRole('group', { name: 'Mẫu bố cục' })).toBeVisible();
  await expect(layoutPick(page)).toHaveCount(0);
});
