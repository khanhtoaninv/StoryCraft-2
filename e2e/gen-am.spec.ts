// Đợt 0.6.24 (kiểm tay lần 4, F14; SPEC §12.4 bản 1.4): Tạo âm từ script cho đối tượng Audio.
// Dịch vụ OpenAI được giả lập bằng page.route nên kiểm không gọi mạng thật và không tốn phí.
import { expect, test, type Page } from '@playwright/test';
import { course, createCourse, dialog, objByName, pickFromSplit } from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const API = 'https://api.openai.com/v1/audio/speech';
const panel = (page: Page) => page.getByTestId('panel');
const tts = (page: Page) => panel(page).getByTestId('tts-section');

async function withKey(page: Page, consent = false) {
  await page.evaluate(
    (c) =>
      localStorage.setItem(
        'sc.stt',
        JSON.stringify({
          url: 'https://api.openai.com',
          key: 'sk-test-abcdefgh1234',
          ttsConsent: c,
        }),
      ),
    consent,
  );
}

test('F14: nhập chữ, chọn giọng, Tạo âm: hỏi đồng ý gửi chữ, gán tệp mp3 cho Audio, chữ thành script; hoàn tác một bước', async ({
  page,
}) => {
  await pickFromSplit(page, 'Media', 'Audio');
  await withKey(page);
  let body: Record<string, unknown> = {};
  let auth = '';
  await page.route(API, async (route) => {
    auth = route.request().headers()['authorization'] ?? '';
    body = JSON.parse(route.request().postData() ?? '{}');
    await route.fulfill({
      status: 200,
      contentType: 'audio/mpeg',
      headers: { 'access-control-allow-origin': '*' },
      body: Buffer.from('ID3-giả'),
    });
  });
  // 0.6.25: khối Tạo âm đóng sẵn, mở bằng nút "Tạo âm…" dưới nút tải âm lên.
  await panel(page).getByTestId('tts-open').click();
  await expect(tts(page).getByTestId('tts-generate')).toBeDisabled();
  await tts(page).getByLabel('Script đầu vào').fill('Hello, I am Tom.\nI like cats.');
  await expect(tts(page).getByTestId('tts-count')).toHaveText('29 / 4096');
  await tts(page).getByLabel('Giọng đọc').selectOption('nova');
  await tts(page).getByTestId('tts-generate').click();
  await expect(dialog(page)).toContainText('Gửi chữ tới OpenAI?');
  await dialog(page).getByRole('button', { name: 'Đồng ý, tạo âm' }).click();

  await expect(page.getByTestId('media-name')).toHaveText('Hello, I am Tom. I.mp3');
  expect(auth).toBe('Bearer sk-test-abcdefgh1234');
  expect(body).toEqual({
    model: 'tts-1',
    input: 'Hello, I am Tom.\nI like cats.',
    voice: 'nova',
    response_format: 'mp3',
  });
  const src = (await objByName(page, 'Audio')).config.src as string;
  expect(src).toMatch(/^asset:/);
  const a = (await course(page)).library[src.slice(6)];
  expect(a).toMatchObject({ type: 'audio' });
  expect(a.src).toMatch(/^data:audio\/mpeg;base64,/);
  // Chữ thành Script trình chiếu (script nhập tay, chưa có thời gian).
  expect(a.script.lines.map((l: { html: string }) => l.html)).toEqual([
    'Hello, I am Tom.',
    'I like cats.',
  ]);
  await expect(panel(page).getByTestId('script-lines').locator('li')).toHaveCount(2);
  expect(
    JSON.parse((await page.evaluate(() => localStorage.getItem('sc.stt'))) ?? '{}').ttsConsent,
  ).toBe(true);

  await page.keyboard.press('Control+z');
  expect((await objByName(page, 'Audio')).config.src ?? null).toBeNull();
});

test('F14: chữ dài hơn 4096 ký tự thì không bấm được, không gửi; có âm rồi thì hỏi trước khi thay', async ({
  page,
}) => {
  await pickFromSplit(page, 'Media', 'Audio');
  await withKey(page, true);
  let calls = 0;
  await page.route(API, async (route) => {
    calls++;
    await route.fulfill({
      status: 200,
      contentType: 'audio/mpeg',
      headers: { 'access-control-allow-origin': '*' },
      body: Buffer.from('ID3'),
    });
  });
  await panel(page).getByTestId('tts-open').click();
  const area = tts(page).getByLabel('Script đầu vào');
  await area.fill('a'.repeat(4097));
  await expect(tts(page).getByTestId('tts-count')).toHaveAttribute('data-over', '1');
  await expect(tts(page).getByTestId('tts-generate')).toBeDisabled();
  expect(calls).toBe(0);

  await page
    .getByTestId('media-file')
    .setInputFiles({ name: 'tom.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('ID3-cũ') });
  await expect(page.getByTestId('media-name')).toHaveText('tom.mp3');
  await area.fill('Hi there');
  await tts(page).getByTestId('tts-generate').click();
  await expect(dialog(page)).toContainText('Thay âm đang có?');
  await dialog(page).getByRole('button', { name: 'Thôi' }).click();
  expect(calls).toBe(0);
  await expect(page.getByTestId('media-name')).toHaveText('tom.mp3');
});
