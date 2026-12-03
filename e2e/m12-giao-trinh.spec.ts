// Mốc 12 đợt 3: cây giáo trình chung (thay phần Giáo trình theo trường của `m11-kho.spec.ts`). Học vụ tạo
// giáo trình, thêm Unit, lesson, gắn tài nguyên Hệ thống, xếp lại, gỡ (hỏi), đặt mốc giữa kỳ; giáo viên của
// lớp được gán chỉ xem và Dạy; bài bị xóa khỏi thư viện thì lesson báo thiếu mục.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test, type Page } from './fixtures';
import { as, freshSchool, loginPage, type Fresh } from './m11Kit';
import { approvedLesson, unitOf } from './m12UiKit';

const ACADEMIC = 'hocvu@thu.local';
const uid = () => Math.random().toString(36).slice(2, 8);

// Giáo trình dùng chung ở `sys` nên mỗi lần chạy để lại một dòng; danh sách dài dần làm các ca sau chậm.
// Mỗi ca ghi tên giáo trình nó tạo và xóa sau khi xong.
const made: string[] = [];
test.afterEach(async () => {
  const names = made.splice(0);
  if (!names.length) return;
  const hv = await as(ACADEMIC);
  const all = (await hv.get('/curricula')) as { id: string; name: string }[];
  for (const c of all) if (names.includes(c.name)) await hv.del(`/curricula/${c.id}`);
  await hv.dispose();
});

/** Vận hành gán giáo trình cho lớp của trường `s` (giáo viên chỉ nhận giáo trình của lớp mình). */
async function assign(s: Fresh, curriculumId: string) {
  const qt = await as(s.admin.email);
  await qt.put(`/schools/${s.sid}/classes/${s.classId}/curricula`, {
    curricula: [{ curriculumId, isDefault: true }],
  });
  await qt.dispose();
}

/**
 * Mở giáo trình theo tên (bấm thẻ của nó) rồi chờ màn hiện đúng tên. Tài khoản Học vụ dùng chung giữa các ca
 * chạy song song nên giáo trình đang mở sẵn có thể là của ca khác: không dựa vào "vừa tạo thì đang mở".
 */
async function openByName(page: Page, name: string) {
  await expect(async () => {
    await page.getByTestId('gt-select').selectOption({ label: name }, { timeout: 2000 });
    await expect(page.getByTestId('gt-select').locator('option:checked')).toHaveText(name, {
      timeout: 2000,
    });
  }).toPass({ timeout: 20_000 });
}

test('Học vụ: tạo giáo trình, thêm Unit, lesson, tài nguyên Hệ thống, xếp lại, gỡ (hỏi), mốc giữa kỳ; giáo viên chỉ xem và Dạy', async ({
  page,
}) => {
  test.setTimeout(90_000); // ca dài (nhiều bước, hai lần đăng nhập): bộ chạy song song làm chậm
  const s = await freshSchool();
  const tag = uid();
  const c1 = await approvedLesson(s.teacher.email, `Bài một ${tag}`);
  const c2 = await approvedLesson(s.teacher.email, `Bài hai ${tag}`);
  const name = `Tiếng Anh 3 ${tag}`;
  made.push(name);
  await loginPage(page, ACADEMIC);
  await page.goto('/#/giao-trinh');
  await page.getByRole('button', { name: 'Giáo trình mới…' }).click();
  const dialog = page.getByRole('alertdialog');
  await dialog.getByRole('textbox').fill(name);
  await dialog.getByRole('button', { name: 'Tạo' }).click();
  await openByName(page, name);
  await page.getByTestId('gt-add-unit').click();
  await dialog.getByRole('button', { name: 'Thêm' }).click();
  const unit = page.getByTestId('gt-unit');
  await expect(unit).toHaveCount(1);
  // Lesson một (dấu + ở hàng Unit), Khởi tạo Bài giảng, rồi lấy hai tài nguyên từ Hệ thống.
  await page.getByTestId('gt-add-lesson-tree').click();
  await dialog.getByLabel('Tên').fill('Lesson một');
  await dialog.getByRole('button', { name: 'Thêm' }).click();
  await page.getByTestId('gt-init').click();
  await page.getByTestId('gt-tab-lecture').click();
  await page.getByTestId('gt-set-add').click();
  const picker = page.getByTestId('lesson-picker');
  await picker.getByRole('searchbox').fill(tag);
  for (const id of [c1, c2])
    await picker.locator(`[data-testid="pick-row"][data-id="${id}"] input`).check();
  await picker.getByTestId('pick-add').click();
  const items = page.getByTestId('gt-set-item');
  await expect(items).toHaveCount(2);
  // Mỗi mục có tay nắm kéo; không còn mục "Lớp đang dùng" ở trang lesson; kéo mục hai lên đầu.
  await expect(page.getByTestId('gt-grip').first()).toBeVisible();
  await expect(page.getByTestId('gt-lesson-users')).toHaveCount(0);
  await items.nth(1).dragTo(items.nth(0));
  await expect(items.first()).toContainText(`Bài hai ${tag}`);
  // Gỡ tài nguyên luôn hỏi; Thôi thì giữ.
  const drop = page.getByRole('button', { name: `Gỡ Bài một ${tag} khỏi lesson` });
  await drop.click();
  await dialog.getByRole('button', { name: 'Thôi' }).click();
  await expect(items).toHaveCount(2);
  await drop.click();
  await dialog.getByRole('button', { name: 'Gỡ' }).click();
  await expect(items).toHaveCount(1);
  // Lesson hai: đưa lên trước, rồi xóa (hỏi).
  await page.getByTestId('gt-node-unit').click();
  await page.getByTestId('gt-add-lesson').click();
  await dialog.getByLabel('Tên').fill('Lesson hai');
  await dialog.getByRole('button', { name: 'Thêm' }).click();
  await page.getByTestId('gt-node-unit').click();
  const lessons = unit.getByTestId('gt-lesson');
  await expect(lessons).toHaveCount(2);
  await unit.getByRole('button', { name: 'Đưa Lesson hai lên' }).click();
  await expect(lessons.first()).toContainText('Lesson hai');
  await unit.getByRole('button', { name: 'Xóa lesson Lesson hai' }).click();
  await dialog.getByRole('button', { name: 'Xóa' }).click();
  await expect(lessons).toHaveCount(1);
  // Mốc giữa kỳ sau Unit 1.
  await unit.getByLabel('Mốc kỳ sau Unit 1').selectOption('mid');
  await expect(unit.getByTestId('gt-milestone')).toContainText('Mốc giữa kỳ (sau Unit 1)');
  // Đã lưu lên máy chủ.
  const hv = await as(ACADEMIC);
  let cuid = '';
  await expect
    .poll(async () => {
      const cu = ((await hv.get('/curricula')) as any[]).find((x) => x.name === name);
      cuid = cu?.id ?? '';
      return [cu?.units[0]?.lessons.map((k: any) => k.items), cu?.milestones];
    })
    .toEqual([[[c2]], [{ kind: 'mid', after: expect.any(String) }]]);
  await hv.dispose();
  // Giáo viên của lớp được gán: thấy giáo trình, không có nút sửa, Dạy được.
  await assign(s, cuid);
  await page.goto('about:blank'); // dừng mọi yêu cầu còn bay của Học vụ trước khi đổi người
  await page.context().clearCookies();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/giao-trinh');
  await page.reload();
  await page.getByTestId('gt-select').selectOption({ label: name });
  await expect(page.getByTestId('gt-select').locator('option:checked')).toHaveText(name);
  await expect(page.getByText('Học vụ sửa giáo trình')).toBeVisible();
  await expect(page.getByTestId('gt-add-unit')).toHaveCount(0);
  await expect(page.getByTestId('gt-milestone')).toContainText('Mốc giữa kỳ');
  await page
    .getByTestId('gt-lesson')
    .getByRole('button', { name: 'Xem', exact: true })
    .first()
    .click();
  await expect(page.getByTestId('player')).toBeVisible();
});

test('tạo giáo trình khi danh sách còn đang tải chậm: giáo trình mới không bị mất', async ({
  page,
}) => {
  const s = await freshSchool();
  const name = `Chậm ${uid()}`;
  made.push(name);
  await loginPage(page, ACADEMIC);
  // Trả danh sách giáo trình trễ (như máy chủ chậm khi chạy song song): danh sách về sau lúc tạo xong.
  await page.route('**/api/v1/curricula', async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    const res = await route.fetch(); // chụp danh sách (chưa có giáo trình mới) rồi giữ lại giao muộn
    await new Promise((r) => setTimeout(r, 2500));
    await route.fulfill({ response: res });
  });
  await page.goto('/#/giao-trinh');
  await page.getByRole('button', { name: 'Giáo trình mới…' }).click();
  await page.getByRole('alertdialog').getByRole('textbox').fill(name);
  await page.getByRole('alertdialog').getByRole('button', { name: 'Tạo' }).click();
  await openByName(page, name);
  await page.waitForTimeout(3500); // đợi danh sách tải chậm về
  await openByName(page, name); // giáo trình mới vẫn còn trong danh sách sau khi danh sách chậm về
  void s;
});

test('bài bị xóa khỏi thư viện: lesson báo thiếu mục, không lỗi', async ({ page }) => {
  const s = await freshSchool();
  const tag = uid();
  const id = await approvedLesson(s.teacher.email, `Bài sẽ xóa ${tag}`);
  const name = `Movers ${tag}`;
  made.push(name);
  const hv = await as(ACADEMIC);
  const cu = await hv.post('/curricula', { name });
  await hv.put(`/curricula/${cu.id}`, {
    name,
    units: [unitOf('u1', [{ name: 'Lesson một', items: [id] }])],
  });
  await hv.del(`/lib/items/${id}`);
  await hv.dispose();
  await assign(s, cu.id);
  await loginPage(page, s.teacher.email);
  await page.goto('/#/giao-trinh');
  await page.getByTestId('gt-select').selectOption({ label: name });
  const lesson = page.getByTestId('gt-lesson');
  await expect(lesson.getByTestId('gt-missing')).toContainText('không còn trong thư viện');
  await expect(lesson.getByRole('button', { name: 'Xem', exact: true }).first()).toBeDisabled();
});
