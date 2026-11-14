// Đợt 0.6.16 (SPEC §12.4): nhập khóa OpenAI và tự sinh script cho tệp âm. Dịch vụ OpenAI được giả lập
// bằng page.route nên kiểm không gọi mạng thật và không tốn phí.
import { expect, test, type Page } from '@playwright/test';
import { course, courseMenu, createCourse, dialog, objByName, pickFromSplit } from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu course đọc từ cửa kiểm không có kiểu */

const API = 'https://api.openai.com/v1/audio/transcriptions';
const panel = (page: Page) => page.getByTestId('panel');
const VERBOSE = {
  text: 'Hello, I am Tom. I like cats.',
  segments: [
    { start: 0, end: 1.6, text: ' Hello, I am Tom.' },
    { start: 1.6, end: 3.2, text: ' I like cats.' },
  ],
  words: [{ word: 'Hello', start: 0, end: 0.4 }],
};

async function audioWithFile(page: Page) {
  await pickFromSplit(page, 'Media', 'Audio');
  await page
    .getByTestId('media-file')
    .setInputFiles({ name: 'tom.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('ID3-giả') });
  await expect(page.getByTestId('media-name')).toHaveText('tom.mp3');
  const a = await objByName(page, 'Audio');
  return a.config.src.slice(6) as string;
}

async function saveKey(page: Page, key: string) {
  await dialog(page).getByLabel('Khóa API').fill(key);
  await dialog(page).getByRole('button', { name: 'Lưu khóa', exact: true }).click();
}

test('nhập khóa ở Menu course: chỉ lưu trong trình duyệt, che khi hiện lại, không vào course', async ({
  page,
}) => {
  await courseMenu(page, 'Khóa OpenAI (tạo script)…');
  await expect(dialog(page).getByLabel('Khóa API')).toHaveAttribute('type', 'password');
  await saveKey(page, 'sk-test-abcdefgh1234');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('sc.stt') ?? 'null'));
  expect(stored).toMatchObject({ key: 'sk-test-abcdefgh1234', url: 'https://api.openai.com' });
  expect(JSON.stringify(await course(page))).not.toContain('sk-test-abcdefgh1234');

  await audioWithFile(page);
  await expect(panel(page).getByTestId('stt-key')).toContainText('sk-…1234');
});

test('Tạo script: hỏi đồng ý lần đầu, gửi tệp tới OpenAI, lưu script vào tài nguyên âm, hoàn tác được', async ({
  page,
}) => {
  const assetId = await audioWithFile(page);
  let calls = 0;
  let auth = '';
  let body = '';
  await page.route(API, async (route) => {
    calls++;
    auth = route.request().headers()['authorization'] ?? '';
    body = route.request().postData() ?? '';
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify(VERBOSE),
    });
  });
  // Chưa có khóa: bấm Tạo script thì mở hộp nhập khóa trước.
  await panel(page).getByTestId('script-generate').click();
  await saveKey(page, 'sk-test-abcdefgh1234');
  await expect(dialog(page)).toContainText('Gửi âm thanh tới OpenAI?');
  await dialog(page).getByRole('button', { name: 'Đồng ý, tạo script' }).click();

  await expect(panel(page).getByTestId('script-lines').locator('li')).toHaveCount(2);
  expect(calls).toBe(1);
  expect(auth).toBe('Bearer sk-test-abcdefgh1234');
  expect(body).toContain('whisper-1');
  expect(body).toContain('verbose_json');
  const lib = (await course(page)).library[assetId];
  expect(lib.script.lines).toEqual([
    { t0: 0, t1: 1.6, html: 'Hello, I am Tom.' },
    { t0: 1.6, t1: 3.2, html: 'I like cats.' },
  ]);
  expect(lib.script.words).toEqual([{ w: 'Hello', t0: 0, t1: 0.4 }]);

  await page.keyboard.press('Control+z');
  expect((await course(page)).library[assetId].script).toBeUndefined();
});

test('khóa sai: báo lỗi, không lưu script, mở lại hộp nhập khóa', async ({ page }) => {
  const assetId = await audioWithFile(page);
  await page.evaluate(() =>
    localStorage.setItem(
      'sc.stt',
      JSON.stringify({ url: 'https://api.openai.com', key: 'sk-sai-00000000', consent: true }),
    ),
  );
  await page.route(API, (route) =>
    route.fulfill({
      status: 401,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: '{"error":{"message":"bad key"}}',
    }),
  );
  await panel(page).getByTestId('script-generate').click();
  await expect(page.getByText(/Khóa API không đúng/)).toBeVisible();
  await expect(dialog(page).getByLabel('Khóa API')).toBeVisible();
  expect((await course(page)).library[assetId].script).toBeUndefined();
});

test('Xóa script luôn hỏi; Đổi khóa / Xóa khóa', async ({ page }) => {
  const assetId = await audioWithFile(page);
  await page.evaluate((id) => {
    const sc = (window as any).__sc;
    sc.store.edit('kiểm', (d: any) => {
      d.library[id].script = { lines: [{ t0: 0, t1: 1, html: 'Hi' }] };
    });
  }, assetId);
  await expect(panel(page).getByTestId('script-lines').locator('li')).toHaveCount(1);
  // 0.6.20: có script thì nút Tạo script thành Xóa script; các dòng nằm trong card viền mờ.
  await expect(panel(page).getByTestId('script-generate')).toHaveCount(0);
  await expect(panel(page).getByTestId('script-card')).toHaveCSS('border-top-style', 'solid');
  await panel(page).getByTestId('script-clear').click();
  await expect(dialog(page)).toContainText('Xóa script?');
  await dialog(page).getByRole('button', { name: 'Xóa', exact: true }).click();
  expect((await course(page)).library[assetId].script).toBeUndefined();
  await expect(panel(page).getByTestId('script-clear')).toHaveCount(0);
  await expect(panel(page).getByTestId('script-generate')).toHaveText('Tạo script');

  await panel(page).getByRole('button', { name: 'Nhập khóa…' }).click();
  await saveKey(page, 'sk-test-abcdefgh1234');
  await panel(page).getByRole('button', { name: 'Đổi khóa…' }).click();
  await dialog(page).getByRole('button', { name: 'Xóa khóa' }).click();
  await dialog(page).getByRole('button', { name: 'Xóa', exact: true }).click();
  expect(await page.evaluate(() => localStorage.getItem('sc.stt'))).toBeNull();
  await expect(panel(page).getByTestId('stt-key')).toContainText('Chưa có khóa OpenAI');
});
