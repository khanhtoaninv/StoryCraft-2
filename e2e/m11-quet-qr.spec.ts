// Mốc 11 đợt 4 (0.11.4), mốc 12 đợt 6: học sinh quét QR trên thẻ bằng webcam thay cho chọn tên (P6: QR thẻ
// chứa trường + mã học sinh). Chromium dùng video giả (Y4M) có QR thẻ của học sinh A1 trường thử A (dữ liệu
// thử cố định), nên tệp video tạo được trước khi trình duyệt chạy.
import { existsSync } from 'node:fs';
import { cardLink } from '../src/core/rosterRules';
import { expect, test } from './fixtures';
import { as, BASE, seedOnce, writeQrY4m } from './m11Kit';

const VIDEO = 'test-results/m11-qr-webcam.y4m';
writeQrY4m(VIDEO, cardLink(BASE, 'thu-a', 'st_a1'));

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

test('nhập mã buổi rồi quét QR trên thẻ bằng webcam: vào thẳng bước PIN của đúng học sinh', async ({
  page,
}) => {
  const data = await seedOnce();
  const gv = await as('gv-a@thu.local');
  // Mở buổi lớp 3A của trường thử A (đang mở thì giữ buổi đó) để có mã buổi.
  const { joinCode } = await gv.post(`/schools/thu-a/classes/${data.schools[0].classId}/live`);
  await gv.dispose();
  await page.request.post('/api/v1/dev/unlock', { data: { school: 'thu-a', student: 'st_a1' } });

  await page.goto('/#/hoc');
  await page.getByLabel('Mã buổi').fill(joinCode);
  await page.getByRole('button', { name: 'Tiếp' }).click();
  await expect(page.getByTestId('learn-names')).toBeVisible();
  await page.getByRole('button', { name: 'Quét thẻ' }).click();
  await expect(page.getByTestId('learn-scan')).toBeVisible();
  await expect(page.getByTestId('learn-who')).toContainText('Học sinh A1', { timeout: 15_000 });
  await page.getByLabel('PIN').fill('1234');
  await page.getByRole('button', { name: 'Vào buổi' }).click();
  await expect(page.getByTestId('learn-in')).toContainText('Học sinh A1');
});
