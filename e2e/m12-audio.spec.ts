// Audio tương tác (SPEC §11.7, §11.8, §12.4; mốc 12): tải tệp âm là dạy được ngay; không gọi dịch vụ trước khi
// bấm; soạn ở màn sửa, tự lưu, "Thoát" áp dụng; khung dạy: header, menu, bố cục, tốc độ (tô chữ theo đồng hồ của tệp âm), cỡ chữ, dòng
// đang đọc ở vị trí thứ 2, che chữ trong ngoặc; đổi bố cục khi đang phát không dừng âm; mở lại về mặc định. Dịch
// vụ ngoài được giả ở trình duyệt.
/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__scPlay */
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { freshSchool, loginPage } from './m11Kit';

/** Tệp WAV thật (đơn kênh 8 kHz, tiếng rất nhỏ) dài `sec` giây. */
function wav(sec: number) {
  const rate = 8000;
  const n = rate * sec;
  const b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + n * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(n * 2, 40);
  const salt = Math.random() * 100;
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i / 7 + salt) * 200), 44 + i * 2);
  return b;
}
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAD0lEQVR42mP8z8Dwn4EBAAz+Av6l3uGfAAAAAElFTkSuQmCC',
  'base64',
);
/** 20 dòng, mỗi dòng 1 giây, 3 từ chia đều. */
const SCRIPT = {
  lines: Array.from({ length: 20 }, (_, i) => ({ t0: i, t1: i + 1, html: `Line ${i} here` })),
  words: Array.from({ length: 20 }, (_, i) =>
    ['Line', String(i), 'here'].map((w, k) => ({ w, t0: i + k / 3, t1: i + (k + 1) / 3 })),
  ).flat(),
};

/** Giả dịch vụ của máy chủ: đếm số lần app gọi tạo script / gợi ý. */
async function fakeServices(page: Page) {
  const calls: string[] = [];
  // Màn sửa đọc bản đang sửa (`/draft`), khung dạy đọc bản đang dùng (`/interactive`).
  await page.route(/\/lib\/items\/[^/]+\/(interactive|draft)$/, async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    // Trang đóng giữa chừng (cuối ca kiểm) thì bỏ qua.
    const res = await route.fetch().catch(() => null);
    if (!res) return;
    const body = await res.json();
    if (body.services) body.services = { ready: true };
    await route.fulfill({ response: res, json: body });
  });
  await page.route(/\/lib\/items\/[^/]+\/script$/, (route) => {
    calls.push('script');
    return route.fulfill({ json: { script: SCRIPT } });
  });
  await page.route(/\/lib\/items\/[^/]+\/quiz-suggest$/, (route) => {
    calls.push('quiz');
    return route.fulfill({
      json: {
        questions: [
          { id: 'q_ai', q: 'Which line?', options: ['1', '2', '3', '4'], answer: 1, line: 2 },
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
  const name = `nghe-${Math.random().toString(36).slice(2, 8)}`;
  await page
    .getByTestId('lib-file')
    .setInputFiles({ name: `${name}.wav`, mimeType: 'audio/wav', buffer: wav(20) });
  await expect(page.getByTestId('audio-editor')).toBeVisible();
  const id = /#\/thu-vien\/([\w-]+)\/sua$/.exec(page.url())![1];
  return { id, name };
}
/** Gửi ngay bản đang sửa (Ctrl+S) và chờ ghi xong. */
async function save(page: Page) {
  await page.keyboard.press('Control+s');
  await expect(page.getByTestId('edit-state')).toContainText('Đã tự lưu');
}
/** "Thoát": áp dụng bản đang sửa rồi về trang Chi tiết. */
async function leave(page: Page) {
  await page.getByTestId('edit-exit').click();
  await expect(page).toHaveURL(/#\/thu-vien\/[\w-]+$/);
}

const audioState = (page: Page) =>
  page.evaluate(() => {
    const el = (window as any).__scPlay.sound.element() as HTMLAudioElement | null;
    return el
      ? { t: el.currentTime, paused: el.paused, rate: el.playbackRate, pitch: el.preservesPitch }
      : null;
  });
/** Dòng và từ đang tô khớp đồng hồ của tệp âm (cho phép trễ một nhịp vẽ). */
async function inStep(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const el = (window as any).__scPlay.sound.element() as HTMLAudioElement;
        const line = document.querySelector('[data-testid="script-box"] [data-line][data-on]');
        if (!line) return 99;
        return Math.abs(el.currentTime - (Number(line.getAttribute('data-line')) + 0.5));
      }),
    )
    .toBeLessThan(0.75);
}
const disabled = (page: Page, id: string) => expect(page.getByTestId(`frame-${id}`)).toBeDisabled();
/** Mở một thẻ của panel. */
const tab = (page: Page, name: 'Âm thanh' | 'Ảnh' | 'Quiz') =>
  page.getByRole('tab', { name }).click();
/** Ô chữ của dòng script ở panel. */
const cell = (page: Page, i: number) => page.getByTestId('audio-cell').nth(i);

test('tải tệp âm là dạy được ngay: chỉ thanh phát, lệnh chưa dùng được thì mờ', async ({
  page,
}) => {
  const s = await freshSchool();
  const calls = await fakeServices(page);
  const { id } = await upload(page, s.teacher.email);
  // Chưa bấm gì thì chưa có ảnh, script, câu hỏi và chưa gọi dịch vụ nào.
  await expect(page.getByTestId('audio-image')).toHaveCount(0);
  await expect(page.getByTestId('audio-line')).toHaveCount(0);
  // Màn sửa chỉ có tệp: biểu tượng loa giữa khung, chưa có phần nào khác.
  await expect(page.getByTestId('frame-empty')).toBeVisible();
  await tab(page, 'Quiz');
  await expect(page.getByTestId('audio-suggest')).toBeDisabled();
  expect(calls).toEqual([]);
  await leave(page);
  await page.goto(`/#/au/${id}`);
  await expect(page.getByTestId('track-bar')).toBeVisible();
  await expect(page.getByTestId('script-box')).toHaveCount(0);
  await expect(page.locator('.lq')).toHaveCount(0);
  // Header: tên, menu (không còn đường kẻ ngăn); thân trống có biểu tượng âm thanh; tổng thời lượng hiện ngay.
  await expect(page.getByTestId('frame-title')).not.toBeEmpty();
  await expect(page.getByTestId('frame-line')).toHaveCount(0);
  await expect(page.getByTestId('frame-empty')).toBeVisible();
  await expect(page.getByTestId('track-clock')).toHaveText('0:00 / 0:20');
  // Nút menu chỉ có icon; tên hiện khi rê chuột.
  await expect(page.getByTestId('track-speed-0.8')).toHaveAccessibleName('Chậm (0,8×)');
  await expect(page.getByTestId('frame-script').locator('.lt-tip')).toBeHidden();
  await page.getByTestId('track-speed-0.8').hover();
  await expect(page.getByTestId('track-speed-0.8').locator('.lt-tip')).toBeVisible();
  await disabled(page, 'mask');
  for (const c of ['script', 'quiz', 'split', 'reveal', 'retry', 'bigger']) await disabled(page, c);
  await page.getByTestId('track-play').click();
  await expect.poll(async () => (await audioState(page))?.t ?? 0).toBeGreaterThan(0.3);
  await page.getByTestId('track-speed-0.8').click();
  expect(await audioState(page)).toMatchObject({ rate: 0.8, pitch: true });
});

test('soạn ảnh, script, quiz rồi dạy: tô chữ theo tốc độ, đổi bố cục không dừng âm', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const s = await freshSchool();
  const calls = await fakeServices(page);
  const { id } = await upload(page, s.teacher.email);

  await page
    .getByTestId('audio-image-file')
    .setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByTestId('audio-image')).toBeVisible();

  await tab(page, 'Âm thanh');
  await page.getByTestId('audio-script-auto').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Đồng ý gửi' }).click();
  await expect(page.getByTestId('audio-line')).toHaveCount(20);
  await tab(page, 'Quiz');

  // Một câu AI (có câu căn cứ), một câu nhập tay; câu thiếu đáp án tự lưu được nhưng chưa áp dụng được.
  await page.getByTestId('audio-suggest').click();
  await expect(page.getByTestId('audio-question')).toHaveCount(1);
  await page.getByTestId('audio-add-question').click();
  await page.getByTestId('edit-exit').click();
  await expect(page.getByRole('alertdialog')).toContainText('Câu 2 chưa đủ');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Ở lại sửa' }).click();
  await page.getByTestId('audio-question').nth(1).click();
  await page.getByTestId('audio-q').fill('Who?');
  for (let i = 0; i < 4; i++) await page.getByTestId('audio-opt').nth(i).fill(`Đáp án ${i}`);
  // Gõ ở panel thì khung đổi theo; đáp án đang chọn là một ô gõ trên khung.
  await expect(page.getByTestId('edit-quiz')).toContainText('Đáp án 2');
  await expect(page.getByTestId('edit-opt-field')).toHaveValue('Đáp án 3');
  await page.getByRole('radio', { name: 'Đáp án đúng của câu 2 là A' }).check();
  await page.getByTestId('audio-question').first().click();
  await expect(page.getByTestId('audio-source')).toContainText('Line 2 here');
  expect(calls).toEqual(['script', 'quiz']);
  // Gợi ý lần nữa: hỏi rồi thay cả quiz; Hoàn tác lấy lại. Không có nút xóa dòng.
  await page.getByTestId('audio-suggest').click();
  await expect(page.getByRole('alertdialog')).toContainText('2 câu hỏi');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Tạo lại' }).click();
  await expect(page.getByTestId('audio-question')).toHaveCount(1);
  await page.getByTestId('edit-undo').click();
  await expect(page.getByTestId('audio-question')).toHaveCount(2);
  await expect(page.getByRole('button', { name: /^Xóa dòng/ })).toHaveCount(0);
  calls.pop();
  // "Xoá script": câu hỏi giữ nguyên; Hoàn tác lấy lại.
  await tab(page, 'Âm thanh');
  await page.getByTestId('audio-script-remove').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xoá script' }).click();
  await expect(page.getByTestId('audio-cell')).toHaveCount(0);
  await expect(page.getByTestId('audio-script-auto')).toBeVisible();
  await page.getByTestId('edit-undo').click();
  await expect(page.getByTestId('audio-cell')).toHaveCount(20);
  await tab(page, 'Quiz');
  await expect(page.getByTestId('audio-question')).toHaveCount(2);
  // Chưa "Thoát" thì bản đang dùng chưa đổi.
  const api = () => page.request.get(`/api/v1/lib/items/${id}/interactive`).then((r) => r.json());
  expect((await api()).data).toEqual({ v: 1 });
  await save(page);
  expect((await api()).data).toEqual({ v: 1 });
  await expect(page.getByTestId('edit-state')).toHaveText('Đã tự lưu · Thoát để áp dụng');
  await expect(page.getByText('Nháp', { exact: true })).toHaveCount(0);
  await leave(page);
  expect((await api()).data.quiz).toHaveLength(2);

  await page.goto(`/#/au/${id}`);
  await expect(page.getByTestId('track-bar')).toBeVisible();
  // Mặc định: thanh phát và ảnh.
  await expect(page.locator('[data-oid="au_image"]')).toBeVisible();
  await expect(page.getByTestId('script-box')).toHaveCount(0);

  await page.getByTestId('frame-script').click();
  await page.getByTestId('track-play').click();
  await expect.poll(async () => (await audioState(page))?.t ?? 0).toBeGreaterThan(0.5);
  await inStep(page);
  await page.getByTestId('track-speed-1.2').click();
  expect((await audioState(page))!.rate).toBe(1.2);
  await inStep(page);
  // Bấm một dòng thì nhảy tới (tệp đọc được từng khúc).
  await page.locator('[data-testid="script-box"] [data-line="8"]').click();
  await expect.poll(async () => (await audioState(page))!.t).toBeGreaterThanOrEqual(8);
  await page.getByTestId('track-speed-0.8').click();
  expect((await audioState(page))!.rate).toBe(0.8);
  await inStep(page);

  // Bật quiz, đổi bố cục khi đang phát: âm chạy tiếp, câu đã chọn còn.
  const before = (await audioState(page))!.t;
  await page.getByTestId('frame-quiz').click();
  await expect(page.getByTestId('play-count')).toHaveText('2 / 2');
  // Mặc định "Từng câu".
  await expect(page.locator('.lq-q')).toHaveCount(1);
  await page.getByTestId('frame-all').click();
  await expect(page.locator('.lq-q')).toHaveCount(2);
  await expect(page.getByTestId('quiz-qtag')).toHaveText(['Q1', 'Q2']);
  await expect(page.locator('.lq-num, .lq-icon')).toHaveCount(0);
  await page.locator('.lq-opt', { hasText: 'Đáp án 2' }).click();
  await page.getByTestId('frame-split').click();
  await expect(page.getByTestId('script-box')).toBeVisible();
  await expect(page.locator('.lq-q')).toHaveCount(2);
  await expect(page.locator('.lq-opt[data-sel]')).toContainText('Đáp án 2');
  const after = (await audioState(page))!;
  expect(after.paused).toBe(false);
  expect(after.t).toBeGreaterThanOrEqual(before);
  await page.getByTestId('frame-one').click();
  await expect(page.locator('.lq-q')).toHaveCount(1);
  await page.getByTestId('quiz-next').click();
  await expect(page.locator('.lq-q')).toContainText('Who?');
  await page.getByTestId('frame-all').click();

  // Cỡ chữ đổi cả script và quiz.
  const size = (sel: string) =>
    page
      .locator(sel)
      .first()
      .evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  const line = '[data-testid="script-box"] [data-line="0"]';
  const s0 = await size(line);
  const q0 = await size('.lq-opt');
  await page.getByTestId('frame-bigger').click();
  await page.getByTestId('frame-bigger').click();
  await expect.poll(() => size(line)).toBeGreaterThan(s0 * 1.15);
  await expect.poll(() => size('.lq-opt')).toBeGreaterThan(q0 * 1.1);
  await page.getByTestId('frame-normal').click();
  await expect.poll(() => size(line)).toBeCloseTo(s0, 0);

  // Hiện đáp án, Làm lại.
  await page.getByTestId('frame-reveal').click();
  await expect(page.locator('.lq-opt[data-mark="ok"]')).toHaveCount(2);
  await page.getByTestId('frame-retry').click();
  await expect(page.locator('.lq-opt[data-mark]')).toHaveCount(0);
  await expect(page.locator('.lq-opt[data-sel]')).toHaveCount(0);

  // Mở lại thì về mặc định.
  await page.reload();
  await expect(page).toHaveURL(new RegExp(`#/au/${id}$`));
  await expect(page.getByTestId('track-bar')).toBeVisible();
  await expect(page.getByTestId('script-box')).toHaveCount(0);
  await expect(page.locator('.lq')).toHaveCount(0);
  await expect(page.getByTestId('track-speed-1')).toHaveAttribute('aria-pressed', 'true');

  // Màn hẹp: Chung màn tự về Lần lượt. Sau khi tải lại không còn toàn màn hình nên đổi được cỡ cửa sổ.
  await page.getByTestId('frame-script').click();
  await page.getByTestId('frame-quiz').click();
  await expect(page.getByTestId('frame-split')).toBeEnabled();
  await page.setViewportSize({ width: 700, height: 900 });
  await expect(page.getByTestId('frame-split')).toBeDisabled();
  await expect(page.getByTestId('play-count')).toContainText('/ 2');
});

test('đổi tệp âm hỏi trước, hoàn tác được; rời màn bằng đường dẫn cũng áp dụng', async ({
  page,
}) => {
  const s = await freshSchool();
  await fakeServices(page);
  const { id } = await upload(page, s.teacher.email);
  const api = () => page.request.get(`/api/v1/lib/items/${id}/interactive`).then((r) => r.json());
  await page
    .getByTestId('audio-image-file')
    .setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByTestId('audio-image')).toBeVisible();
  await tab(page, 'Ảnh');
  await page.getByTestId('audio-image-remove').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Thôi' }).click();
  await expect(page.getByTestId('audio-image')).toBeVisible();
  await save(page);
  const next = { name: 'moi.wav', mimeType: 'audio/wav', buffer: wav(2) };
  await page.getByTestId('audio-replace-file').setInputFiles(next);
  await expect(page.getByRole('alertdialog')).toContainText('bị bỏ khỏi bản đang sửa');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Đổi tệp' }).click();
  await tab(page, 'Âm thanh');
  await expect(page.getByTestId('audio-file-name')).toHaveText('moi.wav');
  await expect(page.getByTestId('audio-image')).toHaveCount(0);
  await page.getByTestId('edit-undo').click();
  await expect(page.getByTestId('audio-image')).toBeVisible();
  await page.getByTestId('edit-redo').click();
  // Rời màn bằng đường dẫn: áp dụng như "Thoát".
  await page.getByTestId('head-tab').click();
  await expect(page).not.toHaveURL(/\/sua$/);
  await expect.poll(async () => (await api()).audio.name).toBe('moi.wav');
  await page.goto(`/#/thu-vien/${id}/sua`);
  await expect(page.getByTestId('audio-file-name')).toHaveText('moi.wav');
});

test('mất mạng thì giữ trên máy, có mạng lại tự lưu; thẻ mở sau chỉ xem', async ({
  page,
  context,
}) => {
  const s = await freshSchool();
  await fakeServices(page);
  const { id } = await upload(page, s.teacher.email);
  const other = await context.newPage();
  await other.goto(`/#/thu-vien/${id}/sua`);
  await expect(other.getByTestId('edit-state')).toHaveText('Đang sửa ở thẻ khác');
  await expect(other.getByTestId('edit-title')).toBeDisabled();
  await other.close();
  await context.setOffline(true);
  await page.getByTestId('edit-title').fill('Sửa khi mất mạng');
  await page.keyboard.press('Control+s');
  await expect(page.getByTestId('edit-state')).toHaveText('Mất mạng · đã giữ trên máy');
  await context.setOffline(false);
  await expect(page.getByTestId('edit-state')).toHaveText('Đã tự lưu · Thoát để áp dụng');
  await leave(page);
  // Mở sửa lại, đóng ngang (không "Thoát") rồi bỏ từ trang Chi tiết.
  await page.goto(`/#/thu-vien/${id}/sua`);
  await page.getByTestId('edit-title').fill('Sẽ bỏ');
  await save(page);
  await page.goto('about:blank');
  await page.goto(`/#/thu-vien/${id}`);
  await expect(page.getByTestId('pending-banner')).toBeVisible();
  await page.getByTestId('pending-drop').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Bỏ', exact: true }).click();
  await expect(page.getByTestId('pending-banner')).toHaveCount(0);
  const live = await page.request.get(`/api/v1/lib/items/${id}`).then((r) => r.json());
  expect(live.title).toBe('Sửa khi mất mạng');
});

test('Enter ngắt, Backspace gộp dòng; chữ trong ngoặc bị che; bấm dòng thì phát, dòng đang đọc ở vị trí 2', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const s = await freshSchool();
  await fakeServices(page);
  await upload(page, s.teacher.email);
  await page.getByTestId('audio-script-auto').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Đồng ý gửi' }).click();
  const lines = page.getByTestId('audio-line');
  await expect(lines).toHaveCount(20);
  // Bấm dòng trên khung: ô ở panel sáng, chưa nhận con trỏ; nháy đúp thì con trỏ vào ô.
  await lines.nth(0).click();
  await expect(cell(page, 0)).not.toBeFocused();
  await lines.nth(0).dblclick();
  await expect(cell(page, 0)).toBeFocused();
  await cell(page, 0).evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(5, 5));
  await page.keyboard.press('Enter');
  await expect(lines).toHaveCount(21);
  await expect(cell(page, 1)).toHaveValue('0 here');
  await expect(cell(page, 1)).toBeFocused();
  await page.keyboard.press('Backspace');
  await expect(lines).toHaveCount(20);
  await expect(cell(page, 0)).toHaveValue('Line 0 here');
  await cell(page, 10).fill('Line [10] here');
  // "Xem thử" mở khung theo bản đang sửa, chưa cần áp dụng.
  // Đang ở thẻ Âm thanh: "Xem thử" mở sẵn script.
  await page.getByTestId('edit-teach').click();
  const box = page.getByTestId('script-box');
  const mask = box.getByTestId('script-mask-box');
  await expect(mask).toHaveCount(1);
  await expect(mask.locator('.lt-mask__text')).toBeHidden();
  // Bấm ô che chỉ mở ô đó, không phát.
  await mask.click();
  await expect(mask).toHaveCount(0);
  expect(await audioState(page)).toBeNull();
  await page.getByTestId('frame-mask').click();
  await page.getByTestId('frame-mask').click();
  await expect(mask).toHaveCount(1);
  // Đang dừng: bấm một dòng thì phát từ đó; dòng đang đọc ở vị trí thứ 2.
  await box.locator('[data-line="8"]').click();
  await expect.poll(async () => (await audioState(page))?.paused).toBe(false);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const body = document.querySelector('[data-testid="script-box-body"]')!;
        const on = body.querySelector('[data-line][data-on]');
        const prev = on?.previousElementSibling;
        // Chưa tô tới dòng có dòng trên (âm vừa bắt đầu): đợi lượt sau.
        if (!prev) return false;
        const top = body.getBoundingClientRect().top;
        const gap = prev.getBoundingClientRect().top - top;
        return gap > -4 && gap < prev.getBoundingClientRect().height;
      }),
    )
    .toBe(true);
});

test('khung 1920 × 1080 đúng vị trí ở ba cỡ cửa sổ', async ({ page }) => {
  const s = await freshSchool();
  await fakeServices(page);
  const { id } = await upload(page, s.teacher.email);
  await page
    .getByTestId('audio-image-file')
    .setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByTestId('audio-image')).toBeVisible();
  await leave(page);
  await page.goto(`/#/au/${id}`);
  for (const [width, height] of [
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.getByTestId('frame-panel')).toBeVisible();
    await expect(page.locator('[data-oid="au_image"]')).toBeVisible();
    // Đo theo đơn vị logic của khung.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const fr = document.querySelector('[data-testid="play-frame"]')!.getBoundingClientRect();
          const k = 1920 / fr.width;
          const box = (sel: string) => {
            const r = document.querySelector(sel)!.getBoundingClientRect();
            return [r.x - fr.x, r.y - fr.y, r.width, r.height].map((v) => Math.round(v * k));
          };
          return {
            panel: box('[data-testid="frame-panel"]'),
            image: box('[data-oid="au_image"]'),
          };
        }),
      )
      .toEqual({ panel: [40, 76, 1840, 928], image: [530, 218, 860, 645] });
  }
});

test('"Dạy thử" ở màn sửa: khung dạy có Trình chiếu, Quản lớp, thanh đầu có nhãn; thoát về màn sửa', async ({
  page,
}) => {
  const s = await freshSchool();
  await fakeServices(page);
  const { id } = await upload(page, s.teacher.email);
  await page.getByTestId('edit-teach').click();
  await expect(page.getByTestId('teach-shell')).toBeVisible();
  await expect(page.getByTestId('teach-head')).toContainText('Dạy thử');
  await expect(page.getByTestId('teach-bar')).toBeVisible();
  await expect(page.getByTestId('teach-ear2')).toBeVisible();
  await expect(page.getByTestId('play-bar')).toHaveCount(0);
  await expect(page.getByTestId('track-bar')).toBeVisible();
  // Thoát về màn sửa, không đổi màn.
  if ((await page.getByTestId('teach-ear').getAttribute('aria-expanded')) !== 'true')
    await page.getByTestId('teach-ear').click();
  await page.getByTestId('bar-exit').click();
  await expect(page.getByTestId('teach-shell')).toHaveCount(0);
  await expect(page.getByTestId('audio-editor')).toBeVisible();
  await leave(page);
  // 0.13.3: "Toàn màn hình" thành "Dạy thử" (màn dạy đủ công cụ, không có buổi); Thoát về trang mục.
  await page.getByTestId('res-teach').click();
  await expect(page.getByTestId('teach-shell')).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`#/day-thu/${id}$`));
  await expect(page.getByTestId('tool-full')).toBeVisible();
  await page.getByTestId('teach-exit').click();
  await expect(page.getByTestId('teach-shell')).toHaveCount(0);
});

test('sửa ngay trên khung: quick menu, che chữ, quiz 2 đáp án, Esc từng lớp, chỉnh ảnh', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const s = await freshSchool();
  await fakeServices(page);
  const { id } = await upload(page, s.teacher.email);
  // Bấm biểu tượng loa: chọn tệp, quick menu "Đổi tệp âm".
  await page.getByTestId('frame-empty').click();
  await expect(page.getByTestId('quick-swap')).toBeVisible();
  await page.getByTestId('audio-script-auto').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Đồng ý gửi' }).click();
  await page.getByTestId('audio-line').nth(2).click();
  await page.getByTestId('audio-line').nth(2).dblclick();
  await expect(cell(page, 2)).toBeFocused();
  await expect(cell(page, 2)).toHaveValue('Line 2 here');
  await cell(page, 2).evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(0, 4));
  await page.getByTestId('quick-cover').click();
  await expect(cell(page, 2)).toHaveValue('[Line] 2 here');
  await page.getByTestId('quick-cover').click();
  await expect(cell(page, 2)).toHaveValue('Line 2 here');
  // Esc: rời ô, đóng quick menu, rồi mới "Thoát".
  await page.keyboard.press('Escape');
  await expect(cell(page, 2)).not.toBeFocused();
  await expect(page.getByTestId('quick-bar')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('quick-bar')).toHaveCount(0);
  await expect(page).toHaveURL(/\/sua$/);

  // Quiz: gõ trên khung, đánh dấu bằng chữ cái, còn 2 đáp án.
  await tab(page, 'Quiz');
  await page.getByTestId('audio-add-question').click();
  await expect(page.getByTestId('edit-stem-field')).toBeFocused();
  await page.keyboard.type('Who swims?');
  await expect(page.getByTestId('audio-q')).toHaveValue('Who swims?');
  for (const [k, text] of ['A duck', 'A cat'].entries()) {
    await page.getByTestId('edit-opt').nth(k).click();
    await expect(page.getByTestId('edit-opt-field')).toBeFocused();
    await page.keyboard.type(text);
  }
  for (let k = 3; k >= 2; k--) {
    await page.getByTestId('edit-opt').nth(k).click();
    await page.getByTestId('edit-opt-drop').click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa' }).click();
    await expect(page.getByTestId('edit-opt')).toHaveCount(k);
  }
  await page.getByTestId('edit-opt').nth(0).click();
  await expect(page.getByTestId('edit-opt-drop')).toBeDisabled();
  await expect(page.getByTestId('quick-bar')).toHaveCount(0);
  await page.getByTestId('edit-mark').click();
  await expect(page.getByTestId('edit-mark')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('edit-warn')).toHaveCount(0);
  // Delete (không đang gõ) xóa câu đang chọn, có hỏi.
  await page.getByTestId('edit-mark').focus();
  await page.keyboard.press('Delete');
  await expect(page.getByRole('alertdialog')).toContainText('Xóa câu 1?');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Thôi' }).click();

  // Ảnh: ngoài chế độ chỉnh kéo không dời; nháy đúp rồi + và phím mũi tên.
  await page
    .getByTestId('audio-image-file')
    .setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
  const picture = page.getByTestId('edit-picture');
  await picture.click();
  await expect(page.getByTestId('quick-upload')).toBeVisible();
  await picture.dblclick();
  await expect(page.getByTestId('crop-hint')).toBeVisible();
  await page.keyboard.press('+');
  await expect(page.getByTestId('audio-crop-zoom')).toHaveValue('1.1');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('crop-hint')).toHaveCount(0);
  await expect(page.getByTestId('quick-upload')).toBeVisible();
  await expect(picture).toBeFocused();

  // "Xem thử" từ thẻ Quiz mở trang quiz; câu 2 đáp án dạy được.
  await tab(page, 'Quiz');
  await page.getByTestId('edit-teach').click();
  await expect(page.locator('.lq-opt')).toHaveCount(2);
  if ((await page.getByTestId('teach-ear').getAttribute('aria-expanded')) !== 'true')
    await page.getByTestId('teach-ear').click();
  await page.getByTestId('bar-exit').click();
  await leave(page);
  const data = (await page.request.get(`/api/v1/lib/items/${id}/interactive`).then((r) => r.json()))
    .data;
  expect(data.quiz[0]).toMatchObject({ options: ['A duck', 'A cat'], answer: 0 });
  expect(data.image.crop.zoom).toBeCloseTo(1.1, 2);
});
