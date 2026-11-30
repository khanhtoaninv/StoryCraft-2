// PDF tương tác (SPEC §11.7 "PDF"): soạn (vẽ ô Điền, gõ đáp án, hoàn tác, lưu, xóa nhanh) và màn Dạy (bước, lùi,
// trang, trang đôi, bút tạm, hết phiếu, thoát). Phiếu PDF dựng bằng pdf-lib ngay trong kiểm.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { createHash } from 'node:crypto';
import { PDFDocument } from 'pdf-lib';
import { expect, test, type Page } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

async function makePdf(): Promise<Uint8Array> {
  const d = await PDFDocument.create();
  for (let i = 1; i <= 2; i++) {
    const p = d.addPage([595, 842]);
    p.drawText(`Phieu so ${i}: She ____ in Hanoi since 2010.`, { x: 50, y: 760, size: 18 });
  }
  return d.save();
}

async function setup(page: Page) {
  const s = await freshSchool();
  const gv = await as(s.teacher.email);
  await loginPage(page, s.teacher.email);
  const bytes = await makePdf();
  const hash = createHash('sha256').update(bytes).digest('hex');
  const up = await page.request.put(`/api/v1/lib/blobs/${hash}`, {
    headers: { 'content-type': 'application/octet-stream' },
    data: Buffer.from(bytes),
  });
  expect(up.status()).toBe(200);
  const item = (await gv.post('/lib/items', {
    kind: 'pdf',
    title: `Phiếu ${hash.slice(0, 5)}`,
    file: { hash, size: bytes.length, name: 'phieu.pdf', mime: 'application/pdf' },
  })) as any;
  return { gv, id: item.id as string };
}

const PAGE = (n: number) => ({
  n,
  views: [{ id: `v_${n}`, x: 0.02, y: 0.05, w: 0.96, h: 0.3 }],
  regions: [
    { id: `r_${n}a`, kind: 'fill', x: 0.1, y: 0.1, w: 0.2, h: 0.03, step: 1, text: 'has lived' },
    { id: `r_${n}b`, kind: 'ring', x: 0.1, y: 0.2, w: 0.1, h: 0.03, step: 2 },
  ],
  media: [],
});
const DATA = { v: 1, pages: [PAGE(1), PAGE(2)] };

test('soạn: vẽ ô Điền, gõ đáp án, hoàn tác / làm lại, lưu', async ({ page }) => {
  const { gv, id } = await setup(page);
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await expect(page.getByTestId('pdf-edit')).toBeVisible();
  const pg = page.getByTestId('pdf-page');
  await expect(pg).toBeVisible();
  await expect(page.getByTestId('pdf-page-no')).toContainText('1');
  await page.keyboard.press('f');
  await expect(page.getByTestId('tool-fill')).toHaveAttribute('aria-pressed', 'true');
  const box = (await pg.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.3);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.33, { steps: 6 });
  await page.mouse.up();
  const input = page.getByTestId('pdf-fill-input');
  await expect(input).toBeVisible();
  await input.fill('has lived');
  await input.press('Enter');
  await expect(page.getByTestId('pdf-rg-fill')).toHaveCount(1);
  await expect(page.getByTestId('pdf-dirty')).toHaveText('Chưa lưu');
  await page.keyboard.press('Escape');
  // Hoàn tác từng bước (vẽ ô, rồi gõ chữ) đến khi hết ô; làm lại cùng số lần thì ô và chữ trở về.
  let n = 0;
  while (n < 4 && (await page.getByTestId('pdf-rg-fill').count()) > 0) {
    await page.getByTestId('pdf-undo').click();
    n++;
  }
  await expect(page.getByTestId('pdf-rg-fill')).toHaveCount(0);
  for (let i = 0; i < n; i++) await page.getByTestId('pdf-redo').click();
  await expect(page.getByTestId('pdf-rg-fill')).toHaveCount(1);
  await expect(page.getByTestId('pdf-rg-fill')).toContainText('has lived');
  await page.getByTestId('pdf-save').click();
  await expect(page.getByTestId('pdf-dirty')).toHaveText('');
  const saved = (await gv.get(`/lib/items/${id}/interactive`)) as any;
  const regs = (saved.data ?? saved).pages[0].regions;
  expect(regs.length).toBe(1);
  expect(regs[0].kind).toBe('fill');
  expect(regs[0].text).toBe('has lived');
  await gv.dispose();
});

test('soạn: xóa nhanh rồi hoàn tác; Ctrl+A, Delete, Ctrl+Z', async ({ page }) => {
  const { gv, id } = await setup(page);
  await gv.put(`/lib/items/${id}/interactive`, { data: DATA });
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await expect(page.getByTestId('pdf-rg-fill')).toHaveCount(1);
  await expect(page.getByTestId('pdf-rg-ring')).toHaveCount(1);
  await page.getByRole('listitem').filter({ hasText: 'Đánh dấu' }).click();
  await expect(page.getByTestId('pdf-quick')).toBeVisible();
  await page.getByTestId('q-del').click();
  await expect(page.getByTestId('pdf-rg-ring')).toHaveCount(0);
  await page.getByTestId('pdf-undo').click();
  await expect(page.getByTestId('pdf-rg-ring')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Delete');
  await expect(page.getByTestId('pdf-rg-fill')).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('pdf-rg-fill')).toHaveCount(1);
  await gv.dispose();
});

test('dạy: bước, lùi, trang, hết phiếu, dạy lại, trang đôi, bút tạm, thoát', async ({ page }) => {
  const { gv, id } = await setup(page);
  await gv.put(`/lib/items/${id}/interactive`, { data: DATA });
  await page.goto(`/#/pf/${id}`);
  await expect(page.getByTestId('pdf-play')).toBeVisible();
  await expect(page.getByTestId('pdf-count')).toContainText('0 / 4');
  await expect(page.getByTestId('pdf-fill')).toHaveAttribute('data-shown', '0');
  await page.keyboard.press('Space');
  await expect(page.getByTestId('pdf-count')).toContainText('1 / 4');
  await expect(page.getByTestId('pdf-fill')).toHaveAttribute('data-shown', '1');
  await expect(page.getByTestId('pdf-fill')).toContainText('has lived');
  await page.keyboard.press('Space');
  await expect(page.getByTestId('pdf-ring')).toHaveAttribute('data-shown', '1');
  await page.keyboard.press('Backspace');
  await expect(page.getByTestId('pdf-ring')).toHaveAttribute('data-shown', '0');
  await page.keyboard.press('.');
  await expect(page.getByTestId('pdf-pages')).toContainText('2/2');
  await page.keyboard.press(',');
  await expect(page.getByTestId('pdf-pages')).toContainText('1/2');
  for (let i = 0; i < 6; i++) await page.keyboard.press('Space');
  await expect(page.getByText('Hết phiếu')).toBeVisible();
  await page.keyboard.press('Shift+Home');
  await expect(page.getByTestId('pdf-count')).toContainText('0 / 4');
  await page.keyboard.press('d');
  await expect(page.getByTestId('pdf-pages')).toContainText('1–2/2');
  await page.keyboard.press('d');
  await page.keyboard.press('p');
  const pen = page.getByTestId('pdf-pen');
  await expect(pen).toBeVisible();
  const b = (await pen.boundingBox())!;
  await page.mouse.move(b.x + 50, b.y + 50);
  await page.mouse.down();
  await page.mouse.move(b.x + 150, b.y + 90, { steps: 5 });
  await page.mouse.up();
  const ink = () =>
    pen.evaluate((c: HTMLCanvasElement) =>
      c
        .getContext('2d')!
        .getImageData(0, 0, c.width, c.height)
        .data.some((v, i) => i % 4 === 3 && v > 0),
    );
  expect(await ink()).toBe(true);
  await page.keyboard.press('x');
  expect(await ink()).toBe(false);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('pdf-play')).toHaveCount(0);
  await gv.dispose();
});
