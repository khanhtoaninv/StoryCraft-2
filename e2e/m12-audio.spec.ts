// Audio tương tác (SPEC §11.7; KE-HOACH-DUNG mốc 12): tải tệp âm là dạy được ngay; không gọi dịch vụ trước khi
// bấm; soạn ảnh, script, quiz ở trang Chi tiết; khung dạy: menu, bố cục, tốc độ (tô chữ theo đồng hồ của tệp âm),
// cỡ chữ; đổi bố cục khi đang phát không dừng âm; mở lại về mặc định. Dịch vụ ngoài được giả ở trình duyệt.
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
  await page.route(/\/lib\/items\/[^/]+\/interactive$/, async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    // Trang đóng giữa chừng (cuối ca kiểm) thì bỏ qua.
    const res = await route.fetch().catch(() => null);
    if (!res) return;
    const body = await res.json();
    if (body.services) body.services = { stt: true, openai: true, claude: true };
    await route.fulfill({ response: res, json: body });
  });
  await page.route(/\/lib\/items\/[^/]+\/script$/, (route) => {
    calls.push('script');
    return route.fulfill({ json: { script: SCRIPT } });
  });
  await page.route(/\/lib\/items\/[^/]+\/quiz-suggest$/, (route) => {
    calls.push(`quiz:${route.request().postDataJSON().provider}`);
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
  const id = /#\/thu-vien\/([\w-]+)/.exec(page.url())![1];
  return { id, name };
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

test('tải tệp âm là dạy được ngay: chỉ thanh phát, lệnh chưa dùng được thì mờ', async ({
  page,
}) => {
  const s = await freshSchool();
  const calls = await fakeServices(page);
  const { id } = await upload(page, s.teacher.email);
  // Chưa bấm gì thì chưa có ảnh, script, câu hỏi và chưa gọi dịch vụ nào.
  await expect(page.getByTestId('audio-image')).toHaveCount(0);
  await expect(page.getByTestId('audio-line')).toHaveCount(0);
  await expect(page.getByTestId('audio-suggest')).toBeDisabled();
  expect(calls).toEqual([]);
  await page.getByTestId('res-teach').click();
  await expect(page).toHaveURL(new RegExp(`#/au/${id}$`));
  await expect(page.getByTestId('track-bar')).toBeVisible();
  await expect(page.getByTestId('script-box')).toHaveCount(0);
  await expect(page.locator('.lq')).toHaveCount(0);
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

  await page.getByTestId('audio-script-auto').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Đồng ý gửi' }).click();
  await expect(page.getByTestId('audio-line')).toHaveCount(20);
  await page.getByTestId('audio-script-save').click();
  await expect(page.getByTestId('audio-script-save')).toBeDisabled();

  // Một câu nhập tay, một câu AI (nháp, có câu căn cứ); câu thiếu đáp án thì chưa lưu được.
  await page.getByTestId('audio-add-question').click();
  await expect(page.getByTestId('audio-quiz-save')).toBeDisabled();
  const first = page.getByTestId('audio-question').first();
  await first.getByTestId('audio-q').fill('Who?');
  for (let i = 0; i < 4; i++) await first.getByTestId('audio-opt').nth(i).fill(`Đáp án ${i}`);
  await page.getByTestId('audio-provider').selectOption('claude');
  await page.getByTestId('audio-suggest').click();
  await expect(page.getByTestId('audio-question')).toHaveCount(2);
  const ai = page.getByTestId('audio-question').nth(1);
  await expect(ai).toContainText('Nháp');
  await expect(ai.getByTestId('audio-source')).toContainText('Line 2 here');
  expect(calls).toEqual(['script', 'quiz:claude']);
  await page.getByTestId('audio-quiz-save').click();
  await expect(page.getByTestId('audio-quiz-save')).toBeDisabled();
  await expect(page.getByText('Nháp', { exact: true })).toHaveCount(0);

  await page.getByTestId('res-teach').click();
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
  await expect(page.locator('.lq-q')).toHaveCount(2);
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
  await expect(page.locator('.lq-q')).toContainText('Which line?');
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

test('đổi tệp âm hỏi trước rồi bỏ ảnh, script, quiz; gỡ ảnh, xóa script đều hỏi', async ({
  page,
}) => {
  const s = await freshSchool();
  await fakeServices(page);
  await upload(page, s.teacher.email);
  await page
    .getByTestId('audio-image-file')
    .setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByTestId('audio-image')).toBeVisible();
  await page.getByTestId('audio-image-remove').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Thôi' }).click();
  await expect(page.getByTestId('audio-image')).toBeVisible();
  const next = { name: 'moi.wav', mimeType: 'audio/wav', buffer: wav(2) };
  await page.getByTestId('audio-replace-file').setInputFiles(next);
  await expect(page.getByRole('alertdialog')).toContainText('xóa hết');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Đổi tệp và xóa' }).click();
  await expect(page.getByTestId('audio-file-name')).toHaveText('moi.wav');
  await expect(page.getByTestId('audio-image')).toHaveCount(0);
});
