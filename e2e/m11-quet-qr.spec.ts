// Mốc 11 đợt 4 (0.11.4), mốc 12 đợt 6, bản 3.2 (D11: không thẻ đăng nhập): học sinh quét QR trên màn giáo
// viên bằng webcam. Chromium dùng video giả (Y4M); mã buổi chỉ có khi buổi đã mở nên tệp video ghi lại trong
// ca kiểm, trước khi trang mở camera (tệp tạm ở đầu tệp để trình duyệt có tệp lúc khởi động).
import { existsSync } from 'node:fs';
import { sessionLink } from '../src/core/rosterRules';
import { expect, test } from './fixtures';
import { as, BASE, seedOnce, writeQrY4m } from './m11Kit';

const VIDEO = 'test-results/m11-qr-webcam.y4m';
writeQrY4m(VIDEO, sessionLink(BASE, '000000'));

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

test('quét QR trên màn giáo viên bằng webcam: mở đúng danh sách buổi, chọn tên là vào', async ({
  page,
}) => {
  const data = await seedOnce();
  const gv = await as('gv-a@thu.local');
  // Mở buổi Live Course lớp 3A của trường thử A (đang mở thì giữ buổi đó) để có mã buổi; QR mang mã đó.
  const { joinCode } = await gv.post(`/schools/thu-a/classes/${data.schools[0].classId}/live`, {
    liveMode: 'live_course',
  });
  await gv.dispose();
  writeQrY4m(VIDEO, sessionLink(BASE, joinCode));

  await page.goto('/#/hoc');
  await page.getByRole('button', { name: 'Quét QR trên màn hình giáo viên' }).click();
  await expect(page.getByTestId('learn-names')).toContainText('Học sinh A1', { timeout: 15_000 });
  await page.getByRole('button', { name: 'Học sinh A1' }).click();
  await page.getByRole('button', { name: 'Vào buổi' }).click();
  await expect(page.getByTestId('learn-in')).toContainText('Học sinh A1');
});
