// Đợt sửa sau kiểm tay lần 2 (bản 0.6.9): âm bấm chung không cần trigger, lưới tự khớp số ô,
// tải hình cho từng đáp án, nút loa không bị cắt / không nổi lên layer trên, layer mới không che
// layer trước, trạng thái Click / Selected có giao diện mặc định, chế độ bài kiểm tra, Trash của
// course, màu đã chọn giữ nguyên khi đổi theme, tỉ lệ khung ở Panel Slide.
import { expect, test, type Page } from './fixtures';
import {
  addObjects,
  confirmIn,
  course,
  courseMenu,
  createCourse,
  dialog,
  editCourse,
  objByName,
  objs,
  selectInTree,
  tool,
  cardPart,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

const panel = (page: Page) => page.getByTestId('panel');
const quick = (page: Page) => page.getByTestId('quick-menu');
const frame = (page: Page) => page.getByTestId('play-frame');
const pobj = (page: Page, id: string) => frame(page).locator(`[data-oid="${id}"]`);
const picker = (page: Page) => page.getByTestId('template-library');
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
}
const flow = (page: Page, parent: string) =>
  objs(page).then((list) =>
    list
      .filter((o) => o.parent === parent && !o.free)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
  );
async function fillField(page: Page, label: string, value: string) {
  const f = panel(page).getByLabel(label, { exact: true });
  await f.fill(value);
  await f.blur();
}
/** PNG 1 × 1 hợp lệ. */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const png = (name = 'hinh.png') => ({ name, mimeType: 'image/png', buffer: PNG });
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
const button = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  type: 'button',
  name: id,
  x: 200,
  y: 200,
  w: 300,
  h: 100,
  text: 'Go',
  ...extra,
});

// ----- A1: âm bấm chung -----

test('A1: Nút không có trigger vẫn phát âm bấm chung của theme', async ({ page }) => {
  await createCourse(page, 'Pop', { theme: 'Biển đêm' });
  await addObjects(page, [button('o_btn')]);
  await preview(page);
  await pobj(page, 'o_btn').click();
  expect(await page.evaluate(() => (window as any).__scPlay.sound.presses)).toEqual(['pop']);
});

// ----- A2: lưới -----

test('A2: đổi số cột / hàng của lưới thì số ô tự khớp; bớt ô có nội dung thì hỏi', async ({
  page,
}) => {
  await createCourse(page);
  await tool(page, 'Block').click();
  await picker(page).getByRole('button', { name: 'Lưới', exact: true }).click();
  const grid = await objByName(page, 'Lưới');
  await fillField(page, 'Số cột', '4');
  expect(await flow(page, grid.id)).toHaveLength(8);
  await fillField(page, 'Số hàng', '3');
  expect(await flow(page, grid.id)).toHaveLength(12);
  expect((await objByName(page, 'Lưới')).layout).toMatchObject({ cols: 4, rows: 3 });
  // Ô cũ giữ đúng chỗ (hàng, cột): Ô 3 cũ ở hàng 2 cột 1 → vị trí thứ 5 của lưới 4 cột.
  expect((await flow(page, grid.id))[4].name).toBe('Ô 3');
  // Thêm hàng / cột từ quick menu.
  await quick(page).getByRole('button', { name: '+ Cột' }).click();
  expect(await flow(page, grid.id)).toHaveLength(15);
  // Bớt ô trống: không hỏi.
  await fillField(page, 'Số cột', '2');
  await expect(dialog(page)).toHaveCount(0);
  expect(await flow(page, grid.id)).toHaveLength(6);
  // Ô có nội dung nằm ngoài lưới mới: hỏi, bỏ thì vào Trash.
  const cells = await flow(page, grid.id);
  await editCourse(
    page,
    `for (const sc of d.scenes) for (const sl of sc.slides) for (const l of sl.layers)
       if (l.id === s.layerId) l.objects.push({ id: 'o_in', type: 'text', name: 'Chữ trong ô', x: 0, y: 0, w: 100, h: 50, text: 'x', parent: '${cells[5].id}', order: 0, sizing: { w: 'fill', h: 'hug' } });`,
  );
  await selectInTree(page, 'Lưới');
  await fillField(page, 'Số hàng', '2');
  await expect(dialog(page)).toContainText('Bỏ 2 ô nằm ngoài lưới 2 × 2?');
  await confirmIn(page, 'Thôi');
  expect(await flow(page, grid.id)).toHaveLength(6);
  await fillField(page, 'Số hàng', '2');
  await confirmIn(page, 'Bỏ ô');
  expect(await flow(page, grid.id)).toHaveLength(4);
});

// ----- A3: hình của đáp án -----

test('A3: Quiz "Chọn hình đúng" tải được hình riêng cho từng đáp án', async ({ page }) => {
  await createCourse(page);
  await tool(page, 'Quiz Card').click();
  await page
    .getByTestId('template-library')
    .locator('button.cl-item[data-preset="choice-image"]')
    .click();
  // Đáp án sửa ở Panel Câu (SPEC §8.5.1); ô hình mở bảng chọn hình (0.6.14): tải ảnh nằm trong bảng.
  await cardPart(page, 'ques');
  await page.getByRole('button', { name: 'Hình đáp án 1', exact: true }).click();
  await page.getByTestId('opt-img-file-1').setInputFiles(png());
  await expect
    .poll(async () => (await objs(page))[0].quiz.questions[0].options[0].img ?? '')
    .toMatch(/^asset:/);
  await expect(page.getByTestId('canvas').locator('.lq-opt__img img')).toHaveCount(1);
});

// ----- A4, A5: nút loa -----

test('A4: Hình hẹp: thanh thời gian của nút loa không bị khung Hình cắt', async ({ page }) => {
  await createCourse(page);
  await editCourse(page, `d.library.a1 = { name: 'a.wav', type: 'audio', src: '${wav(3)}' };`);
  await addObjects(page, [
    { id: 'o_pic', name: 'Hình', x: 800, y: 300, w: 140, h: 300, audios: ['asset:a1'] },
  ]);
  await preview(page);
  await pobj(page, 'o_pic').getByRole('button', { name: 'Nghe' }).click();
  await pobj(page, 'o_pic').getByRole('button', { name: 'Dừng âm' }).hover();
  const ctl = page.getByTestId('audio-ctl');
  await expect(ctl).toBeVisible();
  // Điểm giữa mép trái của bảng điều khiển nằm ngoài khung Hình nhưng vẫn bấm trúng bảng.
  const hit = await ctl.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.x + 6, r.y + r.height / 2);
    return !!top && el.contains(top);
  });
  expect(hit).toBe(true);
  // Có nút tạm dừng cạnh nút nghe lại.
  await expect(ctl.getByTestId('audio-pause')).toBeVisible();
});

test('A5: layer phụ mở thì nút loa của layer nền không nổi lên trên', async ({ page }) => {
  await createCourse(page);
  await editCourse(
    page,
    `d.library.a1 = { name: 'a.wav', type: 'audio', src: '${wav(3)}' };
     const sl = d.scenes[0].slides[0];
     sl.layers.push({ id: 'ly_a', name: 'A', base: false, kind: 'normal', owner: null,
       props: { hideOthers: false, blockBelow: true, closeButton: true, pauseBase: false },
       bg: { color: 'token:color.overlay', opacity: 0.8, image: null }, box: null, media: null, objects: [] });
     sl.triggers.push({ id: 't1', event: 'click', source: 'o_btn', action: 'showLayer', target: 'ly_a', value: null, conds: [] });`,
  );
  await addObjects(page, [
    { id: 'o_pic', name: 'Hình', x: 800, y: 300, w: 400, h: 300, audios: ['asset:a1'] },
    button('o_btn'),
  ]);
  await preview(page);
  await pobj(page, 'o_btn').click();
  const covered = await pobj(page, 'o_pic')
    .locator('[data-badge-btn]')
    .evaluate((el) => {
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return !!top && !el.contains(top);
    });
  expect(covered).toBe(true);
});

// ----- C2, C3: layer -----

test('C2: layer mới không che layer mở trước (Ẩn layer khác tắt sẵn)', async ({ page }) => {
  await createCourse(page);
  await page.getByTestId('toolbar').getByRole('button', { name: 'Layer mới', exact: true }).click();
  const layer = (await course(page)).scenes[0].slides[0].layers[1];
  expect(layer.props.hideOthers).toBe(false);
});

// ----- C4: trạng thái -----

test('C4: Selected chưa chỉnh riêng vẫn khác Thường (viền nhấn theo theme)', async ({ page }) => {
  await createCourse(page);
  await editCourse(
    page,
    `d.scenes[0].slides[0].triggers.push({ id: 't1', event: 'click', source: 'o_btn', action: 'setState', target: 'o_btn', value: 'selected', conds: [] });`,
  );
  await addObjects(page, [button('o_btn')]);
  await preview(page);
  await expect(pobj(page, 'o_btn')).toHaveCSS('outline-style', 'none');
  await pobj(page, 'o_btn').click();
  await expect(pobj(page, 'o_btn')).toHaveAttribute('data-state', 'selected');
  await expect(pobj(page, 'o_btn')).toHaveCSS('outline-style', 'solid');
});

// ----- C6: chế độ bài kiểm tra -----

test('C6: bài kiểm tra: mỗi câu một lượt, Tiếp, bảng điểm, Xem lại, Làm lại', async ({ page }) => {
  await createCourse(page);
  const opts = [
    { id: 'a', text: 'cat', img: null, emoji: null },
    { id: 'b', text: 'dog', img: null, emoji: null },
  ];
  await addObjects(page, [
    {
      id: 'qz',
      type: 'quizCard',
      name: 'Quiz',
      x: 360,
      y: 60,
      w: 1200,
      h: 900,
      quiz: {
        form: 'choice',
        preset: 'choice-abcd',
        scale: 1.5,
        parts: { chip: true, num: true, q: true, opts: true, check: true },
        text: { chip: 'Quiz' },
        questions: [
          { id: 'q1', kind: 'one', prompt: 'Câu 1', options: opts, answer: ['a'], points: 1 },
          { id: 'q2', kind: 'one', prompt: 'Câu 2', options: opts, answer: ['b'], points: 1 },
        ],
        tries: 3,
        passPct: 80,
        shuffle: false,
        feedback: { mode: 'bar', sound: false, confetti: false },
        look: {},
      },
    },
  ]);
  await preview(page);
  const quiz = pobj(page, 'qz');
  // Câu 1 sai: khóa ngay (một lượt), không còn Submit, có nút Tiếp.
  await quiz.locator('[data-opt="b"]').click();
  await quiz.getByTestId('quiz-submit').click();
  await expect(quiz.locator('[data-opt="b"]')).toBeDisabled();
  await expect(quiz.getByTestId('quiz-submit')).toHaveCount(0);
  await quiz.getByTestId('quiz-next').click();
  await quiz.locator('[data-opt="b"]').click();
  await quiz.getByTestId('quiz-submit').click();
  // Hết bài: mở bảng điểm.
  await quiz.getByTestId('quiz-to-summary').click();
  await expect(quiz.getByTestId('quiz-summary')).toContainText('Điểm 1/2');
  await expect(quiz.getByTestId('quiz-summary')).toContainText('Chưa đạt');
  // Xem lại: về câu 1, vẫn khóa.
  await quiz.getByTestId('quiz-review').click();
  await expect(quiz.locator('.lq-num')).toHaveText('Câu 1/2');
  await expect(quiz.locator('[data-opt="a"]')).toBeDisabled();
  // Làm lại từ bảng điểm.
  await quiz.getByTestId('quiz-next').click();
  await quiz.getByTestId('quiz-to-summary').click();
  await quiz.getByTestId('quiz-retry').click();
  await expect(quiz.locator('.lq-num')).toHaveText('Câu 1/2');
  await expect(quiz.locator('[data-opt="a"]')).toBeEnabled();
});

// ----- C7: Trash của course -----

test('C7: xóa course thì vào Thùng rác; khôi phục được; xóa hẳn có hỏi', async ({ page }) => {
  await createCourse(page, 'Bài sẽ xóa');
  await page.getByRole('button', { name: 'Về danh sách course' }).click();
  const item = page.getByTestId('course-item').filter({ hasText: 'Bài sẽ xóa' });
  await item.getByRole('button', { name: 'Xóa', exact: true }).click();
  await expect(dialog(page)).toContainText('Thùng rác');
  await confirmIn(page, 'Xóa');
  await expect(page.getByTestId('course-item')).toHaveCount(0);
  const trashed = page.getByTestId('trash-item').filter({ hasText: 'Bài sẽ xóa' });
  await expect(trashed).toContainText('còn 30 ngày');
  await trashed.getByRole('button', { name: 'Khôi phục' }).click();
  await expect(page.getByTestId('course-item')).toHaveCount(1);
  await expect(page.getByTestId('trash-item')).toHaveCount(0);
  await item.getByRole('button', { name: 'Xóa', exact: true }).click();
  await confirmIn(page, 'Xóa');
  await page.getByTestId('trash-item').getByRole('button', { name: 'Xóa hẳn' }).click();
  await expect(dialog(page)).toContainText('Xóa hẳn course');
  await confirmIn(page, 'Xóa hẳn');
  await expect(page.getByTestId('trash-item')).toHaveCount(0);
});

// ----- C1, B: theme và tỉ lệ khung -----

test('C1: "Đưa cả slide về theme" xóa chỉnh riêng của mọi đối tượng trên slide (có hỏi)', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [
    button('o_a', { style: { fill: '#FF0000' } }),
    button('o_b', { x: 600, style: { radius: 4 } }),
  ]);
  await page.getByTestId('slide-to-theme').click();
  await expect(dialog(page)).toContainText('Đưa 2 đối tượng của slide này về theme?');
  await confirmIn(page, 'Về theme');
  expect((await objByName(page, 'o_a')).style).toBeUndefined();
  expect((await objByName(page, 'o_b')).style).toBeUndefined();
});

test('B: đổi tỉ lệ khung ngay ở Panel Slide (có hỏi)', async ({ page }) => {
  await createCourse(page);
  await page.getByTestId('ratio-select').selectOption('4:3');
  await expect(dialog(page)).toContainText('Đổi tỉ lệ khung sang 4:3?');
  await confirmIn(page, 'Đổi');
  expect((await course(page)).frame.ratio).toBe('4:3');
});

test('B: giảm chuyển động chọn được trong Menu course', async ({ page }) => {
  await createCourse(page);
  await courseMenu(page, /Giảm chuyển động: luôn giảm/);
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce');
  await courseMenu(page, /Giảm chuyển động: theo hệ điều hành/);
  await expect(page.locator('html')).not.toHaveAttribute('data-motion', /.+/);
});

// ----- D: Hình -----

test('D: Hình chữ nhật bấm "Tròn" thành hình tròn có đường kính bằng cạnh ngắn', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [{ id: 'o_pic', name: 'Hình', x: 100, y: 100, w: 400, h: 200 }]);
  await selectInTree(page, 'Hình');
  await panel(page).getByLabel('Dạng hình').getByRole('radio', { name: 'Tròn' }).click();
  expect(await objByName(page, 'Hình')).toMatchObject({ x: 200, y: 100, w: 200, h: 200 });
});

test('D: đổi sang hình khác thì âm của hình cũ dừng', async ({ page }) => {
  await createCourse(page);
  await editCourse(
    page,
    `d.library.a1 = { name: 'a.wav', type: 'audio', src: '${wav(3)}' };
     d.scenes[0].slides[0].triggers.push({ id: 't1', event: 'click', source: 'o_pic', action: 'nextImage', target: null, value: null, conds: [] });`,
  );
  await addObjects(page, [
    {
      id: 'o_pic',
      name: 'Hình',
      x: 800,
      y: 300,
      w: 400,
      h: 300,
      img: { items: [{ kind: 'color' }, { kind: 'color' }] },
      audios: ['asset:a1'],
    },
  ]);
  await preview(page);
  await pobj(page, 'o_pic').getByRole('button', { name: 'Nghe' }).click();
  expect(await page.evaluate(() => (window as any).__scPlay.sound.playing)).toBe('o_pic');
  await pobj(page, 'o_pic').click({ position: { x: 20, y: 150 } });
  expect(await page.evaluate(() => (window as any).__scPlay.sound.playing)).toBeNull();
});
