// "Thoát" về đúng nơi đã vào (0.12.165): "Xem bài" mở đè lên Trang buổi; buổi mở từ Hôm nay là Trang buổi trong
// trang lớp, "Thoát" về lịch; "+ Tạo" trong buổi mở được Bài HTML; mở thẳng một màn xem rồi "Thoát" không văng
// khỏi app.
import { expect, test } from './fixtures';
import { freshSchool, loginPage } from './m11Kit';
import { lessonInSession } from './m12UiKit';
import { sessionsOn } from './m12Ux';

test('"Xem bài" bài App mở đè: thoát hay nút lùi đều trả đúng Trang buổi, đúng tab', async ({
  page,
}) => {
  const s = await freshSchool();
  const list = (await sessionsOn(s, [2])) as { id: string }[];
  await lessonInSession(s, list[0].id);
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}?buoi=${list[0].id}`);
  const panel = page.getByTestId('session-panel');
  await panel.getByRole('tab', { name: 'Bài giảng' }).click();
  await panel.getByTestId('item-row').getByRole('button', { name: 'Xem' }).click();
  const layer = page.getByTestId('play-layer');
  await expect(layer.getByTestId('player')).toBeVisible();
  await page.goBack();
  await expect(layer).toHaveCount(0);
  await expect(panel.getByRole('tab', { name: 'Bài giảng' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page).toHaveURL(new RegExp(`buoi=${list[0].id}`));
});

test('buổi bấm ở Hôm nay mở Trang buổi đủ nội dung; "Thoát" về Hôm nay', async ({ page }) => {
  const s = await freshSchool();
  const list = (await sessionsOn(s, [0])) as { id: string }[];
  await lessonInSession(s, list[0].id);
  await loginPage(page, s.teacher.email);
  await page.goto('/#/hom-nay');
  await page.getByTestId('week-open').first().click();
  await expect(page).toHaveURL(new RegExp(`buoi=${list[0].id}`));
  const panel = page.getByTestId('session-panel');
  await panel.getByRole('tab', { name: 'Bài giảng' }).click();
  await expect(panel.getByTestId('item-row')).toHaveCount(1);
  // "+ Tạo" của buổi: không có Bài App, Reading, Map Tour; Bài HTML mở hộp thêm.
  await panel.getByTestId('items-create').click();
  for (const k of ['course', 'reading', 'maptour'])
    await expect(page.getByTestId(`lib-create-${k}`)).toHaveCount(0);
  await page.getByTestId('lib-create-storyline').click();
  await expect(page.getByTestId('html-add')).toBeVisible();
  await page.getByTestId('html-add').getByRole('button', { name: 'Thôi' }).click();
  await expect(page.getByTestId('html-add')).toHaveCount(0);
  await panel.getByTestId('panel-exit').click();
  await expect(page).toHaveURL(/#\/hom-nay/);
});

test('mở thẳng một đường dạy từ ngoài app rồi thoát: ở lại trong app', async ({ page }) => {
  const s = await freshSchool();
  const list = (await sessionsOn(s, [2])) as { id: string }[];
  const id = await lessonInSession(s, list[0].id);
  await loginPage(page, s.teacher.email);
  await page.goto('about:blank');
  await page.goto(`/#/play/${id}`);
  await expect(page.getByTestId('player')).toBeVisible();
  await page.getByTestId('player').getByRole('button', { name: 'Thoát' }).first().click();
  await expect(page).toHaveURL(/#\/kho$/);
});
