// Mốc 8 · đợt 4 (0.8.4): bản chạy thử máy chủ (DE-XUAT-KE-HOACH-MOC-8 mục 5, đợt 4).
// #1 kịch bản trọn vẹn 1 giáo viên + 3 học sinh (4 trang), #3 giáo viên mở buổi ≤ 2 lần bấm, không gõ.
// Cần máy chủ thử (`npm run dev:server`), Playwright tự chạy (playwright.config.ts).
import type { Browser } from '@playwright/test';
import { expect, test, type Page } from './fixtures';
import { THU_CLASS, THU_STUDENTS } from '../server/src/roster';

/* eslint-disable @typescript-eslint/no-explicit-any -- đếm bấm trên window */

// Mọi kiểm dùng chung một lớp thử: mở buổi mới thì buổi cũ kết thúc, nên chạy lần lượt.
test.describe.configure({ mode: 'serial' });

const frame = (page: Page) => page.getByTestId('play-frame');

/** Học sinh thứ `n` vào lớp: mã lớp → chọn tên → PIN → Player. */
async function studentJoin(page: Page, n: number) {
  const s = THU_STUDENTS[n - 1];
  await page.goto('/#/thu/hs');
  await page.getByTestId('thu-code').fill(THU_CLASS.code);
  await page.getByTestId('thu-code-go').click();
  await page
    .getByTestId('thu-name')
    .filter({ hasText: new RegExp(`^${s.name}$`) })
    .click();
  await page.getByTestId('thu-pin').fill(s.pin);
  await page.getByTestId('thu-pin-go').click();
  await expect(frame(page)).toBeVisible();
  await expect(page.getByTestId('thu-status')).toHaveAttribute('data-status', 'open');
}

/** Chọn đáp án (id đối tượng) rồi Nộp; chờ mọi sự kiện có ack. */
async function answer(page: Page, optionId: string) {
  await frame(page).locator(`[data-oid="${optionId}"]`).click();
  await frame(page).getByTestId('freequiz-bar-q1').getByTestId('freequiz-submit').click();
  await expect(page.getByTestId('thu-status')).toHaveAttribute('data-left', '0');
}

async function newStudentPage(browser: Browser, baseURL: string | undefined) {
  const ctx = await browser.newContext({ baseURL });
  return { ctx, page: await ctx.newPage() };
}

test('#1 #3 giáo viên mở buổi một chạm; 3 học sinh trả lời, bảng giáo viên hiện đúng tên, đúng lựa chọn', async ({
  page,
  browser,
  baseURL,
}) => {
  // Đếm mọi lần bấm / gõ phím trên trang giáo viên.
  await page.addInitScript(() => {
    const w = window as any;
    w.__taps = { click: 0, key: 0 };
    addEventListener('pointerdown', () => w.__taps.click++, true);
    addEventListener('keydown', () => w.__taps.key++, true);
  });
  await page.goto('/#/thu/gv');
  await page.getByTestId('thu-open').click();
  await expect(page.getByTestId('thu-class-code')).toHaveText(THU_CLASS.code);
  await expect(page.getByTestId('thu-row')).toHaveCount(30);
  const taps = await page.evaluate(() => (window as any).__taps);
  expect(taps.click).toBeLessThanOrEqual(2);
  expect(taps.key).toBe(0);
  await expect(page.getByTestId('thu-room-status')).toHaveAttribute('data-status', 'open');

  const picks: [number, string, string, string][] = [
    [1, 'thu_a', 'Meo meo', 'Đúng'],
    [2, 'thu_b', 'Gâu gâu', 'Sai'],
    [3, 'thu_c', 'Ò ó o', 'Sai'],
  ];
  const kids = await Promise.all(picks.map(() => newStudentPage(browser, baseURL)));
  await Promise.all(kids.map((k, i) => studentJoin(k.page, picks[i][0])));
  // Học sinh vào lớp thì giáo viên thấy đang kết nối.
  for (const [n] of picks)
    await expect(
      page.locator(`[data-student="${THU_STUDENTS[n - 1].id}"]`).getByTestId('thu-online'),
    ).toHaveText('Có');
  await Promise.all(kids.map((k, i) => answer(k.page, picks[i][1])));

  for (const [n, , text, result] of picks) {
    const row = page.locator(`[data-student="${THU_STUDENTS[n - 1].id}"]`);
    await expect(row.locator('td').first()).toHaveText(THU_STUDENTS[n - 1].name);
    await expect(row.getByTestId('thu-choice')).toHaveText(text);
    await expect(row.getByTestId('thu-result')).toHaveText(result);
  }
  await expect(page.getByTestId('thu-room-status')).toContainText('Đã nộp 3/30');
  // Em chưa làm bài không có câu trả lời.
  await expect(page.locator('[data-student="hs04"]').getByTestId('thu-choice')).toHaveText('—');

  // Kết thúc buổi: học sinh nhận báo, giáo viên về nút mở buổi.
  await page.getByTestId('thu-end').click();
  await expect(page.getByTestId('thu-open')).toBeVisible();
  await expect(kids[0].page.getByTestId('thu-ended')).toBeVisible();
  for (const k of kids) await k.ctx.close();
});

test('giáo viên tải lại trang giữa buổi: vào lại đúng buổi, bảng vẫn đủ', async ({
  page,
  browser,
  baseURL,
}) => {
  await page.goto('/#/thu/gv');
  await page.getByTestId('thu-open').click();
  await expect(page.getByTestId('thu-class-code')).toHaveText(THU_CLASS.code);
  const kid = await newStudentPage(browser, baseURL);
  await studentJoin(kid.page, 5);
  await answer(kid.page, 'thu_a');
  await page.reload();
  await expect(page.getByTestId('thu-class-code')).toHaveText(THU_CLASS.code);
  await expect(page.locator('[data-student="hs05"]').getByTestId('thu-result')).toHaveText('Đúng');
  await page.getByTestId('thu-end').click();
  await expect(page.getByTestId('thu-open')).toBeVisible();
  await kid.ctx.close();
});

test('#4 trên màn học sinh: mã lớp sai và PIN sai báo rõ; PIN đúng thì vào', async ({
  page,
  request,
}) => {
  expect((await request.post('/api/thu/buoi', { data: {} })).ok()).toBe(true);
  await page.goto('/#/thu/hs');
  await page.getByTestId('thu-code').fill('000000');
  await page.getByTestId('thu-code-go').click();
  await expect(page.getByTestId('thu-msg')).toHaveText('Mã lớp không đúng. Kiểm tra lại 6 số.');
  await page.getByTestId('thu-code').fill(THU_CLASS.code);
  await page.getByTestId('thu-code-go').click();
  const s = THU_STUDENTS[6];
  await page
    .getByTestId('thu-name')
    .filter({ hasText: new RegExp(`^${s.name}$`) })
    .click();
  await page.getByTestId('thu-pin').fill(s.pin === '0000' ? '1111' : '0000');
  await page.getByTestId('thu-pin-go').click();
  await expect(page.getByTestId('thu-msg')).toHaveText('PIN chưa đúng. Còn 4 lần thử.');
  await page.getByTestId('thu-pin').fill(s.pin);
  await page.getByTestId('thu-pin-go').click();
  await expect(frame(page)).toBeVisible();
  await expect(page.getByTestId('thu-status')).toContainText(s.name);
});
