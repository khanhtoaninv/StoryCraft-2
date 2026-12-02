// Nhận ảnh từ ngoài vào ô ảnh (thả tệp, dán Ctrl V): ô ảnh bìa của Audio nhận ảnh thả và ảnh dán;
// tệp không phải ảnh bị bỏ qua; dán khi con trỏ không ở ô ảnh thì không vào ô.
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { freshSchool, loginPage } from './m11Kit';

const PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAD0lEQVR42mP8z8Dwn4EBAAz+Av6l3uGfAAAAAElFTkSuQmCC';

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

async function openAudio(page: Page) {
  const s = await freshSchool();
  await loginPage(page, s.teacher.email);
  await page.goto('about:blank');
  await page.goto('/#/kho/cua-toi');
  await expect(page.getByTestId('lib-create')).toBeVisible();
  await page.getByTestId('lib-file').setInputFiles({
    name: `nghe-${Math.random().toString(36).slice(2, 8)}.wav`,
    mimeType: 'audio/wav',
    buffer: wav(5),
  });
  await expect(page.getByTestId('audio-editor')).toBeVisible();
  await page.getByRole('tab', { name: 'Ảnh' }).click();
  await expect(page.getByTestId('audio-image-pick')).toBeVisible();
}

/** Thả một tệp lên phần tử (sự kiện kéo thả thật của trình duyệt, tệp dựng trong trang). */
async function dropOn(page: Page, testId: string, name: string, type: string, b64: string) {
  await page.evaluate(
    ([id, n, t, data]) => {
      const el = document.querySelector(`[data-testid="${id}"]`)!;
      const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
      const dt = new DataTransfer();
      dt.items.add(new File([bytes], n, { type: t }));
      for (const type2 of ['dragenter', 'dragover', 'drop'])
        el.dispatchEvent(
          new DragEvent(type2, { dataTransfer: dt, bubbles: true, cancelable: true }),
        );
    },
    [testId, name, type, b64],
  );
}

/** Dán một ảnh từ bảng tạm vào trang (sự kiện paste có clipboardData thật). */
async function pasteImage(page: Page) {
  await page.evaluate((data) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const dt = new DataTransfer();
    dt.items.add(new File([bytes], 'dan.png', { type: 'image/png' }));
    document.activeElement?.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }),
    );
  }, PNG_B64);
}

test('thả ảnh từ ngoài vào ô ảnh bìa Audio; tệp không phải ảnh bị bỏ qua', async ({ page }) => {
  test.setTimeout(60_000);
  await openAudio(page);
  await dropOn(page, 'audio-image-pick', 'ghi-chu.txt', 'text/plain', 'aGk=');
  await expect(page.getByTestId('audio-image')).toHaveCount(0);
  await dropOn(page, 'audio-image-pick', 'a.png', 'image/png', PNG_B64);
  await expect(page.getByTestId('audio-image')).toBeVisible();
});

test('dán ảnh khi con trỏ đang ở ô ảnh bìa Audio thì ảnh vào ô', async ({ page }) => {
  test.setTimeout(60_000);
  await openAudio(page);
  await page.getByTestId('audio-image-pick').hover();
  await pasteImage(page);
  await expect(page.getByTestId('audio-image')).toBeVisible();
});
