// Mốc 10 · 0.10.27: Card Đọc (thảo luận phiên 39 trong LICH-SU.md): Nội dung cuộn trong khung riêng (ảnh, nhãn,
// tiêu đề, nút loa đứng yên), 3 chế độ phát âm Đoạn / Câu / Từ, nút loa trước tiêu đề, khung nổi "Từ mới".
import { expect, test, type Page } from './fixtures';
import { canvas, cardPart, createCourse, editCourse, tool } from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

const library = (page: Page) => page.getByTestId('template-library');
const frame = (page: Page) => page.getByTestId('play-frame');
const LONG = Array.from(
  { length: 14 },
  (_, i) => `Sentence number ${i + 1} is here. It has a second part too.`,
).join('\\n');

/** Tệp WAV im lặng dài `sec` giây (để phát khoảng thời gian thật trong trình duyệt). */
function silentWav(sec: number): string {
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
  return `data:audio/wav;base64,${b.toString('base64')}`;
}

async function insertRead(page: Page, preset = 'read-vertical') {
  await createCourse(page);
  await tool(page, 'Content Card').click();
  await library(page).getByRole('tab', { name: 'Card Đọc', exact: true }).click();
  await library(page).locator(`button.cl-item[data-preset="${preset}"]`).click();
  await expect(library(page)).toHaveCount(0);
}
const setCard = (page: Page, src: string) =>
  editCourse(
    page,
    `for (const sc of d.scenes) for (const sl of sc.slides) for (const l of sl.layers)
       for (const o of l.objects) if (o.type === 'contentCard') { const c = o.card; ${src} }`,
  );
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
}

test('Card Đọc: có trong thư viện, nút loa đứng trước tiêu đề', async ({ page }) => {
  await insertRead(page);
  const card = canvas(page).locator('.lc[data-card="read"]').first();
  await expect(card).toBeVisible();
  const row = card.locator('.lc-row').first();
  const first = await row.evaluate((e) => e.firstElementChild?.getAttribute('data-part'));
  expect(first).toBe('aud');
  await expect(card.getByTestId('read-body')).toBeVisible();
});

test('Card Đọc: chữ dài thì chỉ phần Nội dung cuộn, tiêu đề đứng yên (khi soạn và khi dạy)', async ({
  page,
}) => {
  await insertRead(page);
  await setCard(page, `c.text.body = '${LONG}';`);
  const check = async (root: ReturnType<typeof canvas>) => {
    const body = root.locator('.lc[data-card="read"]').first().getByTestId('read-body');
    const m = await body.evaluate((e) => ({
      oy: getComputedStyle(e).overflowY,
      over: e.scrollHeight > e.clientHeight + 4,
    }));
    expect(m.oy).toBe('auto');
    expect(m.over).toBe(true);
    // Mọi đoạn vẫn hiện (không bị ẩn bớt khi tràn).
    await expect(body.locator('.lc-read__p')).toHaveCount(14);
    const title = root.locator('.lc[data-card="read"] [data-part="title"]').first();
    const y0 = await title.evaluate((e) => e.getBoundingClientRect().top);
    await body.evaluate((e) => (e.scrollTop = 200));
    expect(await body.evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
    expect(await title.evaluate((e) => e.getBoundingClientRect().top)).toBeCloseTo(y0, 0);
  };
  await check(canvas(page));
  await preview(page);
  await check(frame(page));
});

test('Card Đọc: chế độ Câu: bấm một câu thì phát đúng khoảng thời gian của câu và tô câu đó', async ({
  page,
}) => {
  await insertRead(page);
  const wav = silentWav(4);
  await editCourse(
    page,
    `d.library.a_r = { name: 'r.wav', type: 'audio', src: '${wav}', script: { lines: [{ t0: 0, t1: 4, html: 'x' }],
       words: [['One',0],['two',0.5],['three',1],['Four',2],['five',2.5],['six',3]].map(([w,t]) => ({ w, t0: t, t1: t + 0.4 })) } };`,
  );
  await setCard(
    page,
    `c.text.body = 'One two three. Four five six.'; c.media = { ...(c.media || {}), aud: 'asset:a_r' }; c.read = { mode: 'sent' };`,
  );
  // Khi soạn: báo khớp thời gian đủ 6/6 từ.
  await canvas(page).locator('.lc[data-card="read"]').first().click();
  await cardPart(page, null);
  await expect(page.getByTestId('read-sync')).toContainText('6/6');
  await preview(page);
  const body = frame(page).getByTestId('read-body');
  await expect(body).toHaveAttribute('data-mode', 'sent');
  await body.locator('[data-s="1"]').click();
  await expect(body.locator('[data-s="1"][data-on]')).toBeVisible();
  await expect(body.locator('[data-s="0"][data-on]')).toHaveCount(0);
});

test('Card Đọc: chế độ Đoạn có vạch nhận biết; bấm đoạn thì tô đoạn', async ({ page }) => {
  await insertRead(page);
  const wav = silentWav(4);
  await editCourse(
    page,
    `d.library.a_r = { name: 'r.wav', type: 'audio', src: '${wav}', script: { lines: [{ t0: 0, t1: 4, html: 'x' }],
       words: [['One',0],['two',0.5],['Three',2],['four',2.5]].map(([w,t]) => ({ w, t0: t, t1: t + 0.4 })) } };`,
  );
  await setCard(
    page,
    `c.text.body = 'One two.\\nThree four.'; c.media = { ...(c.media || {}), aud: 'asset:a_r' }; c.read = { mode: 'para' };`,
  );
  await preview(page);
  const body = frame(page).getByTestId('read-body');
  const p1 = body.locator('[data-p="1"]');
  expect(await p1.evaluate((e) => parseFloat(getComputedStyle(e).borderLeftWidth))).toBeGreaterThan(
    0,
  );
  await p1.click();
  await expect(body.locator('[data-p="1"][data-on]')).toBeVisible();
});

test('Card Đọc: chế độ Từ: từ mới đánh dấu, bấm mở khung nổi "Từ mới", nút ✕ đóng; Panel Đánh dấu từ', async ({
  page,
}) => {
  await insertRead(page);
  await setCard(
    page,
    `c.text.body = 'Brackish water shrimp is tasty. I like shrimp.';
     c.read = { mode: 'word', vocab: [{ id: 'v1', word: 'shrimp', ipa: '/ʃrɪmp/', def: 'con tôm' }] };`,
  );
  // Khi soạn: Panel thêm từ mới bằng ô gõ.
  await canvas(page).locator('.lc[data-card="read"]').first().click();
  await cardPart(page, null);
  await page.getByTestId('vocab-add-input').fill('Brackish water');
  await page.getByTestId('vocab-add').click();
  await expect(page.getByTestId('vocab-item')).toHaveCount(2);
  const marked = canvas(page).getByTestId('read-body').locator('[data-v]');
  await expect(marked).toHaveCount(4);
  await preview(page);
  const body = frame(page).getByTestId('read-body');
  await body.locator('[data-v="v1"]').first().click();
  const note = frame(page).getByTestId('vocab-note');
  await expect(note).toBeVisible();
  await expect(note).toContainText('shrimp');
  await expect(note).toContainText('/ʃrɪmp/');
  await expect(note).toContainText('con tôm');
  await note.getByTestId('vocab-full').click();
  await expect(note).toHaveAttribute('data-full', '1');
  await note.getByTestId('vocab-close').click();
  await expect(frame(page).getByTestId('vocab-note')).toHaveCount(0);
  // Từ không phải từ mới thì không mở gì.
  await body.locator('[data-w="3"]').click();
  await expect(frame(page).getByTestId('vocab-note')).toHaveCount(0);
});

test('Card Đọc: Quick menu có nút chế độ phát âm', async ({ page }) => {
  await insertRead(page);
  await canvas(page).locator('.lc[data-card="read"]').first().click();
  await cardPart(page, null);
  const qm = page.getByTestId('quick-menu');
  await expect(qm.getByRole('button', { name: 'Chế độ phát âm' })).toBeVisible();
});
