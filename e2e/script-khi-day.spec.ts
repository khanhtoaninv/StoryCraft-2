// Đợt 0.6.19 (SPEC §10.2, §10.4, §12.4): soạn script ở Panel (nhập / dán tay, sửa chữ, định dạng,
// ngắt / gộp / xóa dòng) và khung Script khi dạy (nút Script cạnh Reset / Tạm dừng, khung 3:4 /
// toàn màn hình, thanh phát, tô chữ theo lúc đọc, bấm dòng nhảy tới).
import { expect, test, type Page } from '@playwright/test';
import { addObjects, course, createCourse, dialog, editCourse, selectInTree } from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

const panel = (page: Page) => page.getByTestId('panel');
const frame = (page: Page) => page.getByTestId('play-frame');
const qs = (page: Page) => page.getByTestId('quick-script');

/** Tệp WAV im lặng dài `sec` giây (data URL). */
function wav(sec: number): string {
  const n = 8000 * sec;
  const b = Buffer.alloc(44 + n);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + n, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24);
  b.writeUInt32LE(8000, 28);
  b.writeUInt16LE(1, 32);
  b.writeUInt16LE(8, 34);
  b.write('data', 36);
  b.writeUInt32LE(n, 40);
  b.fill(128, 44);
  return `data:audio/wav;base64,${b.toString('base64')}`;
}

const LINES = [
  { t0: 0, t1: 2, html: 'Hello there' },
  { t0: 2, t1: 4, html: 'I like cats' },
  { t0: 4, t1: 8, html: 'Bye' },
];

/** Tệp âm a_tom trong thư viện (có hoặc không có script) và đối tượng Audio / Text dùng tệp đó. */
async function setup(page: Page, script: unknown | null, extra: Record<string, unknown>[] = []) {
  await editCourse(
    page,
    `d.library.a_tom = { name: 'tom.wav', type: 'audio', src: ${JSON.stringify(wav(8))}${
      script ? `, script: ${JSON.stringify(script)}` : ''
    } };`,
  );
  await addObjects(page, [
    {
      id: 'o_aud',
      name: 'Audio',
      type: 'audio',
      x: 300,
      y: 300,
      w: 96,
      h: 96,
      config: { src: 'asset:a_tom' },
    },
    ...extra,
  ]);
}
const lines = async (page: Page) => (await course(page)).library.a_tom.script?.lines ?? [];
const htmls = async (page: Page) => (await lines(page)).map((l: any) => l.html);
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
}
const soundLog = (page: Page) => page.evaluate(() => (window as any).__scPlay.sound.log);

test('Panel: nhập / dán script, ngắt dòng bằng Enter, gộp bằng Backspace và nút, định dạng, xóa dòng có hỏi', async ({
  page,
}) => {
  await setup(page, null);
  await selectInTree(page, 'Audio');
  const sec = panel(page).getByTestId('script-section');
  await sec.getByTestId('script-paste').click();
  await dialog(page).getByLabel('Nội dung script').fill('Hello there\n\nI like cats\n');
  await dialog(page).getByRole('button', { name: 'Lưu script' }).click();
  expect(await lines(page)).toEqual([
    { t0: 0, t1: 0, html: 'Hello there' },
    { t0: 0, t1: 0, html: 'I like cats' },
  ]);
  await expect(sec.locator('.pn-script__time').first()).toHaveText('—');

  // Enter ngắt dòng tại con trỏ.
  const l1 = sec.getByRole('textbox', { name: 'Dòng 1' });
  await l1.click();
  await page.keyboard.press('Home');
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect.poll(() => htmls(page)).toEqual(['Hello', 'there', 'I like cats']);
  // Con trỏ ở đầu dòng mới: Backspace gộp lại.
  await page.keyboard.press('Backspace');
  await expect.poll(() => htmls(page)).toEqual(['Hello there', 'I like cats']);

  // 0.6.20: không còn nút "Gộp dòng n với dòng dưới" (gộp bằng Backspace ở đầu dòng).
  await expect(sec.getByRole('button', { name: /^Gộp dòng/ })).toHaveCount(0);
  // Backspace ở đầu dòng 2 gộp với dòng 1; Esc rời vùng chữ rồi Ctrl Z hoàn tác.
  await sec.getByRole('textbox', { name: 'Dòng 2' }).click();
  await page.keyboard.press('Home');
  await page.keyboard.press('Backspace');
  await expect.poll(() => htmls(page)).toEqual(['Hello there I like cats']);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+z');
  await expect.poll(() => htmls(page)).toEqual(['Hello there', 'I like cats']);

  // Định dạng: bôi cả dòng rồi bấm Đậm.
  await sec.getByRole('textbox', { name: 'Dòng 2' }).click();
  await page.keyboard.press('Control+a');
  await sec.getByRole('button', { name: 'Đậm' }).click();
  await sec.getByRole('textbox', { name: 'Dòng 1' }).click();
  await expect.poll(() => htmls(page)).toEqual(['Hello there', '<b>I like cats</b>']);

  // Xóa dòng có chữ thì hỏi; thêm dòng trống.
  await sec.getByRole('button', { name: 'Xóa dòng 2' }).click();
  await expect(dialog(page)).toContainText('Xóa dòng script này?');
  await dialog(page).getByRole('button', { name: 'Xóa', exact: true }).click();
  expect(await htmls(page)).toEqual(['Hello there']);
  await sec.getByRole('button', { name: '+ Dòng' }).click();
  await page.keyboard.type('New line');
  await sec.getByRole('textbox', { name: 'Dòng 1' }).click();
  await expect.poll(() => htmls(page)).toEqual(['Hello there', 'New line']);
});

test('ngắt dòng có thời gian thì chia thời gian theo độ dài chữ', async ({ page }) => {
  await setup(page, { lines: [{ t0: 0, t1: 10, html: 'abcd efgh' }] });
  await selectInTree(page, 'Audio');
  const l1 = panel(page).getByRole('textbox', { name: 'Dòng 1' });
  await l1.click();
  await page.keyboard.press('Home');
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect
    .poll(() => lines(page))
    .toEqual([
      { t0: 0, t1: 5, html: 'abcd' },
      { t0: 5, t1: 10, html: 'efgh' },
    ]);
});

test('khi dạy: Audio có script thì bảng điều khiển có nút Script; khung 3:4, thanh phát, tô dòng, bấm dòng nhảy tới', async ({
  page,
}) => {
  await setup(page, { lines: LINES });
  await preview(page);
  const aud = frame(page).locator('[data-oid="o_aud"]');
  await aud.click();
  await aud.hover();
  const ctl = aud.getByTestId('audio-ctl');
  await expect(ctl).toBeVisible();
  await ctl.getByTestId('audio-script').click();

  await expect(qs(page)).toBeVisible();
  await expect(qs(page)).not.toHaveAttribute('data-full', '1');
  const box = await qs(page).locator('.lt-float__box').boundingBox();
  expect(Math.abs(box!.width / box!.height - 3 / 4)).toBeLessThan(0.02);
  await expect(qs(page).locator('[data-line]')).toHaveText(['Hello there', 'I like cats', 'Bye']);
  // Âm vẫn phát khi mở khung: dòng 1 được tô.
  await expect(qs(page).locator('[data-line="0"]')).toHaveAttribute('data-on', '1');

  // Bấm dòng 3: tua tới 4 giây, dòng 3 được tô.
  await qs(page).locator('[data-line="2"]').click();
  await expect.poll(async () => (await soundLog(page)).some((l: any) => l.t === 4)).toBe(true);
  await expect(qs(page).locator('[data-line="2"]')).toHaveAttribute('data-on', '1');

  // Dòng khác mờ hơn dòng đang đọc.
  await expect(qs(page).locator('[data-line="0"]')).toHaveAttribute('data-dim', '1');
  await expect(qs(page).locator('[data-line="2"]')).not.toHaveAttribute('data-dim', '1');

  // 0.6.20: Phát / Dừng là một nút; Tạm dừng chỉ bấm được khi đang phát, bấm lại thì Phát tiếp.
  await expect(qs(page).getByTestId('script-play')).toHaveCount(0);
  await qs(page).getByTestId('script-pause').click();
  await expect
    .poll(() => page.evaluate(() => (window as any).__scPlay.sound.isPaused()))
    .toBe(true);
  await expect(qs(page).getByTestId('script-pause')).toHaveAttribute('aria-label', 'Phát tiếp');
  await qs(page).getByTestId('script-pause').click();
  await expect
    .poll(() => page.evaluate(() => (window as any).__scPlay.sound.isPaused()))
    .toBe(false);
  await qs(page).getByTestId('script-stop').click();
  await expect.poll(() => page.evaluate(() => (window as any).__scPlay.sound.playing)).toBeNull();
  await expect(qs(page).locator('[data-line][data-on]')).toHaveCount(0);
  await expect(qs(page).getByTestId('script-stop')).toHaveCount(0);
  await expect(qs(page).getByTestId('script-play')).toBeVisible();
  await expect(qs(page).getByTestId('script-pause')).toBeDisabled();

  // Thanh thời gian dài hết bề ngang, đồng hồ nằm dưới thanh.
  const seek = await qs(page).getByTestId('script-seek').boundingBox();
  const clk = await qs(page).getByTestId('script-clock').boundingBox();
  const bar = await qs(page).getByTestId('script-bar').boundingBox();
  expect(seek!.width).toBeGreaterThan(bar!.width * 0.8);
  expect(clk!.y).toBeGreaterThanOrEqual(seek!.y + seek!.height - 1);

  // −A / A / +A đổi cỡ chữ của các dòng.
  const fsOf = () =>
    qs(page)
      .locator('[data-line="0"]')
      .evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  const base = await fsOf();
  await qs(page).getByTestId('script-zoom-in').click();
  expect(await fsOf()).toBeGreaterThan(base);
  await qs(page).getByTestId('script-zoom-reset').click();
  expect(await fsOf()).toBeCloseTo(base, 1);
  await qs(page).getByTestId('script-zoom-out').click();
  expect(await fsOf()).toBeLessThan(base);
  await qs(page).getByTestId('script-zoom-reset').click();

  await qs(page).getByTestId('script-play').click();
  await expect
    .poll(() => page.evaluate(() => (window as any).__scPlay.sound.playing))
    .toBe('o_aud');
  await qs(page).getByTestId('script-stop').click();
  await qs(page).getByTestId('script-reset').click();
  await expect
    .poll(() => page.evaluate(() => (window as any).__scPlay.sound.playing))
    .toBe('o_aud');

  // Toàn màn hình; Esc lùi từng tầng; khung đóng thì vẫn ở Xem trước.
  await qs(page).getByTestId('float-full').click();
  await expect(qs(page)).toHaveAttribute('data-full', '1');
  await page.keyboard.press('Escape');
  await expect(qs(page)).not.toHaveAttribute('data-full', '1');
  await page.keyboard.press('Escape');
  await expect(qs(page)).toHaveCount(0);
  await expect(page.getByTestId('player')).toBeVisible();
});

test('khi dạy: nút loa của Text có nút Script khi tệp có script; tệp không có script thì không', async ({
  page,
}) => {
  await setup(page, { lines: LINES }, [
    {
      id: 'o_txt',
      name: 'Chữ',
      type: 'text',
      x: 600,
      y: 300,
      w: 300,
      h: 100,
      text: 'Listen',
      audios: ['asset:a_tom'],
    },
  ]);
  await editCourse(
    page,
    `d.library.a_mute = { name: 'mute.wav', type: 'audio', src: ${JSON.stringify(wav(2))} };`,
  );
  await addObjects(page, [
    {
      id: 'o_txt2',
      name: 'Chữ 2',
      type: 'text',
      x: 600,
      y: 600,
      w: 300,
      h: 100,
      text: 'No script',
      audios: ['asset:a_mute'],
    },
  ]);
  await preview(page);
  const badge = frame(page).locator('[data-badge-btn="o_txt"]');
  await badge.click();
  await badge.hover();
  await frame(page).locator('[data-oid="o_txt"]').getByTestId('audio-script').click();
  await expect(qs(page)).toBeVisible();
  await page.getByTestId('float-close').click();
  await expect(qs(page)).toHaveCount(0);

  const badge2 = frame(page).locator('[data-badge-btn="o_txt2"]');
  await badge2.click();
  await badge2.hover();
  const ctl2 = frame(page).locator('[data-oid="o_txt2"]').getByTestId('audio-ctl');
  await expect(ctl2).toBeVisible();
  await expect(ctl2.getByTestId('audio-script')).toHaveCount(0);
});

test('khi dạy: script có thời gian từng từ thì tô từng từ của dòng đang đọc', async ({ page }) => {
  await setup(page, {
    lines: [{ t0: 0, t1: 8, html: 'one two three four' }],
    words: [
      { w: 'one', t0: 0, t1: 0.5 },
      { w: 'two', t0: 0.6, t1: 1 },
      { w: 'three', t0: 5, t1: 6 },
      { w: 'four', t0: 6.5, t1: 7.5 },
    ],
  });
  await preview(page);
  const aud = frame(page).locator('[data-oid="o_aud"]');
  await aud.click();
  await aud.hover();
  await aud.getByTestId('audio-script').click();
  await expect(qs(page).locator('[data-word]')).toHaveCount(4);
  await expect(qs(page).locator('[data-word][data-on]')).toHaveCount(1);
  await expect(qs(page).locator('[data-word="1"]')).toHaveAttribute('data-on', '1', {
    timeout: 3000,
  });
});

test('0.6.20: dòng có định dạng vẫn tô từng từ (từ lệch số thì ước lượng theo độ dài chữ)', async ({
  page,
}) => {
  await setup(page, {
    lines: [{ t0: 0, t1: 8, html: '<b>one</b> two <i>three</i> four' }],
    words: [
      { w: 'one', t0: 0, t1: 0.5 },
      { w: 'two', t0: 0.6, t1: 1 },
      { w: 'three', t0: 5, t1: 6 },
      { w: 'four', t0: 6.5, t1: 7.5 },
    ],
  });
  await preview(page);
  const aud = frame(page).locator('[data-oid="o_aud"]');
  await aud.click();
  await aud.hover();
  await aud.getByTestId('audio-script').click();
  await expect(qs(page).locator('[data-word]')).toHaveCount(4);
  // Định dạng của chữ còn nguyên.
  await expect(qs(page).locator('b', { hasText: 'one' })).toHaveCount(1);
  await expect(qs(page).locator('i', { hasText: 'three' })).toHaveCount(1);
  await expect(qs(page).locator('[data-word="1"]')).toHaveAttribute('data-on', '1', {
    timeout: 3000,
  });
});

test('0.6.20: script nhập tay (chưa có thời gian) chỉ hiển thị: không tô, không mờ, bấm dòng không nhảy', async ({
  page,
}) => {
  await setup(page, {
    lines: [
      { t0: 0, t1: 0, html: 'Hand line one' },
      { t0: 0, t1: 0, html: 'Hand line two' },
    ],
  });
  await preview(page);
  const aud = frame(page).locator('[data-oid="o_aud"]');
  await aud.click();
  await aud.hover();
  await aud.getByTestId('audio-script').click();
  await expect(qs(page).locator('[data-line]')).toHaveCount(2);
  // Âm đang phát nhưng không dòng nào được tô hay làm mờ.
  await page.waitForTimeout(1500);
  await expect
    .poll(() => page.evaluate(() => (window as any).__scPlay.sound.playing))
    .toBe('o_aud');
  await expect(qs(page).locator('[data-line][data-on]')).toHaveCount(0);
  await expect(qs(page).locator('[data-line][data-dim]')).toHaveCount(0);
  await expect(qs(page).locator('[data-line="1"]')).not.toHaveAttribute('role', 'button');
  const before = (await soundLog(page)).length;
  await qs(page).locator('[data-line="1"]').click();
  await page.waitForTimeout(300);
  expect((await soundLog(page)).length).toBe(before);
});
