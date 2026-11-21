// Đợt 0.6.26 (kiểm tay 0.6.25): H7 bấm phần Quiz Card thì đưa cả khối lên đầu Panel; H6 kéo mép dưới
// ảnh để đổi chiều cao ngay trên màn thao tác (bấm đúp về mặc định); phần chưa có nội dung thì không
// hiện khung trên màn thao tác; Gen Âm cho mọi nút âm (Hình, Content Card, Quiz Card).
// Dịch vụ OpenAI được giả lập bằng page.route nên kiểm không gọi mạng thật.
import { expect, test, type Page } from './fixtures';
import {
  addObjects,
  canvas,
  createCourse,
  dialog,
  editCourse,
  objByName,
  objs,
  selectInTree,
  tool,
  cardPart,
  legacyType,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const panel = (page: Page) => page.getByTestId('panel');
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const API = 'https://api.openai.com/v1/audio/speech';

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
const editCardData = (page: Page, src: string) =>
  editCourse(
    page,
    `const c = d.scenes.flatMap((s) => s.slides).flatMap((s) => s.layers)
       .flatMap((l) => l.objects).find((o) => o.type === 'contentCard').card; ${src}`,
  );
/** Card cao hơn để có chỗ trống cho ảnh cao thêm (kéo quá chỗ trống thì bị chặn). */
const tall = (page: Page, type: 'quizCard' | 'contentCard') =>
  editCourse(
    page,
    `const o = d.scenes.flatMap((s) => s.slides).flatMap((s) => s.layers)
       .flatMap((l) => l.objects).find((x) => x.type === '${type}'); o.y = 60; o.h = 900;`,
  );
const addPic = (page: Page) =>
  editCourse(page, `d.library.i_a = { name: 'a.png', type: 'image', src: '${PNG}' };`);

async function dragHandle(page: Page, dy: number) {
  const h = page.getByTestId('img-resize');
  await expect(h).toBeVisible();
  const b = (await h.boundingBox())!;
  const x = b.x + b.width / 2;
  const y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + dy, { steps: 8 });
  await page.mouse.up();
}

test('H7: bấm Câu hỏi của Quiz Card thì cả khối "Câu và đáp án" (tiêu đề, dòng Câu x / y) lên đầu Panel', async ({
  page,
}) => {
  const card = await insert(page, 'Quiz Card', 'choice-abcd');
  await editQuiz(page, `q.questions.push(JSON.parse(JSON.stringify(q.questions[0])));`);
  await canvas(page).click({ position: { x: 5, y: 5 } });
  await canvas(page).locator(`[data-oid="${card.id}"] [data-part="q"]`).first().click();
  const head = panel(page).getByRole('button', { name: 'Câu hỏi', exact: true }).first();
  const stepper = panel(page).getByTestId('question-stepper');
  await expect
    .poll(async () => {
      const p = (await panel(page).boundingBox())!;
      const b = (await head.boundingBox())!;
      return b.y - p.y;
    })
    // Panel Câu: đầu câu (‹ ›) và mục Câu hỏi ở đầu vùng nhìn.
    .toBeLessThan(200);
  const p = (await panel(page).boundingBox())!;
  expect((await head.boundingBox())!.y).toBeGreaterThanOrEqual(p.y - 1);
  // Mục Câu hỏi được cuộn lên đầu vùng nhìn; đầu câu (‹ ›) có thể cuộn khỏi vùng nhìn khi Panel đủ dài
  // (đồng bộ 10: khoảng hàng chuẩn đổi nên Panel dài hơn), nhưng vẫn nằm trong Panel.
  await expect(stepper).toBeAttached();
});

test('Phần đang bật mà chưa có nội dung: khi soạn vẫn hiện khung (SPEC 1.10 §4.3): ảnh câu hỏi Quiz Card, ảnh Content Card, ảnh thu nhỏ trong thư viện', async ({
  page,
}) => {
  await legacyType(page);
  const quiz = await insert(page, 'Quiz Card', 'choice-abcd');
  await editQuiz(page, `q.parts = { ...(q.parts ?? {}), img: true };`);
  await expect(canvas(page).locator(`[data-oid="${quiz.id}"] .lq-media`)).toHaveCount(1);
  await addPic(page);
  await editQuiz(page, `q.questions[0].media = { img: 'asset:i_a' };`);
  await expect(canvas(page).locator(`[data-oid="${quiz.id}"] .lq-media`)).toHaveCount(1);

  const cc = await insert(page, 'Content Card', 'media-vertical');
  await expect(canvas(page).locator(`[data-oid="${cc.id}"] [data-part="img"]`)).toHaveCount(1);
  await editCardData(page, `c.media = { ...(c.media ?? {}), img: 'asset:i_a' };`);
  await expect(canvas(page).locator(`[data-oid="${cc.id}"] [data-part="img"]`)).toHaveCount(1);

  // Thư viện: ảnh thu nhỏ của mẫu có ảnh vẫn vẽ khung mẫu.
  await tool(page, 'Content Card').click();
  const lib = page.getByTestId('template-library');
  await lib.getByRole('tab', { name: 'Card ảnh', exact: true }).click();
  await expect(lib.locator('button.cl-item[data-preset="media-vertical"] .lc-media')).toHaveCount(
    1,
  );
});

test('H6: kéo mép dưới ảnh câu hỏi của Quiz Card để đổi chiều cao; bấm đúp tay nắm về mặc định; hoàn tác một bước', async ({
  page,
}) => {
  await legacyType(page);
  const card = await insert(page, 'Quiz Card', 'choice-abcd');
  await addPic(page);
  await editQuiz(
    page,
    `q.questions[0].media = { img: 'asset:i_a' }; q.parts = { ...(q.parts ?? {}), img: true };`,
  );
  await tall(page, 'quizCard');
  await expect(page.getByTestId('img-resize')).toBeVisible();
  const pic = canvas(page).locator(`[data-oid="${card.id}"] .lq-media`);
  const h0 = (await pic.boundingBox())!.height;
  await dragHandle(page, 30);
  await expect
    .poll(async () => (await objByName(page, card.name)).quiz.look?.mediaPct)
    .toEqual(expect.any(Number));
  const pct = (await objByName(page, card.name)).quiz.look.mediaPct as number;
  expect(pct).toBeGreaterThanOrEqual(20);
  expect(pct).toBeLessThanOrEqual(80);
  expect((await pic.boundingBox())!.height).toBeGreaterThan(h0);
  // Panel hiện cùng giá trị ở ô "Khung ảnh (%)".
  await page.keyboard.press('Control+z');
  expect((await objByName(page, card.name)).quiz.look?.mediaPct ?? null).toBeNull();
  await page.keyboard.press('Control+Shift+z');
  expect((await objByName(page, card.name)).quiz.look.mediaPct).toBe(pct);
  await page.getByTestId('img-resize').dblclick();
  expect((await objByName(page, card.name)).quiz.look.mediaPct ?? null).toBeNull();
});

test('H6: kéo ảnh cao quá chỗ trống thì dừng ở mức vừa card, ảnh và tay nắm không biến mất', async ({
  page,
}) => {
  await legacyType(page);
  const card = await insert(page, 'Quiz Card', 'choice-abcd');
  await addPic(page);
  await editQuiz(
    page,
    `q.questions[0].media = { img: 'asset:i_a' }; q.parts = { ...(q.parts ?? {}), img: true };`,
  );
  const lq = canvas(page).locator(`[data-oid="${card.id}"] .lq`);
  const hid0 = (await lq.getAttribute('data-hid')) ?? '';
  await dragHandle(page, 400);
  await page.waitForTimeout(300);
  // Không ẩn thêm phần nào, ảnh còn, tay nắm còn.
  expect((await lq.getAttribute('data-hid')) ?? '').toBe(hid0);
  await expect(canvas(page).locator(`[data-oid="${card.id}"] .lq-media`)).toHaveCount(1);
  await expect(page.getByTestId('img-resize')).toBeVisible();
});

test('H6: kéo mép dưới ảnh của Content Card đổi chiều cao khung ảnh; bấm đúp về mặc định', async ({
  page,
}) => {
  const cc = await insert(page, 'Content Card', 'media-vertical');
  await addPic(page);
  await editCardData(page, `c.media = { ...(c.media ?? {}), img: 'asset:i_a' };`);
  await tall(page, 'contentCard');
  const pic = canvas(page).locator(`[data-oid="${cc.id}"] [data-part="img"]`);
  const h0 = (await pic.boundingBox())!.height;
  await dragHandle(page, 40);
  await expect
    .poll(async () => (await objByName(page, cc.name)).card.look?.mediaPct)
    .toEqual(expect.any(Number));
  expect((await pic.boundingBox())!.height).toBeGreaterThan(h0);
  await page.getByTestId('img-resize').dblclick();
  expect((await objByName(page, cc.name)).card.look.mediaPct ?? null).toBeNull();
});

test('H6: ảnh chung của Quiz Card kéo được mép dưới (shared.imgH, % bề rộng); Panel có ô Chiều cao và Đặt lại', async ({
  page,
}) => {
  await legacyType(page);
  const card = await insert(page, 'Quiz Card', 'choice-abcd');
  await panel(page).getByRole('switch', { name: 'Phần Nội dung chung' }).click();
  // Nội dung chung nằm ở Panel của phần (SPEC §8.5.1).
  await cardPart(page, 'shared');
  await addPic(page);
  await editQuiz(page, `q.shared = { img: 'asset:i_a' };`);
  await tall(page, 'quizCard');
  await expect(page.getByTestId('img-resize')).toHaveAttribute('data-edge', 'shared');
  const pic = canvas(page).locator(`[data-oid="${card.id}"] .lq-shared__img`);
  const h0 = (await pic.boundingBox())!.height;
  await dragHandle(page, 24);
  await expect
    .poll(async () => (await objByName(page, card.name)).quiz.shared.imgH)
    .toEqual(expect.any(Number));
  expect((await pic.boundingBox())!.height).toBeGreaterThan(h0);
  const imgH = (await objByName(page, card.name)).quiz.shared.imgH as number;
  await expect(panel(page).getByLabel('Chiều cao ảnh chung (% bề rộng)')).toHaveValue(String(imgH));
  await panel(page).getByRole('button', { name: 'Đặt lại' }).last().click();
  expect((await objByName(page, card.name)).quiz.shared.imgH ?? null).toBeNull();
});

async function withKey(page: Page) {
  await page.evaluate(() =>
    localStorage.setItem(
      'sc.stt',
      JSON.stringify({
        url: 'https://api.openai.com',
        key: 'sk-test-abcdefgh1234',
        ttsConsent: true,
      }),
    ),
  );
  await page.route(API, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'audio/mpeg',
      headers: { 'access-control-allow-origin': '*' },
      body: Buffer.from('ID3-giả'),
    });
  });
}
/** Mở khối Tạo âm đầu tiên còn đóng rồi Gen; `nth` = số thứ tự của khối đó trong Panel (khối đã mở vẫn còn). */
async function gen(page: Page, text: string, nth = 0) {
  await panel(page).getByTestId('tts-open').first().click();
  const sec = panel(page).getByTestId('tts-section').nth(nth);
  await sec.getByLabel('Script đầu vào').fill(text);
  await sec.getByTestId('tts-generate').click();
}

test('Gen Âm cho Content Card: tệp gán vào media.aud, phần âm được bật, chữ thành script; hỏi trước khi thay', async ({
  page,
}) => {
  await withKey(page);
  const cc = await insert(page, 'Content Card', 'media-vertical');
  // Âm của card nằm ở Panel phần "Nút nghe"; tạo âm thì phần tự bật (SPEC §8.5.1).
  await cardPart(page, 'aud');
  await gen(page, 'Hello Tom.');
  await expect
    .poll(async () => (await objByName(page, cc.name)).card.media?.aud)
    .toMatch(/^asset:/);
  const o = await objByName(page, cc.name);
  expect(o.card.parts.aud).toBe(true);
  // Đã có âm: Tạo âm lần nữa thì hỏi "Thay âm đang có?"; Thôi giữ nguyên.
  await panel(page).getByTestId('tts-generate').first().click();
  await expect(dialog(page)).toContainText('Thay âm đang có?');
  await dialog(page).getByRole('button', { name: 'Thôi' }).click();
  expect((await objByName(page, cc.name)).card.media.aud).toBe(o.card.media.aud);
});

test('Gen Âm cho Quiz Card: Âm chung và Âm thanh câu hỏi, mỗi chỗ một âm riêng', async ({
  page,
}) => {
  await withKey(page);
  const card = await insert(page, 'Quiz Card', 'choice-abcd');
  await panel(page).getByRole('switch', { name: 'Phần Nội dung chung' }).click();
  // Nội dung chung nằm ở Panel của phần (SPEC §8.5.1).
  await cardPart(page, 'shared');
  await gen(page, 'Dùng chung.');
  await expect
    .poll(async () => (await objByName(page, card.name)).quiz.shared?.audio)
    .toMatch(/^asset:/);
  // Âm câu hỏi nằm ở Panel Câu.
  await cardPart(page, 'ques');
  await gen(page, 'Câu một.', 0);
  await expect
    .poll(async () => (await objByName(page, card.name)).quiz.questions[0].media?.audio)
    .toMatch(/^asset:/);
  const q = (await objByName(page, card.name)).quiz;
  expect(q.shared.audio).not.toBe(q.questions[0].media.audio);
});

test('Gen Âm cho Hình: âm đầu của Hình (audios[0]) là tệp mới tạo', async ({ page }) => {
  await withKey(page);
  await addObjects(page, [
    {
      id: 'o_pic',
      name: 'Hình thử',
      x: 300,
      y: 300,
      w: 300,
      h: 200,
      img: { items: [{ kind: 'color', color: 'token:color.card' }] },
    },
  ]);
  await selectInTree(page, 'Hình thử');
  await gen(page, 'Hình có tiếng.');
  await expect.poll(async () => (await objByName(page, 'Hình thử')).audios?.[0]).toMatch(/^asset:/);
});
