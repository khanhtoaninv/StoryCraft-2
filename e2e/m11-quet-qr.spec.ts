// Mốc 11 đợt 4 (0.11.4): học sinh quét QR trên thẻ bằng webcam. Chromium dùng video giả (Y4M) có QR của
// học sinh A1 lớp 3A trường thử A (dữ liệu thử cố định), nên tệp video tạo được trước khi trình duyệt chạy.
import { existsSync } from 'node:fs';
import { learnLink } from '../src/core/rosterRules';
import { expect, test } from './fixtures';
import { as, BASE, seedOnce, writeQrY4m } from './m11Kit';

const VIDEO = 'test-results/m11-qr-webcam.y4m';
writeQrY4m(VIDEO, learnLink(BASE, '311111', 'st_a1'));

const local = '/opt/pw-browsers/chromium';
test.use({
  permissions: ['camera'],
  launchOptions: {
    executablePath: process.env.PW_CHROMIUM ?? (existsSync(local) ? local : undefined),
    args: [
      '--no-sandbox',
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--use-file-for-fake-video-capture=${VIDEO}`,
    ],
  },
});

test('quét QR trên thẻ bằng webcam: vào thẳng bước PIN của đúng học sinh', async ({ page }) => {
  await seedOnce();
  const gv = await as('gv-a@thu.local');
  // Id lớp thử là ngẫu nhiên: tìm lớp có mã 311111 rồi mở buổi (đang mở thì giữ buổi đó).
  const mine = (await gv.get('/schools/thu-a/my-classes')) as { id: string; joinCode: string }[];
  const c = mine.find((x) => x.joinCode === '311111')!;
  await gv.post(`/schools/thu-a/classes/${c.id}/live`);
  await gv.dispose();
  await page.request.post('/api/v1/dev/unlock', { data: { school: 'thu-a', student: 'st_a1' } });

  await page.goto('/#/hoc');
  await page.getByRole('button', { name: 'Quét QR trên thẻ' }).click();
  await expect(page.getByTestId('learn-scan')).toBeVisible();
  await expect(page.getByTestId('learn-who')).toContainText('Học sinh A1', { timeout: 15_000 });
  await page.getByLabel('PIN').fill('1234');
  await page.getByRole('button', { name: 'Vào lớp' }).click();
  await expect(page.getByTestId('learn-in')).toContainText('Học sinh A1');
});
