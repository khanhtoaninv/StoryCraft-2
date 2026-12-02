// 0.12.153: giáo trình chỉ đến Unit; nội dung thêm được ở cấp Unit hoặc lesson (SPEC §11.5, đề nghị sửa).
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { approvedLesson } from './m12UiKit';

const ACADEMIC = 'hocvu@thu.local';
const uid = () => Math.random().toString(36).slice(2, 8);

test('Unit không có lesson: thêm nội dung ở cấp Unit; Unit có lesson vẫn có nội dung riêng', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const s = await freshSchool();
  const tag = uid();
  const c1 = await approvedLesson(s.teacher.email, `Bài Unit ${tag}`);
  const c2 = await approvedLesson(s.teacher.email, `Bài chung ${tag}`);
  const name = `Chỉ Unit ${tag}`;
  const hv = await as(ACADEMIC);
  const cu = await hv.post('/curricula', { name });
  try {
    await loginPage(page, ACADEMIC);
    await page.goto(`/#/giao-trinh?gt=${cu.id}`);
    await page.getByTestId('gt-select').selectOption({ label: name });
    const dialog = page.getByRole('alertdialog');
    await page.getByTestId('gt-add-unit').click();
    await dialog.getByRole('button', { name: 'Thêm' }).click();
    const unit = page.getByTestId('gt-unit');
    await expect(unit).toHaveCount(1);
    // Unit chưa có lesson: khối Bài giảng nằm ngay trên, thêm nội dung được.
    await page.getByTestId('gt-unit-set-add').click();
    const picker = page.getByTestId('lesson-picker');
    await picker.getByRole('searchbox').fill(tag);
    await picker.locator(`[data-testid="pick-row"][data-id="${c1}"] input`).check();
    await picker.getByTestId('pick-add').click();
    await expect(page.getByTestId('gt-unit-set-item')).toHaveCount(1);
    // Thêm lesson cho Unit rồi thêm nội dung ở lesson: Unit giữ cả hai cấp.
    await page.getByTestId('gt-add-lesson').click();
    await dialog.getByLabel('Tên').fill('Lesson một');
    await dialog.getByRole('button', { name: 'Thêm' }).click();
    await page.getByTestId('gt-set-add').click();
    await picker.getByRole('searchbox').fill(tag);
    await picker.locator(`[data-testid="pick-row"][data-id="${c2}"] input`).check();
    await picker.getByTestId('pick-add').click();
    await expect(page.getByTestId('gt-set-item')).toHaveCount(1);
    await expect
      .poll(async () => {
        const got = ((await hv.get('/curricula')) as any[]).find((x) => x.id === cu.id);
        return [got?.units[0]?.items, got?.units[0]?.lessons[0]?.items];
      })
      .toEqual([[c1], [c2]]);
    // Cây: Unit có huy hiệu số mục riêng.
    await expect(page.getByTestId('gt-node-own')).toHaveText('1');
  } finally {
    await hv.del(`/curricula/${cu.id}`);
    await hv.dispose();
  }
});
