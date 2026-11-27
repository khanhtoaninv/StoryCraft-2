// SPEC §12.4: tự sinh script cho tệp âm qua máy chủ. Đường của máy chủ được giả lập bằng page.route nên
// kiểm không gọi dịch vụ thật.
import { expect, test, type Page } from './fixtures';
import {
  course,
  createCourse,
  createCourseSignedIn,
  dialog,
  objByName,
  pickFromSplit,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourseSignedIn(page));

/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu course đọc từ cửa kiểm không có kiểu */

const API = '**/api/v1/ai/transcribe*';
const panel = (page: Page) => page.getByTestId('panel');
const SCRIPT = {
  lines: [
    { t0: 0, t1: 1.6, html: 'Hello, I am Tom.' },
    { t0: 1.6, t1: 3.2, html: 'I like cats.' },
  ],
  words: [{ w: 'Hello', t0: 0, t1: 0.4 }],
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

test('Tạo script: hỏi đồng ý lần đầu, gửi tệp qua máy chủ, lưu script vào tài nguyên âm, hoàn tác được', async ({
  page,
}) => {
  const assetId = await audioWithFile(page);
  let calls = 0;
  let url = '';
  await page.route(API, async (route) => {
    calls++;
    url = route.request().url();
    await route.fulfill({ json: { script: SCRIPT } });
  });
  await panel(page).getByTestId('script-generate').click();
  await expect(dialog(page)).toContainText('Gửi âm thanh tới OpenAI?');
  await dialog(page).getByRole('button', { name: 'Đồng ý, tạo script' }).click();

  await expect(panel(page).getByTestId('script-lines').locator('li')).toHaveCount(2);
  expect(calls).toBe(1);
  expect(url).toContain('name=tom.mp3');
  expect((await course(page)).library[assetId].script).toEqual(SCRIPT);

  await page.keyboard.press('Control+z');
  expect((await course(page)).library[assetId].script).toBeUndefined();
});

test('Admin chưa nhập khóa: báo rõ, không lưu script, không có ô nhập khóa', async ({ page }) => {
  const assetId = await audioWithFile(page);
  await page.route(API, (route) =>
    route.fulfill({ status: 503, json: { error: 'nokey', message: 'Admin chưa nhập khóa.' } }),
  );
  await expect(panel(page).getByTestId('stt-key')).toHaveCount(0);
  await panel(page).getByTestId('script-generate').click();
  await dialog(page).getByRole('button', { name: 'Đồng ý, tạo script' }).click();
  await expect(page.getByText(/Admin chưa nhập khóa/)).toBeVisible();
  await expect(dialog(page)).toHaveCount(0);
  expect((await course(page)).library[assetId].script).toBeUndefined();
});

test('Dùng trên máy (chưa đăng nhập): không có Tạo script, Tạo âm; khóa cũ trong trình duyệt bị xóa', async ({
  page,
}) => {
  await page.context().clearCookies();
  await page.evaluate(() => {
    localStorage.removeItem('sc.me');
    localStorage.setItem('sc.stt', '{"key":"cu"}');
  });
  await page.reload();
  expect(await page.evaluate(() => localStorage.getItem('sc.stt'))).toBeNull();
  await createCourse(page, 'Trên máy', { at: '/#/soan' });
  await audioWithFile(page);
  await expect(panel(page).getByTestId('ai-login').first()).toBeVisible();
  await expect(panel(page).getByTestId('script-generate')).toHaveCount(0);
  await expect(panel(page).getByTestId('tts-open')).toHaveCount(0);
  await expect(panel(page).getByTestId('script-paste')).toBeVisible();
});

test('Xóa script luôn hỏi', async ({ page }) => {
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
});
