// Phiên 20: bảng điều khiển của đối tượng Audio đang phát không bị khối khác (đứng sau trong thứ tự vẽ) che.
import { expect, test, type Page } from '@playwright/test';
import { addObjects, createCourse, editCourse } from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const frame = (page: Page) => page.getByTestId('play-frame');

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

test('Audio đang phát: bảng điều khiển nằm trên khối đứng sau nó (không bị che mất hover)', async ({
  page,
}) => {
  await editCourse(
    page,
    `d.library.a_tom = { name: 'tom.wav', type: 'audio', src: ${JSON.stringify(wav(8))} };`,
  );
  // Audio ở nửa trái khung (bảng mở sang phải); Hình thêm sau nên vẽ đè lên vùng bảng sẽ mở ra.
  await addObjects(page, [
    {
      id: 'o_aud',
      name: 'Audio',
      type: 'audio',
      x: 700,
      y: 200,
      w: 96,
      h: 96,
      config: { src: 'asset:a_tom' },
    },
    {
      id: 'o_pic',
      name: 'Hình',
      x: 820,
      y: 180,
      w: 500,
      h: 300,
      img: { items: [{ kind: 'color', color: 'token:color.card' }] },
    },
  ]);
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
  const aud = frame(page).locator('[data-oid="o_aud"]');
  await aud.click();
  await aud.hover();
  const ctl = aud.getByTestId('audio-ctl');
  await expect(ctl).toBeVisible();
  const topIsCtl = await ctl.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return !!hit && el.contains(hit);
  });
  expect(topIsCtl).toBe(true);
});
