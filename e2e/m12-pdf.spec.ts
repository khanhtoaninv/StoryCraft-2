// PDF tương tác (SPEC §11.7 "PDF"): soạn (vẽ ô Điền, gõ đáp án, hoàn tác, lưu, xóa nhanh) và màn Dạy (bước, lùi,
// trang, trang đôi, bút tạm, hết phiếu, thoát). Phiếu PDF dựng bằng pdf-lib ngay trong kiểm.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { createHash } from 'node:crypto';
import { PDFDocument } from 'pdf-lib';
import { expect, test, type Page } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

async function makePdf(pages = 2): Promise<Uint8Array> {
  const d = await PDFDocument.create();
  for (let i = 1; i <= pages; i++) {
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

/** Tệp tải lên kho của người dùng (PUT theo mã băm), trả về mô tả tệp cho ô media. */
async function upload(page: Page, bytes: Buffer, name: string, mime: string) {
  const hash = createHash('sha256').update(bytes).digest('hex');
  const r = await page.request.put(`/api/v1/lib/blobs/${hash}`, {
    headers: { 'content-type': 'application/octet-stream' },
    data: bytes,
  });
  expect(r.status()).toBe(200);
  return { hash, size: bytes.length, name, mime };
}
/** PNG 1×1 và WAV im lặng 1 giây, đủ để trình duyệt nạp. */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
function wav(seconds = 1): Buffer {
  const rate = 8000;
  const n = rate * seconds;
  const b = Buffer.alloc(44 + n);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + n, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate, 28);
  b.writeUInt16LE(1, 32);
  b.writeUInt16LE(8, 34);
  b.write('data', 36);
  b.writeUInt32LE(n, 40);
  b.fill(128, 44);
  return b;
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
  // Tự lưu: không cần bấm; máy chủ nhận đủ sau chừng 1 giây.
  await expect(page.getByTestId('pdf-save')).toHaveCount(0);
  await expect
    .poll(async () => {
      const saved = (await gv.get(`/lib/items/${id}/interactive`)) as any;
      return (saved.data ?? saved).pages[0]?.regions?.length;
    })
    .toBe(1);
  const saved = (await gv.get(`/lib/items/${id}/interactive`)) as any;
  const regs = (saved.data ?? saved).pages[0].regions;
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
  await expect(page.getByTestId('q-del')).toHaveCount(0);
  await page.getByTestId('q-more').click();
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

test('dạy: bước, lùi, trang, ô tới trang, hết phiếu, dạy lại, trang đôi, thoát', async ({
  page,
}) => {
  const { gv, id } = await setup(page);
  await gv.put(`/lib/items/${id}/interactive`, { data: DATA });
  await page.goto(`/#/pf/${id}`);
  await expect(page.getByTestId('pdf-play')).toBeVisible();
  await expect(page.getByTestId('pdf-count')).toContainText('0 / 4');
  await expect(page.getByTestId('pdf-fill')).toHaveAttribute('data-shown', '0');
  await page.keyboard.press('Space');
  await expect(page.getByTestId('pdf-fill')).toHaveAttribute('data-shown', '1');
  await expect(page.getByTestId('pdf-fill')).toContainText('has lived');
  await page.keyboard.press('Space');
  await expect(page.getByTestId('pdf-ring')).toHaveAttribute('data-shown', '1');
  await page.keyboard.press('Backspace');
  await expect(page.getByTestId('pdf-ring')).toHaveAttribute('data-shown', '0');
  await page.keyboard.press('.');
  await expect(page.getByTestId('pdf-goto')).toHaveValue('2');
  await page.keyboard.press(',');
  await expect(page.getByTestId('pdf-goto')).toHaveValue('1');
  // Ô tới trang (0.13.10): gõ số rồi Enter.
  await page.getByTestId('pdf-goto').fill('2');
  await page.getByTestId('pdf-goto').press('Enter');
  await expect(page.getByTestId('pdf-goto')).toHaveValue('2');
  await page.getByTestId('pdf-goto').fill('1');
  await page.getByTestId('pdf-goto').press('Enter');
  await expect(page.getByTestId('pdf-goto')).toHaveValue('1');
  for (let i = 0; i < 6; i++) await page.keyboard.press('Space');
  await expect(page.getByText('Hết phiếu')).toBeVisible();
  await page.keyboard.press('Shift+Home');
  await expect(page.getByTestId('pdf-count')).toContainText('0 / 4');
  await page.getByTestId('pdf-mode').click();
  await expect(page.getByTestId('pdf-mode')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.pf-page')).toHaveCount(2);
  await page.getByTestId('pdf-mode-one').click();
  await expect(page.locator('.pf-page')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('pdf-play')).toHaveCount(0);
  await gv.dispose();
});

test('dạy thử PDF (0.13.10): có thanh Trình chiếu và ngăn Quản lớp, thanh PDF không có Thoát, Bút, Xóa nét', async ({
  page,
}) => {
  const { gv, id } = await setup(page);
  await gv.put(`/lib/items/${id}/interactive`, { data: DATA });
  await page.goto(`/#/day-thu/${id}`);
  await expect(page.getByTestId('pdf-play')).toBeVisible();
  // Hai tai (Trình chiếu, Quản lớp) không bị trang PDF che; kéo thanh lên thì thanh Trình chiếu cũng không bị che.
  await expect(page.getByTestId('teach-ear')).toBeVisible();
  await expect(page.getByTestId('teach-ear2')).toBeVisible();
  const covered = (tid: string) =>
    page.getByTestId(tid).evaluate((el) => {
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return !(hit && el.contains(hit));
    });
  for (const tid of ['teach-ear', 'teach-ear2'])
    expect(await covered(tid), `${tid} bị che`).toBe(false);
  await page.getByTestId('teach-ear').click();
  await expect.poll(() => covered('teach-bar'), { message: 'teach-bar bị che' }).toBe(false);
  await page.getByTestId('teach-ear2').click();
  await expect(page.getByTestId('teach-drawer')).toBeVisible();
  const bar = page.getByTestId('pdf-bar');
  await expect(bar).toBeVisible();
  await expect(bar.getByRole('button', { name: 'Thoát' })).toHaveCount(0);
  for (const gone of ['Bút', 'Xóa nét', 'Toàn trang'])
    await expect(bar.getByRole('button', { name: gone, exact: true })).toHaveCount(0);
  await expect(bar.getByText('Làm nổi chỗ đang nói')).toHaveCount(0);
  await expect(bar.getByText('Chiếu vùng nhìn')).toBeVisible();
  await expect(page.getByTestId('pdf-goto')).toHaveValue('1');
  await gv.dispose();
});

test('dạy: bấm vào chỗ đáp án chưa hiện để hiện, bấm lần nữa để ẩn', async ({ page }) => {
  const { gv, id } = await setup(page);
  await gv.put(`/lib/items/${id}/interactive`, { data: DATA });
  await page.goto(`/#/pf/${id}`);
  const fill = page.getByTestId('pdf-fill');
  await expect(fill).toHaveAttribute('data-shown', '0');
  await fill.click();
  await expect(fill).toHaveAttribute('data-shown', '1');
  await fill.click();
  await expect(fill).toHaveAttribute('data-shown', '0');
  await gv.dispose();
});

test('dạy: ảnh phóng to ở giữa màn hình, nằm gọn trong khung nhìn', async ({ page }) => {
  const { gv, id } = await setup(page);
  const file = await upload(page, PNG, 'a.png', 'image/png');
  const data = {
    v: 1,
    pages: [
      { ...PAGE(1), media: [{ id: 'm_i', kind: 'image', x: 0.3, y: 0.4, w: 0.3, h: 0.2, file }] },
    ],
  };
  await gv.put(`/lib/items/${id}/interactive`, { data });
  await page.goto(`/#/pf/${id}`);
  await page.getByTestId('pdf-image').click();
  const img = page.getByTestId('pdf-image-box').locator('img');
  await expect(img).toBeVisible();
  const vp = page.viewportSize()!;
  const b = (await img.boundingBox())!;
  expect(Math.abs(b.x + b.width / 2 - vp.width / 2)).toBeLessThan(4);
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(vp.width);
  expect(b.y + b.height).toBeLessThanOrEqual(vp.height);
  await page.keyboard.press('Escape');
  await gv.dispose();
});

test('soạn: Ảnh, Audio, Video gộp một nút Audio ▾; ô có icon', async ({ page }) => {
  const { gv, id } = await setup(page);
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await expect(page.getByTestId('pdf-page')).toBeVisible();
  await page.getByTestId('tool-media').click();
  await page.getByTestId('tool-audio').click();
  await page.getByTestId('tool-media').click();
  await page.getByTestId('tool-video').click();
  const marks = page.getByTestId('pdf-media-mark');
  await expect(marks).toHaveCount(2);
  await expect(marks.nth(0).locator('svg')).toHaveCount(1);
  await expect(marks.nth(1).locator('svg')).toHaveCount(1);
  await expect(marks.nth(1)).not.toContainText('Video');
  await expect(marks.nth(1).locator('svg')).toBeVisible();
  await expect(page.getByTestId('pane-media')).toBeVisible();
  await gv.dispose();
});

test('Audio: nhập script ở panel; lúc dạy bấm nghe, rê chuột hiện thanh, mở Script', async ({
  page,
}) => {
  const { gv, id } = await setup(page);
  const file = await upload(page, wav(2), 'a.wav', 'audio/wav');
  const data = {
    v: 1,
    pages: [
      {
        ...PAGE(1),
        media: [{ id: 'm_a', kind: 'audio', x: 0.4, y: 0.5, w: 0.075, h: 0.052, file }],
      },
    ],
  };
  await gv.put(`/lib/items/${id}/interactive`, { data });
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await expect(page.getByTestId('pdf-page')).toBeVisible();
  await page.getByTestId('tab-media').click();
  await page.getByTestId('pdf-media-row').first().click();
  await expect(page.getByTestId('script-section')).toBeVisible();
  await page.getByTestId('script-paste').click();
  await page.getByRole('alertdialog').getByRole('textbox').fill('Hello there.\nHow are you?');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Lưu script' }).click();
  await expect(page.getByTestId('script-lines').locator('li')).toHaveCount(2);
  await expect(page.getByTestId('pdf-dirty')).toHaveText('Đã tự lưu');
  await expect
    .poll(async () => {
      const saved = (await gv.get(`/lib/items/${id}/interactive`)) as any;
      return !!(saved.data ?? saved).pages[0]?.media?.[0]?.script;
    })
    .toBe(true);
  await page.goto(`/#/pf/${id}`);
  const btn = page.getByTestId('pdf-audio');
  await expect(btn).toBeVisible();
  await expect(page.getByTestId('pdf-audio-bar')).toHaveCount(0);
  await btn.click();
  await btn.hover();
  await expect(page.getByTestId('pdf-audio-bar')).toBeVisible();
  await page.getByTestId('pdf-audio-script').click();
  await expect(page.getByTestId('pdf-script')).toBeVisible();
  const vp = page.viewportSize()!;
  const fb = (await page.locator('.lt-float__box').boundingBox())!;
  expect(Math.abs(fb.x + fb.width / 2 - vp.width / 2)).toBeLessThan(4);
  expect(Math.abs(fb.y + fb.height / 2 - vp.height / 2)).toBeLessThan(4);
  await expect(page.getByTestId('script-play').or(page.getByTestId('script-stop'))).toBeVisible();
  await gv.dispose();
});

test('Panel: tab không số; Media chia khối Ảnh, Video, Audio; Tải lên thêm ô; Gen Audio có script', async ({
  page,
}) => {
  const { gv, id } = await setup(page);
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await expect(page.getByTestId('pdf-page')).toBeVisible();
  const tabs = page.getByTestId('pdf-panel').getByRole('tab');
  await expect(tabs).toHaveText(['Vùng chọn', 'Đáp án', 'Media', 'Trang']);
  await page.getByTestId('tab-media').click();
  const blocks = page.locator('[data-testid^="mblock-"]');
  await expect(blocks).toHaveCount(3);
  await expect(blocks.nth(0)).toHaveAttribute('data-testid', 'mblock-image');
  await expect(blocks.nth(1)).toHaveAttribute('data-testid', 'mblock-video');
  await expect(blocks.nth(2)).toHaveAttribute('data-testid', 'mblock-audio');
  for (const k of ['image', 'video', 'audio'])
    await expect(page.getByTestId(`media-upload-${k}`)).toBeVisible();
  // Tải lên ở khối Ảnh: thêm một ô ảnh có tệp.
  await page.getByTestId('media-upload-image').click();
  await page.getByTestId('media-file').setInputFiles({
    name: 'a.png',
    mimeType: 'image/png',
    buffer: PNG,
  });
  await expect(blocks.nth(0).getByTestId('pdf-media-row')).toHaveCount(1);
  // Gen Audio (giả lập dịch vụ): nhập script, Gen → ô Audio có tệp và script 2 dòng.
  await page.evaluate(() => localStorage.setItem('sc.ai.consent', JSON.stringify({ tts: true })));
  await page.route('**/api/v1/lib/items/*/speech', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'audio/wav',
      headers: { 'access-control-allow-origin': '*' },
      body: wav(2),
    }),
  );
  await page.getByTestId('media-gen').click();
  await page.getByLabel('Script để đọc').fill('Hello there.\nHow are you?');
  await page.getByTestId('media-gen-run').click();
  await expect(blocks.nth(2).getByTestId('pdf-media-row')).toHaveCount(1);
  await expect(page.getByTestId('script-lines').locator('li')).toHaveCount(2);
  await gv.dispose();
});

test('Panel: kéo thả đổi thứ tự bước; không còn nút Lên / Xuống', async ({ page }) => {
  const { gv, id } = await setup(page);
  await gv.put(`/lib/items/${id}/interactive`, { data: DATA });
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await expect(page.getByTestId('pdf-page')).toBeVisible();
  await page.getByTestId('tab-ans').click();
  const rows = page.getByTestId('pdf-step-row');
  await expect(rows).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Lên một bước' })).toHaveCount(0);
  await expect(rows.nth(0)).toHaveAttribute('data-id', 'r_1a');
  await rows.nth(0).dragTo(rows.nth(1));
  await expect(rows.nth(0)).toHaveAttribute('data-id', 'r_1b');
  await page.getByTestId('tab-pages').click();
  await expect(page.getByTestId('page-up')).toHaveCount(0);
  await gv.dispose();
});

test('soạn: Ctrl+lăn zoom; Alt+kéo nhân đôi; Ctrl+C / V cả ô media; Tải lên gán vào ô đang chọn', async ({
  page,
}) => {
  const { gv, id } = await setup(page);
  await gv.put(`/lib/items/${id}/interactive`, { data: DATA });
  await page.goto(`/#/thu-vien/${id}/phieu`);
  const pg = page.getByTestId('pdf-page');
  await expect(pg).toBeVisible();
  // Zoom bằng Ctrl + lăn chuột.
  const w0 = (await pg.boundingBox())!.width;
  const c = (await pg.boundingBox())!;
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -300);
  await page.keyboard.up('Control');
  await expect.poll(async () => (await pg.boundingBox())!.width).toBeGreaterThan(w0 * 1.3);
  await page.keyboard.press('Control+0');
  await expect.poll(async () => Math.round((await pg.boundingBox())!.width)).toBe(Math.round(w0));
  // Nút Audio rồi Ctrl+C / V: có 2 ô.
  await page.getByTestId('tool-media').click();
  await page.getByTestId('tool-audio').click();
  await expect(page.getByTestId('pdf-media-mark')).toHaveCount(1);
  await page.keyboard.press('Control+c');
  await page.keyboard.press('Control+v');
  await expect(page.getByTestId('pdf-media-mark')).toHaveCount(2);
  // Alt + kéo: giữ bản gốc, thêm bản sao.
  const m = page.getByTestId('pdf-media-mark').first();
  const b = (await m.boundingBox())!;
  await page.keyboard.down('Alt');
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 60, b.y + b.height / 2 + 60, { steps: 5 });
  await page.mouse.up();
  await page.keyboard.up('Alt');
  await expect(page.getByTestId('pdf-media-mark')).toHaveCount(3);
  // Tải lên ở khối Ảnh khi đang chọn ô Ảnh: gán vào ô đó, không thêm ô.
  await page.getByTestId('tab-media').click();
  await page.getByTestId('media-add-image').click();
  await expect(page.getByTestId('mblock-image').getByTestId('pdf-media-row')).toHaveCount(1);
  await page.getByTestId('media-upload-image').click();
  await page
    .getByTestId('media-file')
    .setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByTestId('mblock-image').getByText('a.png')).toBeVisible();
  await expect(page.getByTestId('mblock-image').getByTestId('pdf-media-row')).toHaveCount(1);
  await gv.dispose();
});

test('soạn: chỉ một tay nắm ở góc phải dưới; kéo co giãn cả nhóm; không khung xanh', async ({
  page,
}) => {
  const { gv, id } = await setup(page);
  await gv.put(`/lib/items/${id}/interactive`, { data: DATA });
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await expect(page.getByTestId('pdf-page')).toBeVisible();
  await page.getByRole('listitem').filter({ hasText: 'Đánh dấu' }).click();
  await expect(page.getByTestId('pdf-handle')).toHaveCount(1);
  await expect(page.locator('.pe-handle')).toHaveCount(1);
  const ring = page.getByTestId('pdf-rg-ring');
  const b0 = (await ring.boundingBox())!;
  const w0 = b0.width;
  const h = (await page.getByTestId('pdf-handle').boundingBox())!;
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
  await page.mouse.down();
  await page.mouse.move(h.x + h.width / 2 + 60, h.y + h.height / 2 + 20, { steps: 5 });
  await expect(page.locator('.pe-sizetag')).toBeVisible();
  await page.mouse.up();
  await expect(page.locator('.pe-sizetag')).toHaveCount(0);
  const b1 = (await ring.boundingBox())!;
  expect(b1.width).toBeGreaterThan(w0 + 30);
  expect(b1.height).toBeGreaterThan(b0.height + 4);
  expect(Math.abs(b1.x - b0.x)).toBeLessThan(1.5);
  expect(Math.abs(b1.y - b0.y)).toBeLessThan(1.5);
  // Chọn cả nhóm (Ctrl+A): vẫn một tay nắm.
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+a');
  await expect(page.locator('.pe-handle')).toHaveCount(1);
  await gv.dispose();
});

test('soạn: thanh công cụ một hàng, phím tắt nằm ở tooltip; Shift khóa phương kéo', async ({
  page,
}) => {
  const { gv, id } = await setup(page);
  await gv.put(`/lib/items/${id}/interactive`, { data: DATA });
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await expect(page.getByTestId('pdf-page')).toBeVisible();
  const tools = page.getByRole('toolbar', { name: 'Công cụ' });
  const ys = await tools
    .locator(':scope > button, :scope > div > button')
    .evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(ys).size).toBe(1);
  await expect(page.getByTestId('tool-fill')).toHaveAttribute('title', /^Điền [(]F[)]/);
  await expect(page.getByTestId('tool-fill')).toHaveText('Điền');
  await expect(page.getByTestId('pdf-find')).toHaveText('');
  await expect(page.getByTestId('pdf-paste')).toHaveText('');
  await expect(page.getByTestId('tool-media')).toContainText('Audio');
  await page.getByTestId('tool-media').click();
  await expect(page.getByTestId('tool-media-menu').getByRole('menuitem')).toHaveText([
    'Ảnh',
    'Audio',
    'Video',
  ]);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('tool-media-menu')).toHaveCount(0);
  // Shift + kéo ô: chỉ dời theo một phương.
  const ring = page.getByTestId('pdf-rg-ring');
  const b0 = (await ring.boundingBox())!;
  await page.getByRole('listitem').filter({ hasText: 'Đánh dấu' }).click();
  await page.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2);
  await page.keyboard.down('Shift');
  await page.mouse.down();
  await page.mouse.move(b0.x + b0.width / 2 + 60, b0.y + b0.height / 2 + 25, { steps: 6 });
  await page.mouse.up();
  await page.keyboard.up('Shift');
  const b1 = (await ring.boundingBox())!;
  expect(b1.x - b0.x).toBeGreaterThan(30);
  expect(Math.abs(b1.y - b0.y)).toBeLessThan(1.5);
  await gv.dispose();
});

test('soạn: thanh Trang dưới màn; ô vuông số; xem 2 trang ghép 1–2, sửa được cả hai', async ({
  page,
}) => {
  const { gv, id } = await setup(page);
  await gv.put(`/lib/items/${id}/interactive`, { data: DATA });
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await expect(page.getByTestId('pdf-page')).toBeVisible();
  const stage = (await page.getByTestId('pdf-stage').boundingBox())!;
  const bar = (await page.getByTestId('pdf-page-no').boundingBox())!;
  expect(bar.y).toBeGreaterThan(stage.y + stage.height - 2);
  await expect(page.getByTestId('pdf-ptab-1')).toHaveText('1');
  await expect(page.getByTestId('pdf-page-alt')).toHaveCount(0);
  await page.getByTestId('pdf-view-2').click();
  await expect(page.getByTestId('pdf-page-alt')).toBeVisible();
  // Bấm ô ở trang 2 (trang còn lại): chọn được ngay, Panel theo trang đó.
  const alt = page.getByTestId('pdf-page-alt');
  await expect(alt.locator('[data-testid="pdf-rg-ring"]')).toHaveCount(1);
  const r = (await alt.locator('[data-testid="pdf-rg-ring"]').boundingBox())!;
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
  await expect(page.getByTestId('pdf-ptab-2')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.pe-sel')).toHaveCount(1);
  await page.getByTestId('pdf-view-1').click();
  await expect(page.getByTestId('pdf-page-alt')).toHaveCount(0);
  await gv.dispose();
});

test('soạn: Tô màu chọn Hình khối / tròn / tự do và màu tự do; mũi tên dịch ô; thanh Trang < > ; zoom', async ({
  page,
}) => {
  const { gv, id } = await setup(page);
  await gv.put(`/lib/items/${id}/interactive`, { data: DATA });
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await expect(page.getByTestId('pdf-page')).toBeVisible();
  // Menu công cụ nằm giữa khung.
  const tools = (await page.getByRole('toolbar', { name: 'Công cụ' }).boundingBox())!;
  const first = (await page.getByTestId('tool-select').boundingBox())!;
  expect(first.x - tools.x).toBeGreaterThan(20);
  // Tô màu: 3 hình + màu tự do.
  await page.getByTestId('tool-paint').click();
  await expect(page.getByTestId('paint-forms').getByRole('button')).toHaveCount(3);
  const ov = (await page.getByTestId('pdf-overlay').boundingBox())!;
  await page.getByTestId('paint-form-ellipse').click();
  await page.mouse.move(ov.x + ov.width * 0.5, ov.y + ov.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(ov.x + ov.width * 0.7, ov.y + ov.height * 0.6, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByTestId('pdf-rg-paint')).toHaveCount(1);
  await expect(page.getByTestId('pdf-rg-paint').locator('.pe-paint')).toHaveCSS(
    'border-radius',
    /50%|px/,
  );
  await page.getByTestId('paint-form-free').click();
  await page.mouse.move(ov.x + ov.width * 0.2, ov.y + ov.height * 0.6);
  await page.mouse.down();
  for (const [fx, fy] of [
    [0.3, 0.6],
    [0.32, 0.7],
    [0.25, 0.75],
    [0.2, 0.7],
  ])
    await page.mouse.move(ov.x + ov.width * fx, ov.y + ov.height * fy, { steps: 3 });
  await expect(page.getByTestId('pdf-free-draft')).toBeVisible();
  await page.mouse.up();
  await expect(page.getByTestId('pdf-rg-paint')).toHaveCount(2);
  await expect(page.getByTestId('pdf-rg-paint').nth(1).locator('polygon')).toHaveCount(1);
  await page.getByTestId('q-more').click();
  await page.getByTestId('q-color-custom').fill('#123456');
  await expect(page.getByTestId('pdf-rg-paint').nth(1).locator('polygon')).toHaveAttribute(
    'fill',
    '#123456',
  );
  // Mũi tên dịch ô đã chọn 1 px; Shift 10 px.
  await page.getByTestId('tool-select').click();
  const ring = page.getByTestId('pdf-rg-ring');
  await ring.click({ force: true });
  const b0 = (await ring.boundingBox())!;
  await page.keyboard.press('ArrowRight');
  const b1 = (await ring.boundingBox())!;
  expect(b1.x - b0.x).toBeGreaterThan(0.3);
  await page.keyboard.press('Shift+ArrowDown');
  const b2 = (await ring.boundingBox())!;
  expect(b2.y - b1.y).toBeGreaterThan(3);
  // Thanh Trang: < > đổi trang; hai trang đang hiện đều đen.
  await expect(page.getByTestId('pdf-prev')).toBeDisabled();
  await page.getByTestId('pdf-next').click();
  await expect(page.getByTestId('pdf-ptab-2')).toHaveAttribute('aria-selected', 'true');
  await page.getByTestId('pdf-view-2').click();
  await expect(page.getByTestId('pdf-ptab-1')).toHaveClass(/is-on/);
  await expect(page.getByTestId('pdf-ptab-2')).toHaveClass(/is-on/);
  // Zoom: thanh trượt và Vừa chiều dọc.
  await page.getByTestId('pdf-view-1').click();
  await page.getByTestId('pdf-zoom').fill('200');
  await expect(page.getByTestId('pdf-stage')).toHaveAttribute('data-zoom', '2.00');
  await page.getByTestId('pdf-zoom-fit').click();
  const st = (await page.getByTestId('pdf-stage').boundingBox())!;
  const pg = (await page.getByTestId('pdf-page').boundingBox())!;
  expect(pg.height).toBeLessThanOrEqual(st.height + 1);
  expect(pg.height).toBeGreaterThan(st.height - 40);
  // Không rung: phóng vượt khung, kích thước trang giữ yên giữa hai lần đo.
  await page.getByTestId('pdf-zoom').fill('120');
  await page.waitForTimeout(300);
  const s1 = (await page.getByTestId('pdf-page').boundingBox())!;
  await page.waitForTimeout(300);
  const s2 = (await page.getByTestId('pdf-page').boundingBox())!;
  expect(s2.width).toBeCloseTo(s1.width, 0);
  await gv.dispose();
});

test('Sửa PDF: vào thẳng màn đặt ô, thanh đầu có tên sửa ngay, trạng thái lưu, menu ⋯, Xem thử về đúng trang', async ({
  page,
}) => {
  const { gv, id } = await setup(page);
  await gv.put(`/lib/items/${id}/interactive`, { data: DATA });
  // Không còn màn thông tin riêng: địa chỉ cũ chuyển thẳng sang màn đặt ô.
  await page.goto(`/#/thu-vien/${id}/sua`);
  await expect(page).toHaveURL(new RegExp(`#/thu-vien/${id}/phieu$`));
  await expect(page.getByTestId('pdf-page')).toBeVisible();
  await expect(page.getByTestId('edit-pdf-card')).toHaveCount(0);
  await expect(page.getByTestId('pdf-save')).toHaveCount(0);
  // Thanh đầu: Thoát, tên sửa ngay (tự lưu), trạng thái, Hoàn tác, Làm lại, ⋯, Xem thử.
  await expect(page.getByTestId('pdf-back')).toBeVisible();
  await expect(page.getByTestId('pdf-dirty')).toHaveText('Đã tự lưu');
  await page.getByTestId('pdf-title').fill('Tên tự lưu');
  await expect
    .poll(async () => ((await gv.get(`/lib/items/${id}`)) as any).title)
    .toBe('Tên tự lưu');
  await expect(page.getByTestId('pdf-undo')).toBeDisabled();
  await expect(page.getByTestId('pdf-redo')).toBeDisabled();
  await page.getByTestId('pdf-more').click();
  await expect(page.getByTestId('pdf-info')).toHaveText('Thông tin…');
  await expect(page.getByTestId('pdf-replace')).toHaveText('Đổi tệp…');
  await expect(page.getByTestId('pdf-copy')).toHaveText('Nhân bản');
  // Thông tin: mô tả và tag lưu ngay.
  await page.getByTestId('pdf-info').click();
  const dlg = page.getByRole('alertdialog');
  await dlg.getByLabel('Mô tả ngắn').fill('Mô tả mới');
  await dlg.getByLabel(/^Tag/).fill('a, b');
  await dlg.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect
    .poll(async () => {
      const it = (await gv.get(`/lib/items/${id}`)) as any;
      return [it.description, (it.tags ?? []).join(',')];
    })
    .toEqual(['Mô tả mới', 'a,b']);
  // Xem thử mở màn dạy ở trang đang soạn; thoát về đúng màn đặt ô và đúng trang.
  await page.getByTestId('pdf-next').click();
  await expect(page.getByTestId('pdf-ptab-2')).toHaveAttribute('aria-selected', 'true');
  await page.getByTestId('pdf-teach').click();
  await expect(page.getByTestId('pdf-play')).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`#/day-thu/${id}`));
  if ((await page.getByTestId('teach-ear').getAttribute('aria-expanded')) !== 'true')
    await page.getByTestId('teach-ear').click();
  await page.getByTestId('bar-exit').click();
  await expect(page).toHaveURL(new RegExp(`#/thu-vien/${id}/phieu$`));
  await expect(page.getByTestId('pdf-ptab-2')).toHaveAttribute('aria-selected', 'true');
  await gv.dispose();
});

test('Sửa PDF: Đổi tệp ở menu ⋯ hỏi trước, bỏ phần đã đặt, dựng lại theo tệp mới', async ({
  page,
}) => {
  const { gv, id } = await setup(page);
  await gv.put(`/lib/items/${id}/interactive`, { data: DATA });
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await expect(page.getByTestId('pdf-rg-fill')).toHaveCount(1);
  await page.getByTestId('pdf-more').click();
  await page.getByTestId('pdf-replace').click();
  await page.getByTestId('pdf-replace-file').setInputFiles({
    name: 'moi.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from(await makePdf(3)),
  });
  const ask = page.getByRole('alertdialog');
  await expect(ask).toContainText('Đổi tệp PDF?');
  await ask.getByRole('button', { name: 'Đổi tệp', exact: true }).click();
  await expect(page.getByTestId('pdf-ptab-3')).toBeVisible();
  await expect(page.getByTestId('pdf-rg-fill')).toHaveCount(0);
  await gv.dispose();
});

test('soạn 2 trang: kéo ô đáp án từ trang này sang trang kia; trang đang thao tác có viền', async ({
  page,
}) => {
  const { gv, id } = await setup(page);
  await gv.put(`/lib/items/${id}/interactive`, { data: DATA });
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await expect(page.getByTestId('pdf-page')).toBeVisible();
  await expect(page.getByTestId('pdf-page')).not.toHaveClass(/is-act/);
  await page.getByTestId('pdf-view-2').click();
  await expect(page.getByTestId('pdf-page')).toHaveClass(/is-act/);
  const fill = page.getByTestId('pdf-page').getByTestId('pdf-rg-fill');
  const f = (await fill.boundingBox())!;
  const alt = (await page.getByTestId('pdf-page-alt').boundingBox())!;
  await page.mouse.move(f.x + f.width / 2, f.y + f.height / 2);
  await page.mouse.down();
  await page.mouse.move(alt.x + alt.width / 2, alt.y + alt.height / 2, { steps: 8 });
  await expect(page.getByTestId('pdf-page-alt')).toHaveClass(/is-drop/);
  await page.mouse.up();
  // Ô sang trang 2 (nay là trang thao tác): trang 2 có 2 ô Điền, trang 1 còn 0.
  await expect(page.getByTestId('pdf-ptab-2')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('pdf-page').getByTestId('pdf-rg-fill')).toHaveCount(2);
  await expect(page.getByTestId('pdf-page-alt').getByTestId('pdf-rg-fill')).toHaveCount(0);
  await expect
    .poll(async () => {
      const s = (await gv.get(`/lib/items/${id}/interactive`)) as any;
      const p = (s.data ?? s).pages;
      return [p[0].regions.length, p[1].regions.length];
    })
    .toEqual([1, 3]);
  await gv.dispose();
});

test('soạn: Xóa ô trống chỉ trong trang đang thao tác (chỉ ô Điền chưa đáp án, giữ ô Đánh dấu)', async ({
  page,
}) => {
  const { gv, id } = await setup(page);
  const pg = (n: number) => ({
    n,
    views: [],
    media: [],
    regions: [
      { id: `a${n}`, kind: 'fill', x: 0.1, y: 0.1, w: 0.2, h: 0.03, step: 1, text: 'has lived' },
      { id: `b${n}`, kind: 'fill', x: 0.1, y: 0.2, w: 0.2, h: 0.03, step: 2, text: '' },
      { id: `c${n}`, kind: 'ring', x: 0.1, y: 0.3, w: 0.1, h: 0.03, step: 3 },
      { id: `d${n}`, kind: 'ring', x: 0.1, y: 0.4, w: 0.1, h: 0.03, step: 4, label: 'Đúng' },
    ],
  });
  await gv.put(`/lib/items/${id}/interactive`, { data: { v: 1, pages: [pg(1), pg(2)] } });
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await page.getByTestId('pdf-view-2').click();
  await expect(page.getByTestId('pdf-page-alt')).toBeVisible();
  await page.getByTestId('pdf-clear-empty').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa', exact: true }).click();
  const act = page.getByTestId('pdf-page');
  await expect(act.locator('[data-testid^="pdf-rg-"]')).toHaveCount(3);
  await expect(act.getByTestId('pdf-rg-fill')).toContainText('has lived');
  await expect(page.getByTestId('pdf-page-alt').locator('[data-testid^="pdf-rg-"]')).toHaveCount(4);
  await gv.dispose();
});

test('soạn: menu nhanh thu gọn có nút S đưa ô Đánh dấu về cỡ S; nút Video 36 × 27', async ({
  page,
}) => {
  const { gv, id } = await setup(page);
  const data = {
    v: 1,
    pages: [
      {
        n: 1,
        views: [],
        regions: [{ id: 'r1', kind: 'ring', x: 0.2, y: 0.2, w: 0.2, h: 0.1, step: 1 }],
        media: [{ id: 'm1', kind: 'video', x: 0.5, y: 0.5, w: 0.075, h: 0.052 }],
      },
    ],
  };
  await gv.put(`/lib/items/${id}/interactive`, { data });
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await page.getByRole('listitem').filter({ hasText: 'Đánh dấu' }).click();
  const ring = page.getByTestId('pdf-rg-ring');
  const paper = (await page.getByTestId('pdf-page').boundingBox())!;
  await page.getByTestId('q-quick-s').click();
  await expect
    .poll(async () => (await ring.boundingBox())!.height / paper.height)
    .toBeCloseTo(18 / 848, 2);
  await page.getByTestId('q-more').click();
  await expect(page.getByTestId('q-quick-s')).toHaveCount(0);
  const btn = (await page.getByTestId('pdf-media-mark').locator('.pe-mb').boundingBox())!;
  expect(btn.height / btn.width).toBeCloseTo(0.75, 1);
  const x = (await page.getByTestId('pdf-media-del').boundingBox())!;
  expect(x.x + x.width / 2).toBeGreaterThan(btn.x + btn.width);
  expect(x.y + x.height / 2).toBeLessThan(btn.y);
  await gv.dispose();
});

test('soạn: Khối Ảnh có nút x xóa; hàng panel có nút 6 chấm', async ({ page }) => {
  const { gv, id } = await setup(page);
  const data = {
    v: 1,
    pages: [
      {
        n: 1,
        views: [],
        regions: [],
        media: [{ id: 'm1', kind: 'image', x: 0.2, y: 0.2, w: 0.3, h: 0.2 }],
      },
    ],
  };
  await gv.put(`/lib/items/${id}/interactive`, { data });
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await expect(page.getByTestId('pdf-media-mark')).toHaveCount(1);
  await page.getByTestId('pdf-media-del').click();
  await expect(page.getByTestId('pdf-media-mark')).toHaveCount(0);
  await gv.dispose();
});

/** Vẽ một ô Điền ở trang đang mở. */
async function drawFill(page: Page, y: number, text: string) {
  const pg = page.getByTestId('pdf-page');
  await expect(pg).toBeVisible();
  await page.keyboard.press('f');
  const box = (await pg.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * (y + 0.03), { steps: 6 });
  await page.mouse.up();
  const input = page.getByTestId('pdf-fill-input');
  await input.fill(text);
  await input.press('Enter');
}
const savedTexts = async (gv: any, id: string) => {
  const r = (await gv.get(`/lib/items/${id}/interactive`)) as any;
  return (r.data.pages[0]?.regions ?? []).map((x: any) => x.text);
};

test('soạn: mất mạng thì giữ trên máy; có mạng lại tự lưu', async ({ page, context }) => {
  const { gv, id } = await setup(page);
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await expect(page.getByTestId('pdf-page')).toBeVisible();
  await context.setOffline(true);
  await drawFill(page, 0.3, 'offline');
  await expect(page.getByTestId('pdf-dirty')).toHaveText('Mất mạng · đã giữ trên máy');
  await expect(page.getByTestId('pdf-retry')).toBeVisible();
  expect(await savedTexts(gv, id)).toEqual([]);
  await context.setOffline(false);
  await expect(page.getByTestId('pdf-dirty')).toHaveText('Đã tự lưu');
  expect(await savedTexts(gv, id)).toEqual(['offline']);
  await gv.dispose();
});

test('soạn: bản đã đổi nơi khác thì không đè; lưu thành bản sao', async ({ page }) => {
  const { gv, id } = await setup(page);
  await page.goto(`/#/thu-vien/${id}/phieu`);
  await expect(page.getByTestId('pdf-page')).toBeVisible();
  await gv.put(`/lib/items/${id}/interactive`, { data: DATA });
  await drawFill(page, 0.5, 'cua toi');
  const ask = page.getByRole('alertdialog');
  await expect(ask).toContainText('Bản đã đổi ở nơi khác');
  expect(await savedTexts(gv, id)).toEqual(['has lived', undefined]);
  await ask.getByRole('button', { name: 'Lưu thành bản sao' }).click();
  await expect(page).not.toHaveURL(new RegExp(id));
  await expect(page.getByTestId('pdf-rg-fill')).toContainText('cua toi');
  expect(await savedTexts(gv, id)).toEqual(['has lived', undefined]);
  await gv.dispose();
});
