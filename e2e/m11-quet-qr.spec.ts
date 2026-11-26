// Mốc 11 đợt 4 (0.11.4), mốc 12 đợt 6, bản 3.2 (D11: không thẻ đăng nhập): học sinh quét QR trên màn giáo
// viên bằng webcam. Chromium dùng video giả (Y4M); mã buổi chỉ có khi buổi đã mở nên tệp video ghi lại trong
// ca kiểm, trước khi trang mở camera (tệp tạm ở đầu tệp để trình duyệt có tệp lúc khởi động).
import { existsSync } from 'node:fs';
import { sessionLink } from '../src/core/rosterRules';
import { expect, test } from './fixtures';
import { BASE, writeQrY4m } from './m11Kit';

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

test('quét QR trên màn giáo viên bằng webcam: đọc ra mã buổi và mở danh sách buổi đó', async ({
  page,
}) => {
  // Video giả chỉ nạp được lúc trình duyệt khởi động, nên QR mang một mã buổi cố định không có thật: ca này chứng
  // minh đọc QR → tới bước mở buổi (báo mã không đúng); vào buổi thật bằng mã + chọn tên đã có ở m11-hoc-sinh.
  await page.goto('/#/hoc');
  await page.getByRole('button', { name: 'Quét QR trên màn hình giáo viên' }).click();
  await expect(page.getByTestId('learn-msg')).toContainText('Mã buổi không đúng', {
    timeout: 15_000,
  });
});
