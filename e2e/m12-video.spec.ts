// Video tương tác (SPEC §11.7, §11.8, §12.4; mốc 12): tải video là dạy được ngay, không gọi dịch vụ trước khi
// bấm; tạo, xoá Caption từ tiếng của video; CC; Set Cue, thẻ mốc, mốc tự về cuối câu; Quiz trên video và Quiz
// riêng; tự lưu, "Thoát" áp dụng; gỡ video. Dịch vụ ngoài được giả ở trình duyệt, máy chủ thật.
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { freshSchool, loginPage } from './m11Kit';
import { webm } from './webm';

const SCRIPT = {
  lines: [
    { t0: 0, t1: 3, html: 'one two three four five six seven' },
    { t0: 3, t1: 7, html: 'I like [big cats] a lot' },
  ],
};

/** Giả dịch vụ của máy chủ: ghi lại lời gọi và cỡ phần tiếng gửi đi. */
async function fakeServices(page: Page) {
  const calls: string[] = [];
  await page.route(/\/lib\/items\/[^/]+\/draft$/, async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    const res = await route.fetch().catch(() => null);
    if (!res) return;
    const body = await res.json();
    if (body.services) body.services = { ready: true };
    await route.fulfill({ response: res, json: body });
  });
  await page.route(/\/lib\/items\/[^/]+\/transcribe$/, (route) => {
    const sent = route.request().postDataBuffer();
    calls.push(`transcribe ${sent?.subarray(0, 4).toString()}`);
    return route.fulfill({ json: { script: SCRIPT } });
  });
  await page.route(/\/lib\/items\/[^/]+\/quiz-suggest$/, (route) => {
    calls.push('quiz');
    return route.fulfill({
      json: {
        questions: [
          { id: 'q_ai', q: 'Which animal?', options: ['1', '2', '3', '4'], answer: 1, line: 1 },
        ],
      },
    });
  });
  return calls;
}

async function upload(page: Page, email: string) {
  await loginPage(page, email);
  await page.goto('about:blank');
  await page.goto('/#/kho/cua-toi');
  await expect(page.getByTestId('lib-create')).toBeVisible();
  const buffer = await webm(page, 10);
  const name = `xem-${Math.random().toString(36).slice(2, 8)}`;
  await page
    .getByTestId('lib-file')
    .setInputFiles({ name: `${name}.webm`, mimeType: 'video/webm', buffer });
  await expect(page.getByTestId('video-editor')).toBeVisible();
  return /#\/thu-vien\/([\w-]+)\/sua$/.exec(page.url())![1];
}
/** "Thoát": áp dụng bản đang sửa, về màn xem. */
async function leave(page: Page) {
  await page.getByTestId('edit-exit').click();
  await expect(page.getByTestId('resource-detail')).toBeVisible();
}
const consent = (page: Page) => page.getByRole('button', { name: 'Đồng ý gửi' }).click();
const fill = async (page: Page, card: string, q: string) => {
  const box = page.getByTestId(card).getByTestId('video-question').last();
  await box.getByTestId('video-q').fill(q);
  for (const [i, o] of ['Một', 'Hai', 'Ba', 'Bốn'].entries())
    await box.getByTestId('video-opt').nth(i).fill(o);
};

test('soạn script, phụ đề, mốc rồi dạy ở Quiz trên video và Quiz riêng', async ({ page }) => {
  test.setTimeout(150_000);
  const s = await freshSchool();
  const calls = await fakeServices(page);
  const id = await upload(page, s.teacher.email);
  expect(calls).toEqual([]);
  await expect(page.getByTestId('video-suggest')).toBeDisabled();

  // Script từ tiếng của video: người dùng không phải chuẩn bị tệp tiếng.
  await page.getByTestId('video-script-auto').click();
  await consent(page);
  await expect(page.getByTestId('video-line')).toHaveCount(2);
  expect(calls).toEqual(['transcribe RIFF']);
  await page.getByRole('tab', { name: 'CC', exact: true }).click();
  await expect(page.getByTestId('video-chunk').first()).toHaveValue('one two three four five');
  await page.getByRole('tab', { name: 'Caption', exact: true }).click();
  await expect(page.getByTestId('video-line')).toHaveCount(2);

  // Mốc: Gen Quiz gắn mốc cuối câu căn cứ; Set Cue, mốc gần dưới 1 giây thì chọn mốc cũ; thêm câu trong thẻ.
  await page.getByTestId('video-suggest').click();
  await expect(page.getByTestId('video-card-1')).toContainText('Mốc 1 · 0:07');
  await page.getByTestId('video-seek').fill('2');
  await page.getByTestId('video-set-cue').click();
  await page.getByTestId('video-seek').fill('2.5');
  await page.getByTestId('video-set-cue').click();
  await expect(page.getByTestId('video-mark-3')).toHaveCount(0);
  // Mốc đặt ở cuối câu đang nói, và dòng đó ở khung Script mang nhãn mốc.
  await expect(page.getByTestId('video-card-1')).toContainText('Mốc 1 · 0:03');
  await expect(page.getByTestId('video-group-1')).toContainText('dừng ở 0:03');
  await expect(page.getByTestId('video-line-mark-1')).toBeVisible();
  await page.getByTestId('video-card-add-1').click();
  await fill(page, 'video-card-1', 'Câu thứ nhất');
  await page.getByTestId('video-card-add-2').click();
  await fill(page, 'video-card-2', 'Câu thêm tay');
  await page
    .getByTestId('video-card-2')
    .getByRole('button', { name: /^Mốc 2/ })
    .click();
  await page.getByTestId('video-pos-1').press('ArrowUp');

  // "Câu trước / Câu sau" dời mốc theo câu; chỗ đã có mốc thì không chồng.
  await expect(page.getByTestId('video-card-prev-1')).toBeDisabled();
  await page.getByTestId('video-card-next-1').click();
  await expect(page.getByTestId('video-card-1')).toContainText('Mốc 1 · 0:03');
  // Chọn dòng script thì video tới đầu dòng.
  await page.getByTestId('video-time').nth(1).click();
  await expect(page.getByTestId('video-clock')).toContainText('0:03');

  // Xóa mốc ở ba nơi (đầu thẻ, thanh thời gian, dòng script): câu không mất, đứng riêng; Hoàn tác / Làm lại.
  const loose = page.getByTestId('video-loose').getByTestId('video-question');
  for (const from of ['video-mark-del-1', 'video-mark-x-1']) {
    if (from === 'video-mark-x-1') await page.getByTestId('video-mark-1').hover();
    await page.getByTestId(from).click();
    await page.getByRole('button', { name: 'Xóa mốc', exact: true }).click();
    await expect(loose).toHaveCount(1);
    await page.getByTestId('edit-undo').click();
    await expect(page.getByTestId('video-loose')).toHaveCount(0);
  }
  await page.getByTestId('video-line-mark-x-1').click();
  await page.getByRole('button', { name: 'Xóa mốc', exact: true }).click();
  await expect(loose).toHaveCount(1);
  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('video-loose')).toHaveCount(0);
  await page.keyboard.press('Control+y');
  await expect(loose).toContainText('Không hiện khi dạy');
  // Kéo nhãn mốc sang dòng khác: mốc về cuối câu đó, Hoàn tác lấy lại.
  const from = (await page.getByTestId('video-line-mark-1').boundingBox())!;
  const to = (await page.getByTestId('video-line').first().boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByTestId('video-card-1')).toContainText('Mốc 1 · 0:03');
  await page.getByTestId('edit-undo').click();
  await expect(page.getByTestId('video-card-1')).toContainText('Mốc 1 · 0:07');
  await page.getByTestId('video-seek').fill('2');
  await page.getByTestId('video-set-cue').click();
  await page.getByTestId('video-loose').getByTestId('video-q-cue').selectOption({ label: 'Mốc 1' });
  await expect(page.getByTestId('video-loose')).toHaveCount(0);

  // Gen Quiz lần nữa: hỏi rồi thay hết; Hoàn tác lấy lại. Không có nút xóa dòng.
  await page.getByTestId('video-suggest').click();
  await expect(page.getByRole('alertdialog')).toContainText('3 câu hỏi');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Tạo lại' }).click();
  await expect(page.getByTestId('video-question')).toHaveCount(1);
  await page.getByTestId('edit-undo').click();
  await expect(page.getByTestId('video-question')).toHaveCount(3);
  await expect(page.getByRole('button', { name: /^Xóa dòng/ })).toHaveCount(0);

  // Xoá Caption: mốc, câu hỏi giữ; Hoàn tác lấy lại.
  await page.getByTestId('video-script-remove').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xoá Caption' }).click();
  await expect(page.getByTestId('video-line')).toHaveCount(0);
  await expect(page.getByTestId('video-question')).toHaveCount(3);
  await expect(page.getByTestId('video-suggest')).toBeDisabled();
  // Chưa có Caption: mốc đặt tự do; tạo lại thì mốc tự về cuối câu.
  await page.getByTestId('video-seek').fill('5');
  await page.getByTestId('video-set-cue').click();
  await expect(page.getByTestId('video-card-2')).toContainText('0:05');
  await page.getByTestId('video-script-auto').click();
  await expect(page.getByText('Đã dời 1 mốc về cuối câu.')).toBeVisible();
  await expect(page.getByTestId('video-card-2')).toContainText('0:07');
  // Một bước hoàn tác cho cả Caption và mốc.
  await page.getByTestId('edit-undo').click();
  await expect(page.getByTestId('video-line')).toHaveCount(0);
  await expect(page.getByTestId('video-card-2')).toContainText('0:05');
  await page.getByTestId('edit-undo').click();
  await page.getByTestId('edit-undo').click();
  await expect(page.getByTestId('video-line')).toHaveCount(2);

  // Cửa sổ thấp: khối video cuộn theo trang. Đủ cao: đứng yên mà không che hàng Gen Quiz và ô câu hỏi.
  const place = () =>
    page.getByTestId('video-player').evaluate((el) => getComputedStyle(el).position);
  expect(await place()).toBe('static');
  await page.setViewportSize({ width: 1280, height: 820 });
  await expect.poll(place).toBe('sticky');
  await page.getByTestId('video-suggest').click({ trial: true });
  await page.getByTestId('video-q').last().click({ trial: true });
  await page.setViewportSize({ width: 1280, height: 720 });

  await leave(page);
  await page.goto(`/#/vd/${id}`);
  await expect(page.getByTestId('stage-video')).toBeVisible();
  await expect(page.getByTestId('script-box')).toHaveCount(0);
  await expect(page.getByTestId('video-cc')).toHaveCount(0);
  const stage = page.getByTestId('stage-video');
  // Hiện Caption: video thu vào cột giữa.
  const wide = async () => Math.round((await stage.boundingBox())!.width);
  const full = await wide();
  await page.getByTestId('frame-script').click();
  await expect.poll(wide).toBeLessThan(full);
  const narrow = await wide();
  await page.getByTestId('frame-cc').click();
  await page.getByTestId('track-play').click();
  await expect(page.getByTestId('video-cc')).toBeVisible();
  await expect(page.getByTestId('cue-popup')).toContainText('Câu thứ nhất');
  // Phụ đề ẩn khi đang dừng ở mốc.
  await expect(page.getByTestId('video-cc')).toHaveCount(0);
  await page.getByTestId('cue-popup-close').click();
  await page.getByTestId('video-resume').click();
  await expect(page.getByTestId('video-icon-2')).toBeVisible();

  // Đổi sang Quiz riêng: giữ câu hỏi; hai bố cục cùng cỡ video khi ở một màn.
  await page.goto(`/#/thu-vien/${id}/sua`);
  await page.getByTestId('video-mode-separate').click();
  await expect(page.getByTestId('video-question')).toHaveCount(3);
  // Gỡ video: mọi phần đi theo tệp bị bỏ, chưa xem thử được; Hoàn tác lấy lại.
  await page.getByTestId('video-remove').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Gỡ video' }).click();
  await expect(page.getByTestId('video-upload')).toBeVisible();
  await expect(page.getByTestId('edit-teach')).toBeDisabled();
  await page.getByTestId('edit-undo').click();
  await expect(page.getByTestId('video-question')).toHaveCount(3);
  await page.getByTestId('edit-teach').click();
  await expect(page.getByTestId('teach-shell')).toBeVisible();
  if ((await page.getByTestId('teach-ear').getAttribute('aria-expanded')) !== 'true')
    await page.getByTestId('teach-ear').click();
  await page.getByTestId('bar-exit').click();
  await leave(page);
  await page.goto(`/#/vd/${id}`);
  await expect(page.getByTestId('stage-video')).toBeVisible();
  await page.getByTestId('frame-script').click();
  await expect.poll(wide).toBe(narrow);
  await expect(page.getByTestId('frame-stop')).toHaveCount(0);
  await page.getByTestId('frame-quiz').click();
  await expect(page.locator('.lq')).toBeVisible();
  await expect(stage).toBeHidden();
  await page.getByTestId('frame-split').click();
  await expect(stage).toBeVisible();
  await expect(page.locator('.lq')).toBeVisible();
  await page.getByTestId('video-expand').click();
  await expect(page.getByTestId('frame-head')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('frame-head')).toBeVisible();
});
