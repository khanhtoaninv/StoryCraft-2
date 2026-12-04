// Dụng cụ cho kiểm trình duyệt sửa UX bốn vai (phiên 47, S0–S5): lịch một buổi theo ngày giờ, ngày giờ Việt
// Nam, buổi đã qua.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { as, type Fresh } from './m11Kit';
import { lessonInSession } from './m12UiKit';

export const vnDate = (ms = Date.now()) => new Date(ms + 7 * 3_600_000).toISOString().slice(0, 10);
/** Giờ Việt Nam hiện tại (HH:MM): buổi lập lúc này luôn nằm trong khung giờ "Giảng bài". */
export const vnTime = (ms = Date.now()) => new Date(ms + 7 * 3_600_000).toISOString().slice(11, 16);
export const vnWeekday = (ms = Date.now()) => new Date(ms + 7 * 3_600_000).getUTCDay() || 7;

/**
 * Lập lịch một buổi / ngày cho lớp ở các ngày `days` (lệch so với hôm nay, ví dụ [-1, 0, 2]) lúc `start`; trả mọi
 * buổi của lớp (theo giờ).
 */
export async function sessionsOn(s: Fresh, days: number[], start = vnTime(), minutes = 45) {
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

/**
 * Lịch dạy (0.13.9): mở Trang buổi đầu tiên trong lịch tuần, tab Live → Bắt đầu Live (cấp mã), rồi bấm "Giảng bài"
 * (màn dạy). Buổi phải có bài (không thì Live mờ): truyền `s` để tự thêm một bài khi Live đang mờ.
 */
export async function startFromSchedule(
  page: import('@playwright/test').Page,
  s?: Fresh,
  mode = 'live_course',
) {
  await page.getByTestId('week-open').first().click();
  const tab = page.getByRole('tab', { name: 'Live' });
  if (s && (await tab.isDisabled())) {
    const id = /buoi=([\w-]+)/.exec(page.url())![1];
    await lessonInSession(s, id);
    await page.reload();
  }
  await tab.click();
  await page.getByTestId('live-mode').selectOption(mode);
  await page.getByTestId('live-start').click();
  await page.getByTestId('session-code').waitFor();
  await page.getByTestId('panel-start').click();
}

/**
 * Giáo viên bắt đầu buổi hôm nay (đã chọn Live Course) từ Lịch dạy → màn dạy hiện mã buổi; trả mã buổi.
 */
export async function startTodayLive(page: import('@playwright/test').Page, s: Fresh) {
  const list = await sessionsOn(s, [0]);
  await setLiveMode(s, list[0].id);
  // Nạp lại app: trang có thể đang ở "Lịch dạy" (đổi hash sang chính nó thì không tải lại danh sách buổi).
  await page.goto('about:blank');
  await page.goto('/#/hom-nay');
  await startFromSchedule(page, s);
  const code = page.getByTestId('session-code');
  await code.waitFor();
  return (await code.textContent())!.trim();
}

/**
 * Kết thúc buổi đang dạy: màn dạy chỉ có "Thoát" (buổi tự kết thúc khi hết giờ), nên bài kiểm kết thúc buổi bằng
 * lệnh máy chủ rồi bấm "Thoát" về Trang buổi.
 */
export async function endTeach(page: import('@playwright/test').Page) {
  const m = /#\/day\/([^/]+)\/([^/]+)\/([^/?]+)/.exec(page.url());
  if (!m) throw new Error(`Không ở màn dạy: ${page.url()}`);
  const r = await page.request.post(`/api/v1/schools/${m[1]}/classes/${m[2]}/sessions/${m[3]}/end`);
  if (!r.ok()) throw new Error(`Kết thúc buổi lỗi ${r.status()}`);
  // Thanh đáy của màn dạy (mốc 13a) tụt xuống mặc định: kéo lên rồi mới bấm "Thoát".
  const ear = page.getByTestId('teach-ear');
  if ((await ear.getAttribute('aria-expanded')) !== 'true') await ear.click();
  await page.getByTestId('bar-exit').click();
}
