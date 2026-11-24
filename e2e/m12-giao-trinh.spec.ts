// Mốc 12 đợt 3: cây giáo trình chung (thay phần Giáo trình theo trường của `m11-kho.spec.ts`). Học vụ tạo
// giáo trình, thêm Unit, gắn bài đã duyệt từ thư viện chung, xếp lại, gỡ bài (hỏi), đặt mốc giữa kỳ; giáo
// viên chỉ xem và Dạy; bài bị gỡ khỏi thư viện thì lesson báo thiếu bài.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

const SAMPLE = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));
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

/** Bài của `email` đã được Học vụ duyệt vào thư viện chung (qua API). */
async function approvedCourse(email: string, id: string, title: string) {
  const c = await as(email);
  await c.put(`/lib/courses/${id}`, {
    client: 'e2e',
    course: { ...SAMPLE, id, title, status: 'draft', doneAt: null },
  });
  await c.post(`/lib/items/${id}/submit`, { client: 'e2e' });
  await c.dispose();
  const hv = await as(ACADEMIC);
  await hv.post(`/lib/items/${id}/review`, { decision: 'approve' });
  await hv.dispose();
}

/**
 * Mở giáo trình theo tên (bấm thẻ của nó) rồi chờ màn hiện đúng tên. Tài khoản Học vụ dùng chung giữa các ca
 * chạy song song nên giáo trình đang mở sẵn có thể là của ca khác: không dựa vào "vừa tạo thì đang mở".
 */
async function openByName(page: Page, name: string) {
  await expect(async () => {
    await page.getByTestId('gt-tab').filter({ hasText: name }).click({ timeout: 2000 });
    await expect(page.getByTestId('gt')).toContainText(name, { timeout: 2000 });
  }).toPass({ timeout: 20_000 });
}

test('Học vụ: tạo giáo trình, thêm Unit và bài từ thư viện chung, xếp lại, gỡ bài (hỏi), mốc giữa kỳ; giáo viên chỉ xem và Dạy', async ({
  page,
}) => {
  test.setTimeout(90_000); // ca dài (nhiều bước, hai lần đăng nhập): bộ chạy song song làm chậm
  const s = await freshSchool();
  const tag = uid();
  const c1 = `c_gt1_${tag}`;
  const c2 = `c_gt2_${tag}`;
  await approvedCourse(s.teacher.email, c1, `Bài một ${tag}`);
  await approvedCourse(s.teacher.email, c2, `Bài hai ${tag}`);
  const name = `Tiếng Anh 3 ${tag}`;
  made.push(name);
  await loginPage(page, ACADEMIC);
  await page.goto('/#/giao-trinh');
  await page.getByRole('button', { name: 'Giáo trình mới…' }).click();
  await page.getByRole('alertdialog').getByRole('textbox').fill(name);
  await page.getByRole('alertdialog').getByRole('button', { name: 'Tạo' }).click();
  await openByName(page, name);
  await page.getByRole('button', { name: 'Thêm Unit…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Thêm' }).click();
  await expect(page.getByTestId('gt-unit')).toHaveCount(1);
  const unit = page.getByTestId('gt-unit').first();
  await unit.getByLabel('Thêm bài vào Unit 1').selectOption(c1);
  await expect(unit.getByTestId('gt-lesson')).toHaveCount(1);
  await unit.getByLabel('Thêm bài vào Unit 1').selectOption(c2);
  await expect(unit.getByTestId('gt-lesson')).toHaveCount(2);
  await unit.getByRole('button', { name: `Đưa Bài hai ${tag} lên` }).click();
  await expect(unit.getByTestId('gt-lesson').first()).toContainText(`Bài hai ${tag}`);
  // Gỡ bài luôn hỏi; Thôi thì giữ.
  await unit.getByRole('button', { name: `Gỡ Bài một ${tag} khỏi Unit 1` }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Thôi' }).click();
  await expect(unit.getByTestId('gt-lesson')).toHaveCount(2);
  await unit.getByRole('button', { name: `Gỡ Bài một ${tag} khỏi Unit 1` }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Gỡ' }).click();
  await expect(unit.getByTestId('gt-lesson')).toHaveCount(1);
  // Mốc giữa kỳ sau Unit 1.
  await unit.getByLabel('Mốc kỳ sau Unit 1').selectOption('mid');
  await expect(unit.getByTestId('gt-milestone')).toContainText('Mốc giữa kỳ (sau Unit 1)');
  // Đã lưu lên máy chủ.
  const hv = await as(ACADEMIC);
  await expect
    .poll(async () => {
      const cu = ((await hv.get('/curricula')) as any[]).find((x) => x.name === name);
      return [cu?.units[0]?.lessons, cu?.milestones];
    })
    .toEqual([[c2], [{ kind: 'mid', after: expect.any(String) }]]);
  await hv.dispose();
  // Giáo viên: thấy giáo trình, không có nút sửa, Dạy được.
  await page.goto('about:blank'); // dừng mọi yêu cầu còn bay của Học vụ trước khi đổi người
  await page.context().clearCookies();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/giao-trinh');
  await page.reload();
  await page.getByTestId('gt-tab').filter({ hasText: name }).click();
  await expect(page.getByTestId('gt')).toContainText(name);
  await expect(page.getByText('Học vụ sửa giáo trình')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Thêm Unit…' })).toHaveCount(0);
  await expect(page.getByTestId('gt-milestone')).toContainText('Mốc giữa kỳ');
  await page.getByTestId('gt-lesson').getByRole('button', { name: 'Dạy' }).click();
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

test('bài bị gỡ khỏi thư viện: lesson báo thiếu bài, không lỗi', async ({ page }) => {
  const s = await freshSchool();
  const tag = uid();
  const id = `c_gt3_${tag}`;
  await approvedCourse(s.teacher.email, id, `Bài sẽ gỡ ${tag}`);
  const name = `Movers ${tag}`;
  made.push(name);
  const hv = await as(ACADEMIC);
  const cu = await hv.post('/curricula', { name });
  await hv.put(`/curricula/${cu.id}`, {
    name,
    units: [{ id: 'u1', name: 'Unit 1', lessons: [id] }],
  });
  await hv.post(`/lib/items/${id}/review`, { decision: 'unpublish', note: 'Sai ảnh' });
  await hv.dispose();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/giao-trinh');
  await page.getByTestId('gt-tab').filter({ hasText: name }).click();
  const lesson = page.getByTestId('gt-lesson');
  await expect(lesson).toContainText('Thiếu bài');
  await expect(lesson.getByTestId('gt-missing')).toBeVisible();
  await expect(lesson.getByRole('button', { name: 'Dạy' })).toBeDisabled();
});
