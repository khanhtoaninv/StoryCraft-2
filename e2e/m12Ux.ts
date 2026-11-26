// Dụng cụ cho kiểm trình duyệt sửa UX bốn vai (phiên 47, S0–S5): lịch một buổi theo ngày giờ, ngày giờ Việt
// Nam, buổi đã qua.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { as, type Fresh } from './m11Kit';

export const vnDate = (ms = Date.now()) => new Date(ms + 7 * 3_600_000).toISOString().slice(0, 10);
export const vnWeekday = (ms = Date.now()) => new Date(ms + 7 * 3_600_000).getUTCDay() || 7;

/**
 * Lập lịch một buổi / ngày cho lớp ở các ngày `days` (lệch so với hôm nay, ví dụ [-1, 0, 2]) lúc `start`; trả mọi
 * buổi của lớp (theo giờ).
 */
export async function sessionsOn(s: Fresh, days: number[], start = '08:00', minutes = 45) {
  const qt = await as(s.admin.email);
  const dates = days.map((d) => Date.now() + d * 86_400_000);
  await qt.put(`/schools/${s.sid}/classes/${s.classId}/schedules`, {
    schedules: dates.map((t) => ({
      weekday: vnWeekday(t),
      start,
      minutes,
      branchIds: [],
      mode: 'onsite',
      fromDate: vnDate(t),
      toDate: vnDate(t),
    })),
  });
  const list = (await qt.get(`/schools/${s.sid}/classes/${s.classId}/sessions`)) as any[];
  await qt.dispose();
  return list;
}

/** Đặt chế độ buổi (bản 3.2 D8: chỉ Live Course / Live Quiz mới có mã vào buổi). */
export async function setLiveMode(s: Fresh, sesId: string, liveMode = 'live_course') {
  const gv = await as(s.teacher.email);
  await gv.patch(`/schools/${s.sid}/classes/${s.classId}/sessions/${sesId}`, { liveMode });
  await gv.dispose();
}

/** Lịch dạy: mở Trang buổi của "Buổi tới" rồi bấm "Bắt đầu buổi". */
export async function startFromSchedule(page: import('@playwright/test').Page) {
  await page.getByTestId('today-next-open').click();
  await page.getByTestId('panel-start').click();
}

/**
 * Giáo viên bắt đầu buổi hôm nay (đã chọn Live Course) từ Lịch dạy → màn dạy hiện mã buổi; trả mã buổi.
 */
export async function startTodayLive(page: import('@playwright/test').Page, s: Fresh) {
  const list = await sessionsOn(s, [0], '23:50');
  await setLiveMode(s, list[0].id);
  // Nạp lại app: trang có thể đang ở "Lịch dạy" (đổi hash sang chính nó thì không tải lại danh sách buổi).
  await page.goto('about:blank');
  await page.goto('/#/hom-nay');
  await startFromSchedule(page);
  const code = page.getByTestId('session-code');
  await code.waitFor();
  return (await code.textContent())!.trim();
}

/** Kết thúc buổi ở màn dạy (thanh buổi → Kết thúc → xác nhận). */
export async function endTeach(page: import('@playwright/test').Page) {
  await page.getByTestId('bar-end').click();
  await page.getByRole('button', { name: 'Kết thúc buổi', exact: true }).click();
}
