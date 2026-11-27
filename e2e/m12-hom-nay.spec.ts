// Mốc 12 đợt 7: màn Hôm nay và lịch tuần; trang đầu theo vai (SPEC §15 bản 3.0). Giáo viên dạy 2 trường thấy
// đủ buổi hôm nay của cả hai trong một màn, kể cả buổi dạy thay; bắt đầu buổi một bấm từ Hôm nay (mã buổi +
// QR); mỗi vai trò vào đúng trang đầu của mình khi đăng nhập.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage, PASS } from './m11Kit';
import { startFromSchedule } from './m12Ux';

const today = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
const weekday = () => new Date(Date.now() + 7 * 3_600_000).getUTCDay() || 7;

/** Một buổi hôm nay lúc `start` cho lớp của trường (Vận hành `email` lập lịch); trả buổi. */
async function todayAt(email: string, sid: string, cid: string, start: string) {
  const qt = await as(email);
  await qt.put(`/schools/${sid}/classes/${cid}/schedules`, {
    schedules: [
      {
        weekday: weekday(),
        start,
        minutes: 45,
        branchIds: [],
        mode: 'onsite',
        fromDate: today(),
        toDate: today(),
      },
    ],
  });
  const list = (await qt.get(`/schools/${sid}/classes/${cid}/sessions`)) as any[];
  await qt.dispose();
  return list[0];
}

test('giáo viên dạy 2 trường: Lịch dạy có buổi của cả hai (kể cả dạy thay); bắt đầu từ Trang buổi hiện mã', async ({
  page,
}) => {
  const a = await freshSchool(['An']);
  const b = await freshSchool(['Bình']);
  // Giáo viên trường A nhận lời mời làm giáo viên trường B.
  const qtB = await as(b.admin.email);
  const inv = await qtB.post(`/schools/${b.sid}/invites`, {
    name: 'Giáo viên A',
    email: a.teacher.email,
    role: 'teacher',
  });
  await qtB.dispose();
  const acc = await page.request.post(`/api/v1/invites/${inv.invites[0].token}/accept`, {
    data: { password: PASS },
  });
  expect(acc.ok()).toBe(true);
  const sa = await todayAt(a.admin.email, a.sid, a.classId, '23:50');
  // Bản 3.2 D8: buổi Live Course mới có mã vào buổi.
  const gvA = await as(a.teacher.email);
  await gvA.patch(`/schools/${a.sid}/classes/${a.classId}/sessions/${sa.id}`, {
    liveMode: 'live_course',
  });
  await gvA.dispose();
  const sb = await todayAt(b.admin.email, b.sid, b.classId, '23:55');
  const qt = await as(b.admin.email);
  await qt.put(`/schools/${b.sid}/classes/${b.classId}/sessions/${sb.id}/substitute`, {
    userId: a.teacher.id,
  });
  await qt.dispose();

  await loginPage(page, a.teacher.email);
  await page.goto('/#/hom-nay');
  // Lịch tuần có cả hai buổi hôm nay (kể cả dạy thay).
  const cards = page
    .locator(`[data-testid="week-day"][data-date="${today()}"]`)
    .getByTestId('week-item');
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0)).toContainText(a.schoolName);
  await expect(cards.nth(1)).toContainText(b.schoolName);
  await expect(cards.nth(1)).toContainText('dạy thay');
  // Thẻ ca cao bằng nhau.
  const h0 = (await cards.nth(0).boundingBox())!.height;
  expect((await cards.nth(1).boundingBox())!.height).toBe(h0);
  await expect(page.getByTestId('today-near')).toContainText(a.schoolName);
  // Mở buổi tới rồi bắt đầu: hiện mã buổi + QR.
  await startFromSchedule(page);
  await expect(page.getByTestId('session-code')).toHaveText(/^\d{6}$/);
  await page.getByTestId('bar-end').click();
  await page.getByRole('button', { name: 'Kết thúc buổi', exact: true }).click();
  await expect(page.getByTestId('shell-code')).toHaveCount(0);
});

test('mỗi vai trò vào đúng trang đầu khi đăng nhập', async ({ page }) => {
  const s = await freshSchool();
  const signIn = async (email: string) => {
    await page.goto('/#/dang-nhap');
    // Chờ đăng xuất xong (phiên cũ hết) rồi mới điền, tránh form bị làm mới giữa chừng.
    await expect(page.getByRole('heading', { name: 'Đăng nhập', level: 1 })).toBeVisible();
    await expect(page.getByTestId('account-logout')).toHaveCount(0);
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Mật khẩu').fill(PASS);
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
  };
  await signIn(s.teacher.email);
  await expect(page).toHaveURL(/#\/hom-nay$/);
  await expect(page.getByTestId('today-date')).toBeVisible();
  await page.getByTestId('account-logout').click();
  await signIn(s.admin.email);
  await expect(page).toHaveURL(new RegExp(`#/truong/${s.sid}$`));
  await expect(page.getByTestId('nav-week')).toBeVisible();
  await page.getByTestId('account-logout').click();
  await signIn('hocvu@thu.local');
  await expect(page).toHaveURL(/#\/giao-trinh\/dang-chay$/);
});
