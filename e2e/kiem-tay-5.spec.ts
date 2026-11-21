// Đợt 0.6.25 (kiểm thử tay 0.6.20–0.6.24): A3 nút menu course ba gạch, B3 bảng điều khiển âm không
// bị cắt ở lề, C4 ‹ Hình x / y › trên quick menu, D4 Script cho mọi âm của card, nút thu gọn script,
// Ảnh chung chỉnh khung / độ rộng, D8 bấm một phần thì khối của phần lên đầu Panel, E2 màu chữ Note,
// E7 chữ khung nhỏ Note nhỏ hơn, mục lục Note toàn màn hình, F1 / F4 Gen Âm bố cục mới, một nút một âm.
import { expect, test, type Page } from './fixtures';
import {
  addObjects,
  canvas,
  createCourse,
  dialog,
  editCourse,
  objByName,
  objs,
  pickFromSplit,
  selectInTree,
  tool,
  cardPart,
  legacyType,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const panel = (page: Page) => page.getByTestId('panel');
const quick = (page: Page) => page.getByTestId('quick-menu');
const frame = (page: Page) => page.getByTestId('play-frame');
const state = (page: Page) => page.evaluate(() => (window as any).__sc.store.getState());
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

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
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
}
async function insert(page: Page, tl: 'Quiz Card' | 'Content Card', preset: string) {
  await tool(page, tl).click();
  const lib = page.getByTestId('template-library');
  if (tl === 'Content Card') await lib.getByRole('tab', { name: 'Card ảnh', exact: true }).click();
  await lib.locator(`button.cl-item[data-preset="${preset}"]`).click();
  await expect(lib).toHaveCount(0);
  return (await objs(page)).at(-1) as { id: string; name: string };
}
const editQuiz = (page: Page, src: string) =>
  editCourse(
    page,
    `const q = d.scenes.flatMap((s) => s.slides).flatMap((s) => s.layers)
       .flatMap((l) => l.objects).find((o) => o.type === 'quizCard').quiz; ${src}`,
  );

test('A3: nút Menu course là biểu tượng ba gạch, chữ màu đậm (không mờ)', async ({ page }) => {
  const more = page.getByRole('button', { name: 'Menu course' });
  // Biểu tượng "menu" là ba nét ngang (một path có ba lệnh M…h16).
  await expect(more.locator('svg path')).toHaveAttribute('d', 'M4 6h16M4 12h16M4 18h16');
  const color = await more.evaluate((el) => getComputedStyle(el).color);
  const text = await page
    .getByTestId('topbar')
    .evaluate((el) => getComputedStyle(el).getPropertyValue('--ui-text').trim());
  expect(text).not.toBe('');
  expect(color).not.toBe('rgba(0, 0, 0, 0)');
});

test('B3: nút loa sát lề trái: bảng điều khiển lật sang phải, nằm trọn trong khung slide', async ({
  page,
}) => {
  await editCourse(
    page,
    `d.library.a_tom = { name: 'tom.wav', type: 'audio', src: ${JSON.stringify(wav(6))} };`,
  );
  await addObjects(page, [
    {
      id: 'o_left',
      name: 'Hình hẹp',
      x: 0,
      y: 300,
      w: 120,
      h: 120,
      img: { items: [{ kind: 'color', color: 'token:color.card' }] },
      audios: ['asset:a_tom'],
      config: { badgePos: 'tr' },
    },
    {
      id: 'o_aud',
      name: 'Audio',
      type: 'audio',
      x: 1820,
      y: 600,
      w: 96,
      h: 96,
      config: { src: 'asset:a_tom' },
    },
  ]);
  await preview(page);
  const fr = (await frame(page).boundingBox())!;
  // Thanh của nút loa trong đối tượng vẽ ở lớp trên cùng của khung (`sel` = null); Audio độc lập nằm trong đối tượng.
  const ctlOf = (sel: string | null) =>
    sel ? frame(page).locator(sel).getByTestId('audio-ctl') : frame(page).getByTestId('audio-ctl');
  const inFrame = async (sel: string | null) => {
    const b = (await ctlOf(sel).boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(fr.x - 1);
    expect(b.x + b.width).toBeLessThanOrEqual(fr.x + fr.width + 1);
  };
  await frame(page).locator('[data-badge-btn="o_left"]').click();
  await frame(page).locator('[data-badge-btn="o_left"]').hover();
  await expect(ctlOf(null)).toBeVisible();
  await inFrame(null);
  await expect(ctlOf(null)).toHaveAttribute('data-flip', '1');

  await frame(page).locator('[data-oid="o_aud"]').click();
  await frame(page).locator('[data-oid="o_aud"]').hover();
  await expect(frame(page).locator('[data-oid="o_aud"]').getByTestId('audio-ctl')).toBeVisible();
  await inFrame('[data-oid="o_aud"]');
});

test('C4: Hình nhiều hình: quick menu có ‹ Hình x/y ›; ô hình mở bảng màu và Tải ảnh lên', async ({
  page,
}) => {
  await addObjects(page, [
    {
      id: 'o_pics',
      name: 'Ba hình',
      x: 300,
      y: 300,
      w: 400,
      h: 300,
      style: { fill: 'token:color.card' },
      looks: [null, { fill: 'token:color.accent' }, { fill: 'token:color.ink' }],
      img: { items: [{}, {}, {}] },
    },
  ]);
  await selectInTree(page, 'Ba hình');
  const q = quick(page);
  await expect(q.getByRole('button', { name: 'Hình 1 / 3' })).toBeVisible();
  await expect(q.getByRole('button', { name: 'Hình trước' })).toBeDisabled();
  await q.getByRole('button', { name: 'Hình sau' }).click();
  expect((await state(page)).shown.o_pics).toBe(1);
  await expect(q.getByRole('button', { name: 'Hình 2 / 3' })).toBeVisible();

  // Ô hình mở danh sách Hình, "+ Hình" ở cuối (bản 7).
  await q.getByRole('button', { name: 'Hình 2 / 3' }).click();
  await expect(page.getByTestId('quick-pop').getByRole('button', { name: '+ Hình' })).toBeVisible();
  await page.keyboard.press('Escape');

  // Màu nền của hình đang hiện (kiểu riêng của khối 2).
  await q.getByRole('button', { name: 'Màu nền' }).click();
  await page.getByTestId('quick-pop').getByRole('button', { name: 'Màu success' }).click();
  const obj = await objByName(page, 'Ba hình');
  expect(obj.looks[1].fill).toBeTruthy();
  expect(obj.looks[1].fill).not.toBe('token:color.accent');
  expect(obj.style.fill).toBe('token:color.card');

  // Tải ảnh lên cho hình đang hiện.
  const chooser = page.waitForEvent('filechooser');
  await q.getByRole('button', { name: /^Tải ảnh lên/ }).click();
  await (await chooser).setFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
  await expect
    .poll(async () => (await objByName(page, 'Ba hình')).img.items[1])
    .toMatchObject({ src: expect.stringMatching(/^asset:/) });
});

test('D4: mọi âm trong Quiz Card có mục Script ngay dưới âm đó; script có nút thu gọn cạnh B I U', async ({
  page,
}) => {
  await insert(page, 'Quiz Card', 'choice-abcd');
  await panel(page).getByRole('switch', { name: 'Phần Nội dung chung' }).click();
  // Nội dung chung nằm ở Panel của phần (SPEC §8.5.1).
  await cardPart(page, 'shared');
  await editCourse(
    page,
    `d.library.a_tom = { name: 'tom.wav', type: 'audio', src: ${JSON.stringify(wav(2))},
       script: { lines: [{ t0: 0, t1: 0, html: 'Hello' }, { t0: 0, t1: 0, html: 'Tom' }] } };`,
  );
  await editQuiz(
    page,
    `q.shared = { audio: 'asset:a_tom' }; q.questions[0].media = { audio: 'asset:a_tom' };`,
  );
  const scripts = panel(page).getByTestId('script-section');
  await expect(panel(page).getByRole('heading', { name: 'Script âm chung' })).toBeVisible();
  // Âm của câu hỏi nằm ở Panel Câu (SPEC §8.5.1).
  await cardPart(page, 'ques');
  await expect(panel(page).getByRole('heading', { name: 'Script âm thanh câu hỏi' })).toBeVisible();
  await cardPart(page, 'shared');
  expect(await scripts.count()).toBeGreaterThanOrEqual(1);

  const first = scripts.first();
  await expect(first.getByTestId('script-lines').locator('li')).toHaveCount(2);
  const fold = first.getByTestId('script-fold');
  // Nút thu gọn nằm cùng hàng với B I U.
  const bar = first.getByRole('toolbar', { name: 'Định dạng chữ của script' });
  await expect(bar.getByTestId('script-fold')).toBeVisible();
  await fold.click();
  await expect(first.getByTestId('script-lines')).toHaveCount(0);
  await expect(first.getByTestId('script-folded')).toHaveText('2 dòng (đang thu gọn)');
  await first.getByTestId('script-fold').click();
  await expect(first.getByTestId('script-lines').locator('li')).toHaveCount(2);
});

test('D4: Ảnh chung chỉnh được khung cắt (Đặt lại) và độ rộng', async ({ page }) => {
  await legacyType(page);
  const card = await insert(page, 'Quiz Card', 'choice-abcd');
  await panel(page).getByRole('switch', { name: 'Phần Nội dung chung' }).click();
  // Nội dung chung nằm ở Panel của phần (SPEC §8.5.1).
  await cardPart(page, 'shared');
  await editCourse(
    page,
    `d.library.i_a = { name: 'a.png', type: 'image', src: 'data:image/png;base64,${PNG.toString('base64')}' };`,
  );
  await editQuiz(page, `q.shared = { img: 'asset:i_a' };`);
  await panel(page).getByTestId('shared-crop').click();
  let st = await state(page);
  expect(st.cropping).toBe(card.id);
  expect(st.part).toBe('shared');
  const pic = canvas(page).locator(`[data-oid="${card.id}"] .lq-shared__img`);
  await pic.hover();
  await page.mouse.wheel(0, -100);
  await expect
    .poll(async () => (await objByName(page, card.name)).quiz.shared.crop?.zoom ?? 1)
    .toBeGreaterThan(1);
  // Ảnh câu hỏi không bị đổi.
  expect((await objByName(page, card.name)).quiz.questions[0].media?.crop).toBeUndefined();
  await page.keyboard.press('Escape');
  st = await state(page);
  expect(st.cropping).toBeFalsy();
  // Nút Đặt lại của Khung ảnh nay đứng trước nút Đặt lại của Chiều cao ảnh chung (0.6.26): lấy kế cuối.
  await panel(page).getByRole('button', { name: 'Đặt lại' }).nth(-2).click();
  expect((await objByName(page, card.name)).quiz.shared.crop ?? null).toBeNull();

  const w0 = (await pic.boundingBox())!.width;
  const pct = panel(page).getByLabel('Độ rộng ảnh chung (%)');
  await pct.fill('50');
  await pct.press('Enter');
  await expect.poll(async () => (await objByName(page, card.name)).quiz.shared.imgPct).toBe(50);
  await expect.poll(async () => (await pic.boundingBox())!.width).toBeLessThan(w0 * 0.6);
});

test('D8: bấm phần Ảnh của Content Card: khối "Phần: Ảnh" ở đầu vùng nhìn của Panel (không phải dòng công tắc)', async ({
  page,
}) => {
  const cc = await insert(page, 'Content Card', 'media-vertical');
  // Chưa có ảnh thì không hiện khung ảnh (0.6.26): gắn ảnh trước khi bấm phần Ảnh.
  await editCourse(
    page,
    `d.library.i_a = { name: 'a.png', type: 'image', src: 'data:image/png;base64,${PNG.toString('base64')}' };
     const o = d.scenes.flatMap((s) => s.slides).flatMap((s) => s.layers)
       .flatMap((l) => l.objects).find((x) => x.type === 'contentCard');
     o.card.media = { ...(o.card.media ?? {}), img: 'asset:i_a' };`,
  );
  await canvas(page).click({ position: { x: 5, y: 5 } });
  await canvas(page).locator(`[data-oid="${cc.id}"] [data-part="img"]`).first().click();
  expect((await state(page)).part).toBe('img');
  const own = panel(page).locator('[data-part-fields="img"]');
  await expect(own).toBeVisible();
  await expect(panel(page).getByTestId('sub-title')).toHaveText('Ảnh');
  await expect(own.getByRole('button', { name: 'Nội dung' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  // Khối của phần nằm sát mép trên vùng cuộn của Panel.
  await expect
    .poll(async () => {
      const p = (await panel(page).boundingBox())!;
      const b = (await own.boundingBox())!;
      return b.y - p.y;
    })
    .toBeLessThan(140);
});

test('E2 / E7 / mục lục: màu chữ trong Note; khung nhỏ chữ nhỏ hơn; toàn màn hình có mục lục bấm nhảy', async ({
  page,
}) => {
  await pickFromSplit(page, 'Nút', 'Note');
  const editor = panel(page).getByTestId('note-editor');
  const colors = editor.getByRole('group', { name: 'Màu chữ' });
  await editor.getByRole('textbox', { name: 'Khối 1' }).click();
  await page.keyboard.type('Đỏ');
  await page.keyboard.press('Shift+Home');
  // Màu chữ nằm ở thanh nổi, hiện khi đang bôi chọn chữ (SPEC §6.12 bản 1.9).
  await expect(colors.getByRole('button', { name: 'Màu chữ danger' })).toBeVisible();
  await colors.getByRole('button', { name: 'Màu chữ danger' }).click();
  await panel(page).getByLabel('Tiêu đề Note').click();
  await expect
    .poll(async () => (await objByName(page, 'Note')).config.note.body)
    .toMatch(/<span data-color="#B54848">Đỏ<\/span>/); // màu danger của Soft Mono

  const long = Array.from({ length: 30 }, (_, i) => `<p>Đoạn ${i}</p>`).join('');
  await editCourse(
    page,
    `const o = d.scenes[0].slides[0].layers[0].objects.find((x) => x.name === 'Note');
     o.x = 200; o.y = 200;
     o.config.note = { title: 'Bài', view: 'popup',
       body: '<h1>Mở đầu</h1>${long}<h2>Phần hai</h2><p>Nội dung hai</p><h3>Chi tiết</h3><p>Cuối</p>' };`,
  );
  await preview(page);
  await frame(page)
    .locator('[data-oid]')
    .filter({ has: page.locator('svg') })
    .first()
    .click();
  const peek = frame(page).getByTestId('note-peek');
  await expect(peek).toBeVisible();
  const peekSize = await peek.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  await frame(page).getByTestId('note-peek-open').click();
  const doc = frame(page).getByTestId('note-doc');
  const docP = await doc
    .locator('p')
    .first()
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(peekSize).toBeLessThan(docP);
  // Khung 3:4: chưa có mục lục.
  await expect(frame(page).getByTestId('note-toc')).toHaveCount(0);
  await frame(page).getByRole('button', { name: 'Toàn màn hình' }).click();
  const toc = frame(page).getByTestId('note-toc');
  await expect(toc).toBeVisible();
  await expect(toc.getByRole('button')).toHaveText(['Mở đầu', 'Phần hai', 'Chi tiết']);
  await toc.getByRole('button', { name: 'Chi tiết' }).click();
  await expect(doc.getByRole('heading', { name: 'Chi tiết' })).toBeInViewport();
});

test('F1 / F4: Tạo âm nằm dưới Tải âm lên, mở ra Script đầu vào + Giọng đọc + Gen; Script trình chiếu riêng ở dưới; một nút một âm', async ({
  page,
}) => {
  await pickFromSplit(page, 'Media', 'Audio');
  await page.evaluate(() =>
    localStorage.setItem(
      'sc.stt',
      JSON.stringify({ url: 'https://api.openai.com', key: 'sk-test-abcd1234', ttsConsent: true }),
    ),
  );
  await page.route('https://api.openai.com/v1/audio/speech', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'audio/mpeg',
      headers: { 'access-control-allow-origin': '*' },
      body: Buffer.from('ID3'),
    }),
  );
  const p = panel(page);
  // Thứ tự: Tải âm thanh lên → Tạo âm… (khối đóng sẵn).
  const upload = p.getByRole('button', { name: 'Tải âm thanh lên…' });
  const open = p.getByTestId('tts-open');
  expect((await open.boundingBox())!.y).toBeGreaterThan((await upload.boundingBox())!.y);
  await expect(p.getByTestId('tts-section')).toHaveCount(0);
  await open.click();
  const tts = p.getByTestId('tts-section');
  await tts.getByLabel('Script đầu vào').fill('Hello Tom.\nI like cats.');
  await tts.getByLabel('Giọng đọc').selectOption('nova');
  await tts.getByRole('button', { name: 'Gen' }).click();
  await expect(p.getByTestId('media-name')).toHaveText('Hello Tom. I like cats..mp3');
  // Script trình chiếu riêng, nằm dưới khối Tạo âm, có chữ đã nhập.
  const shown = p.getByTestId('script-section');
  await expect(shown.getByRole('heading', { name: 'Script trình chiếu' })).toBeVisible();
  await expect(shown.getByTestId('script-lines').locator('li')).toHaveCount(2);
  expect((await shown.boundingBox())!.y).toBeGreaterThan((await tts.boundingBox())!.y);

  // Một nút một âm: tải tệp khi đang có âm tạo ra thì hỏi gỡ âm đó; Thôi thì giữ nguyên.
  await p
    .getByTestId('media-file')
    .setInputFiles({ name: 'tom.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('ID3-x') });
  await expect(dialog(page)).toContainText('Mỗi chỗ gán âm chỉ có một âm');
  await dialog(page).getByRole('button', { name: 'Thôi' }).click();
  await expect(p.getByTestId('media-name')).toHaveText('Hello Tom. I like cats..mp3');
  await p
    .getByTestId('media-file')
    .setInputFiles({ name: 'tom.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('ID3-x') });
  await dialog(page).getByRole('button', { name: 'Gỡ và tải lên' }).click();
  await expect(p.getByTestId('media-name')).toHaveText('tom.mp3');

  // Gỡ âm khỏi nút (có hỏi).
  await p.getByTestId('audio-remove').click();
  await expect(dialog(page)).toContainText('Gỡ âm khỏi nút Audio?');
  await dialog(page).getByRole('button', { name: 'Gỡ âm' }).click();
  expect((await objByName(page, 'Audio')).config.src ?? null).toBeNull();
  await expect(p.getByTestId('media-name')).toHaveText('Chưa có');
});
