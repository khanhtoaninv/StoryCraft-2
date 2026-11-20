// Mốc 10 đợt 8 (0.10.11; kế hoạch kiểm tay mốc 10, mục "Đề xuất: gom mẫu trùng và thêm mẫu trình bày thông
// tin", A và B): gom mẫu trùng trong Thư viện (ẩn, tìm đúng tên vẫn ra kèm lời chỉ), nhóm "Dạng trình bày" 12
// dạng ở "+ Task" và Thư viện; mỗi dạng chèn + điền theo dòng + dựng đúng số hàng; một bước hoàn tác.
import { expect, test, type Page } from './fixtures';
import { confirmIn, dialog, openSample, tool } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const panel = (page: Page) => page.getByTestId('panel');
const grid = (page: Page) => page.getByTestId('task-template-grid');
const lib = (page: Page) => page.getByTestId('template-library');
const keys = async (page: Page) =>
  (await lib(page)
    .getByTestId('lib-item')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-key')))) as string[];

const INFO = [
  'Hội thoại',
  'Bảng từ vựng',
  'Bảng ngữ pháp',
  'Sơ đồ tư duy',
  'Dòng thời gian',
  'Các bước',
  'Bài đọc có chú giải',
  'Hồ sơ nhân vật',
  'So sánh hai bên',
  'Bài mẫu có đánh dấu',
  'Phát âm',
  'Bài hát / Chant',
];

const tasks = (page: Page): Promise<any[]> =>
  page.evaluate(() => {
    const s = (window as any).__sc.store.getState();
    const sl = s.course.scenes.flatMap((x: any) => x.slides).find((x: any) => x.id === s.slideId);
    return sl.layers.filter((l: any) => l.kind === 'task');
  });

async function openGrid(page: Page) {
  await page.evaluate(() => (window as any).__sc.store.gotoLayer('ly_lesson'));
  await panel(page).getByTestId('panel-add-task').click();
}

test('"+ Task" có nhóm "Dạng trình bày" (12 dạng, đủ ảnh thu nhỏ) ngay trên "Dạng phổ thông"', async ({
  page,
}) => {
  await openSample(page);
  await openGrid(page);
  const groups = await grid(page)
    .getByRole('group')
    .evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  expect(groups.indexOf('Dạng trình bày')).toBe(groups.indexOf('Dạng phổ thông') - 1);
  const info = grid(page)
    .getByRole('group', { name: 'Dạng trình bày' })
    .getByTestId('task-template');
  await expect(info).toHaveCount(12);
  await expect(info.locator('.tpl-name')).toHaveText(INFO);
  await expect(info.locator('.tpl-thumb')).toHaveCount(12);
});

test('mỗi dạng trình bày: hộp điền (Tiêu đề…), Xong; Task có khối Nội dung, bố cục; một bước hoàn tác', async ({
  page,
}) => {
  test.setTimeout(150_000);
  await openSample(page);
  const n0 = (await tasks(page)).length;
  for (const name of INFO) {
    await openGrid(page);
    await grid(page).getByRole('menuitem', { name, exact: true }).click();
    await expect(dialog(page).getByRole('heading')).toHaveText(`Điền nội dung: ${name}`);
    await expect(dialog(page).getByRole('textbox', { name: 'Tiêu đề' })).toBeVisible();
    await confirmIn(page, 'Xong');
    await expect.poll(async () => (await tasks(page)).length, name).toBe(n0 + 1);
    const t = (await tasks(page)).at(-1);
    const roles = t.task.blocks.map((b: any) => b.role);
    expect(roles.includes('content') || roles.includes('passage'), name).toBe(true);
    expect(
      t.objects.some((o: any) => o.type === 'quizCard' || o.type === 'freequiz'),
      name,
    ).toBe(false);
    await expect(panel(page).getByRole('radiogroup', { name: 'Bố cục của Task' })).toBeVisible();
    await page.keyboard.press('Control+z');
    await expect.poll(async () => (await tasks(page)).length, name).toBe(n0);
  }
});

test('Hội thoại: nhập theo dòng thành đúng số lượt lời, xen trái / phải', async ({ page }) => {
  await openSample(page);
  await openGrid(page);
  await grid(page).getByRole('menuitem', { name: 'Hội thoại', exact: true }).click();
  await dialog(page)
    .getByRole('textbox', { name: 'Lời thoại' })
    .fill('Nam: Hi, Lan!\nLan: Hello, Nam.\nNam: How are you?');
  await confirmIn(page, 'Xong');
  const t = (await tasks(page)).at(-1);
  const box = t.objects.find((o: any) => o.name === 'Hội thoại');
  const rows = t.objects.filter((o: any) => o.parent === box.id);
  expect(rows.map((r: any) => r.layout.justify)).toEqual(['start', 'end', 'start']);
  expect(t.objects.filter((o: any) => o.name === 'Câu nói').map((o: any) => o.text)).toEqual([
    'Hi, Lan!',
    'Hello, Nam.',
    'How are you?',
  ]);
});

test('gom mẫu: Thư viện ẩn mẫu chỉ khác cách hiện; gõ đúng tên vẫn ra, kèm lời chỉ tới mẫu đại diện', async ({
  page,
}) => {
  await openSample(page);
  await tool(page, 'Quiz Card').click();
  // Tab Chọn đáp án chỉ còn mẫu đại diện.
  expect((await keys(page)).sort()).toEqual(['quiz:choice-abcd', 'quiz:choice-image']);
  const search = lib(page).getByRole('searchbox', { name: 'Tìm mẫu' });
  await search.fill('o mau 2 × 2');
  const tiles = lib(page).locator('[data-key="quiz:choice-tiles"]');
  await expect(tiles).toBeVisible();
  await expect(tiles.getByTestId('lib-moved')).toContainText('Trắc nghiệm A B C D');
  // Mẫu Task cũ: ẩn ở loại Task, tìm tên thì ra.
  await search.fill('');
  await lib(page).getByRole('tablist', { name: 'Loại' }).getByRole('tab', { name: 'Task' }).click();
  const shown = await keys(page);
  expect(shown).toContain('sys:free');
  expect(shown).not.toContain('sys:reading');
  expect(shown.filter((k) => k.startsWith('info:'))).toHaveLength(12);
  await search.fill('reading');
  await expect(
    lib(page).locator('[data-key="sys:reading"] [data-testid="lib-moved"]'),
  ).toContainText('dạng phổ thông 3–6');
});
