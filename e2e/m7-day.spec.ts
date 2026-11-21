// Mốc 7 · đợt 7.4 · trình dạy Layer Bài học và Task (DE-XUAT-KE-HOACH-MOC-7.md mục 7, SPEC §6.10, §6.11):
// khung bài học khi dạy, đổi Task không chồng, khung nổi trong khung bài học, toàn màn hình, Focus,
// Esc lùi từng tầng, Khi mở lại, lệnh Task, khung nổi ngoài Task, khung theo token theme.
import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from './fixtures';
import { addObjects, createCourse, editCourse, openSample } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const frame = (page: Page) => page.getByTestId('play-frame');
const pobj = (page: Page, id: string) => frame(page).locator(`[data-oid="${id}"]`);
const player = (page: Page) => page.getByTestId('player');
const nums = (page: Page) => frame(page).getByTestId('lesson-num');
const box = (page: Page) => frame(page).getByTestId('lesson-frame');
const cmd = (page: Page, id: string) =>
  frame(page).locator(`[data-testid="task-cmd"][data-cmd="${id}"]`);
/** Các layer đang vẽ, dưới lên trên. */
const shown = (page: Page): Promise<string[]> =>
  frame(page)
    .locator('.lt-layer')
    .evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.layer!));
const play = (page: Page) =>
  page.evaluate(() => {
    const { rt } = (window as any).__scPlay;
    const s = rt.getState();
    return {
      slideId: s.slideId as string,
      quick: s.quick as string | null,
      zoom: s.zoom as string | null,
      cur: rt.run.cur as Record<string, string>,
      shown: rt.run.shown as Record<string, number>,
      reveal: rt.quizReveal() as Record<string, boolean>,
    };
  });
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(player(page)).toBeVisible();
}
/** Mở course mẫu, Xem trước, bấm Bắt đầu: vào bài 1, Task 1. */
async function openLesson(page: Page) {
  await openSample(page);
  await preview(page);
  await pobj(page, 'o_start').click();
  await expect(nums(page)).toHaveCount(4);
}
/** `a` nằm trọn trong `b` (px màn hình, cho lệch 2 px). */
async function within(a: Locator, b: Locator) {
  const [p, q] = [(await a.boundingBox())!, (await b.boundingBox())!];
  expect(p.x).toBeGreaterThanOrEqual(q.x - 2);
  expect(p.y).toBeGreaterThanOrEqual(q.y - 2);
  expect(p.x + p.width).toBeLessThanOrEqual(q.x + q.width + 2);
  expect(p.y + p.height).toBeLessThanOrEqual(q.y + q.height + 2);
}
/** `a` phủ đúng `b` (cho lệch 2 px). */
async function covers(a: Locator, b: Locator) {
  const [p, q] = [(await a.boundingBox())!, (await b.boundingBox())!];
  for (const k of ['x', 'y', 'width', 'height'] as const)
    expect(Math.abs(p[k] - q[k])).toBeLessThan(2);
}

test('1. Hai bài học; vào bài từ layer nền; chỉ Task đang chọn hiện; đổi Task không chồng; ✕ về layer nền', async ({
  page,
}) => {
  await openSample(page);
  await preview(page);
  await expect(frame(page).getByTestId('lesson-shell')).toHaveCount(0);
  await pobj(page, 'o_start').click();
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk1']);

  // Khung: menu trái, nút số (chỉ số, không icon, không ✓), menu Task. Đợt D–L 2: không còn tên bài,
  // nhãn bài, tên Task trên khung.
  await expect(frame(page).getByTestId('lesson-title')).toHaveCount(0);
  await expect(frame(page).getByTestId('task-name')).toHaveCount(0);
  await expect(frame(page).getByTestId('lesson-plan')).toBeVisible();
  await expect(frame(page).getByTestId('lesson-note')).toBeVisible();
  await expect(nums(page)).toHaveText(['1', '2', '3', '4']);
  await expect(nums(page).locator('svg')).toHaveCount(0);
  await expect(nums(page).nth(0)).toHaveAttribute('aria-current', 'true');
  // Task bị cắt theo khung nội dung.
  await expect(frame(page).locator('[data-layer="tk1"] [data-testid="layer-clip"]')).toHaveCount(1);

  // Bấm số 2: Task 2 thay Task 1, không chồng.
  await nums(page).nth(1).click();
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk2']);
  await expect(pobj(page, 'o_t1a')).toHaveCount(0);
  await expect(pobj(page, 'o_t2r0t')).toBeVisible();
  await expect(nums(page).nth(1)).toHaveAttribute('aria-current', 'true');
  await expect(nums(page).nth(0)).toHaveAttribute('aria-current', 'false');

  // Alt + ↓ / ↑: Task sau / trước; không quay vòng ở hai đầu.
  await page.keyboard.press('Alt+ArrowDown');
  expect((await play(page)).cur).toEqual({ ly_lesson: 'tk3' });
  await page.keyboard.press('Alt+ArrowDown');
  await page.keyboard.press('Alt+ArrowDown');
  expect((await play(page)).cur).toEqual({ ly_lesson: 'tk4' });
  await page.keyboard.press('Alt+ArrowUp');
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk3']);

  // ✕ của bài học: về layer nền.
  await frame(page).getByTestId('lesson-close').click();
  expect(await shown(page)).toEqual(['ly_base1']);
  await expect(frame(page).getByTestId('lesson-shell')).toHaveCount(0);
  await expect(pobj(page, 'o_start')).toBeVisible();

  // Bài 2 ở slide 3: 3 Task, chạy độc lập.
  const next = page.getByTestId('play-bar').getByRole('button', { name: /Sau/ });
  await next.click();
  await next.click();
  await expect(player(page)).toHaveAttribute('data-slide', 'sl3');
  await pobj(page, 'o_start3').click();
  expect(await shown(page)).toEqual(['ly_base3', 'ly_lesson2', 'tk21']);
  await expect(nums(page)).toHaveText(['1', '2', '3']);
  await expect(frame(page).getByTestId('lesson-shell')).toHaveAttribute(
    'data-lesson',
    'ly_lesson2',
  );
});

test('2. Nút "Làm ngay Task 3" trên layer nền mở bài học và vào thẳng Task 3', async ({ page }) => {
  await openSample(page);
  await preview(page);
  await pobj(page, 'o_go3').click();
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk3']);
  await expect(nums(page).nth(2)).toHaveAttribute('aria-current', 'true');
});

test('3a. Xem nhanh Video, phóng to ảnh, Icon Note hiện trong khung bài học, có ✕; đổi Task thì đóng, không tự mở lại', async ({
  page,
}) => {
  await openLesson(page);

  // Video: khung nổi và nền tối chỉ nằm trong khung nội dung.
  await pobj(page, 'o_t1v').click();
  const video = frame(page).getByTestId('quick-video');
  await expect(video).toBeVisible();
  await expect(video).toHaveAttribute('data-bounded', '1');
  await covers(video.getByTestId('float-dim'), box(page));
  await within(video.locator('.lt-float__box'), box(page));
  // Trong Task: không có ✕ riêng; đóng bằng ✕ của menu dọc hoặc bấm vùng tối.
  await expect(video.getByTestId('float-close')).toHaveCount(0);
  // Menu phải vẫn bấm được: sang Task 2 thì khung nổi đóng (Video dừng theo).
  await nums(page).nth(1).click();
  await expect(video).toHaveCount(0);
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk2']);
  // Quay về Task 1: không tự mở lại.
  await nums(page).nth(0).click();
  await expect(pobj(page, 'o_t1v')).toBeVisible();
  await expect(video).toHaveCount(0);
  expect((await play(page)).quick).toBeNull();

  // Ảnh phóng to.
  await pobj(page, 'o_t1b').click();
  const zoom = frame(page).getByTestId('zoom-view');
  await expect(zoom).toBeVisible();
  await covers(zoom, box(page));
  await frame(page).getByTestId('lesson-close').click();
  await expect(zoom).toHaveCount(0);

  // Icon Note: khung nhỏ cạnh nút rồi khung Note, đều trong khung bài học.
  await pobj(page, 'o_t1n').click();
  const peek = frame(page).getByTestId('note-peek');
  await expect(peek).toBeVisible();
  await within(peek, box(page));
  await frame(page).getByTestId('note-peek-open').click();
  const note = frame(page).getByTestId('quick-note');
  await expect(note).toBeVisible();
  await covers(note.getByTestId('float-dim'), box(page));
  await within(note.locator('.lt-float__box'), box(page));
  // Bấm số Task khác khi Note đang mở: đóng; quay về không tự mở lại.
  await nums(page).nth(2).click();
  await expect(note).toHaveCount(0);
  await nums(page).nth(0).click();
  await expect(note).toHaveCount(0);
  await expect(peek).toHaveCount(0);
});

test('3b. Script của audio hiện trong khung bài học, có ✕', async ({ page }) => {
  await openLesson(page);
  const aud = pobj(page, 'o_t1au');
  await aud.click();
  await aud.hover();
  // Nút Script nằm cạnh Video / Icon Note nên bị che: gửi thẳng sự kiện bấm.
  await aud.getByTestId('audio-script').dispatchEvent('click');
  const script = frame(page).getByTestId('quick-script');
  await expect(script).toBeVisible();
  await expect(script).toHaveAttribute('data-bounded', '1');
  await covers(script.getByTestId('float-dim'), box(page));
  await within(script.locator('.lt-float__box'), box(page));
  await frame(page).getByTestId('lesson-close').click();
  await expect(script).toHaveCount(0);
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk1']);
});

test('3c. Layer phụ tự dựng của Task là khung nổi trong khung bài học: luôn có ✕, bấm nền tối / Esc đóng, đổi Task đóng', async ({
  page,
}) => {
  await openLesson(page);
  const float = frame(page).getByTestId('task-float');
  const open = async () => {
    await pobj(page, 'o_t1hint').click({ position: { x: 20, y: 40 } });
    await expect(float).toBeVisible();
  };
  await open();
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk1', 'ly_hint']);
  await expect(float).toHaveAttribute('data-float', 'ly_hint');
  // Nền tối và nội dung bị cắt theo khung nội dung (300, 150, 1320 × 780 trên khung 1920 × 1080).
  const clip = await float.evaluate((el) => getComputedStyle(el).clipPath);
  expect(clip).toMatch(/inset\(150px 300px( 150px 300px)?( round 24px)?\)/);
  await expect(pobj(page, 'o_htext')).toBeVisible();
  // ✕ của khung nổi.
  await float.getByTestId('layer-close').click();
  await expect(float).toHaveCount(0);
  // Esc đóng khung nổi, không thoát Xem trước, không đóng bài học.
  await open();
  await page.keyboard.press('Escape');
  await expect(float).toHaveCount(0);
  await expect(player(page)).toBeVisible();
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk1']);
  // Bấm nền tối.
  await open();
  await float.getByTestId('task-float-dim').click({ position: { x: 400, y: 200 } });
  await expect(float).toHaveCount(0);
  // Menu phải vẫn bấm được khi khung nổi mở; đổi Task thì đóng, quay về không tự mở lại.
  await open();
  await nums(page).nth(1).click();
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk2']);
  await nums(page).nth(0).click();
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk1']);
  // ✕ của menu dọc đóng khung nổi trước; ✕ lần nữa mới đóng bài học.
  await open();
  await frame(page).getByTestId('lesson-close').click();
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk1']);
  await frame(page).getByTestId('lesson-close').click();
  expect(await shown(page)).toEqual(['ly_base1']);
});

test('4. Toàn màn hình của khung nổi phủ cả màn hình; ✕ / Esc thu về khung; ✕ / Esc lần nữa mới đóng', async ({
  page,
}) => {
  await openLesson(page);
  await pobj(page, 'o_t1v').click();
  const video = frame(page).getByTestId('quick-video');
  await video.getByTestId('float-full').click();
  await expect(video).toHaveAttribute('data-full', '1');
  await covers(video, frame(page));
  // Ở toàn màn hình không đổi Task được bằng phím.
  await page.keyboard.press('Alt+ArrowDown');
  expect((await play(page)).cur).toEqual({ ly_lesson: 'tk1' });
  // Nút toàn màn hình thu về khung nổi trong khung bài học (không có ✕ riêng).
  await video.getByTestId('float-full').click();
  await expect(video).toBeVisible();
  await expect(video).not.toHaveAttribute('data-full', '1');
  await covers(video.getByTestId('float-dim'), box(page));
  // ✕ của menu dọc đóng khung nổi; vẫn đứng ở Task 1.
  await frame(page).getByTestId('lesson-close').click();
  await expect(video).toHaveCount(0);
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk1']);

  // Bằng Esc: toàn màn hình → khung nổi → đóng.
  await pobj(page, 'o_t1v').click();
  await video.getByTestId('float-full').click();
  await expect(video).toHaveAttribute('data-full', '1');
  await page.keyboard.press('Escape');
  await expect(video).not.toHaveAttribute('data-full', '1');
  await page.keyboard.press('Escape');
  await expect(video).toHaveCount(0);
  await expect(player(page)).toBeVisible();

  // Ảnh phóng to trong Task cũng có toàn màn hình.
  await pobj(page, 'o_t1b').click();
  const zoom = frame(page).getByTestId('zoom-view');
  await zoom.getByTestId('zoom-full').click();
  await covers(zoom, frame(page));
  await zoom.getByTestId('zoom-full').click();
  await covers(zoom, box(page));
  await frame(page).getByTestId('lesson-close').click();
  await expect(zoom).toHaveCount(0);
});

test('5. Focus bật / tắt; Esc lùi đúng thứ tự; Task "Đặt lại" và "Giữ nguyên"', async ({
  page,
}) => {
  await openLesson(page);
  const shell = frame(page).getByTestId('lesson-shell');
  const dim = frame(page).getByTestId('lesson-dim');
  const focus = frame(page).getByTestId('lesson-focus');
  await expect(dim).toHaveCount(0);
  await focus.click();
  await expect(shell).toHaveAttribute('data-focus', '1');
  await expect(dim).toBeVisible();
  expect(Number(await dim.evaluate((el) => getComputedStyle(el).opacity))).toBeCloseTo(0.8, 2);
  // Nội dung hiện hành và nút số Task vẫn bấm được khi Focus bật.
  await pobj(page, 'o_t1hint').click({ position: { x: 20, y: 40 } });
  await expect(frame(page).getByTestId('task-float')).toBeVisible();
  // Esc: khung nổi trước, rồi Focus; không đóng bài học, không thoát Xem trước.
  await page.keyboard.press('Escape');
  await expect(frame(page).getByTestId('task-float')).toHaveCount(0);
  await expect(dim).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dim).toHaveCount(0);
  await expect(player(page)).toBeVisible();
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk1']);
  // Bấm vùng phủ thì tắt; đổi Task khi Focus bật vẫn được.
  await focus.click();
  await nums(page).nth(1).click();
  expect((await play(page)).cur).toEqual({ ly_lesson: 'tk2' });
  await expect(dim).toBeVisible();
  await dim.click({ position: { x: 8, y: 8 } });
  await expect(dim).toHaveCount(0);

  // "Khi mở lại": Task 1 của bài 1 Đặt lại; Task 2 của bài 2 Giữ nguyên.
  const touch = (id: string) =>
    page.evaluate((oid) => (window as any).__scPlay.rt.setShown(oid, 0), id);
  await nums(page).nth(0).click();
  await touch('o_t1b');
  expect('o_t1b' in (await play(page)).shown).toBe(true);
  await nums(page).nth(1).click();
  await nums(page).nth(0).click();
  expect('o_t1b' in (await play(page)).shown).toBe(false);

  await frame(page).getByTestId('lesson-close').click();
  const next = page.getByTestId('play-bar').getByRole('button', { name: /Sau/ });
  await next.click();
  await next.click();
  await pobj(page, 'o_start3').click();
  await nums(page).nth(1).click();
  expect((await play(page)).cur).toEqual({ ly_lesson2: 'tk22' });
  await touch('o_t22q');
  await nums(page).nth(2).click();
  await nums(page).nth(1).click();
  expect('o_t22q' in (await play(page)).shown).toBe(true);
});

test('6. Hiện đáp án, Làm lại; Quiz tính điểm hiện điểm trong card; không có ✓ hay "Hoàn thành"', async ({
  page,
}) => {
  await openLesson(page);
  // Task 1 không bật Hiện đáp án: chỉ có Làm lại.
  await expect(frame(page).getByTestId('task-cmd')).toHaveText(['Làm lại']);
  await nums(page).nth(2).click();
  await expect(frame(page).getByTestId('task-cmd')).toHaveText(['Hiện đáp án', 'Làm lại']);

  // Hiện đáp án: nút bật / tắt, áp cho mọi quiz của Task.
  await expect(cmd(page, 'showAnswer')).toHaveAttribute('aria-pressed', 'false');
  await cmd(page, 'showAnswer').click();
  await expect(cmd(page, 'showAnswer')).toHaveAttribute('aria-pressed', 'true');
  expect((await play(page)).reveal).toEqual({ o_t3q: true, o_t3p: true });
  await cmd(page, 'showAnswer').click();
  await expect(cmd(page, 'showAnswer')).toHaveAttribute('aria-pressed', 'false');
  expect((await play(page)).reveal).toEqual({});

  // Làm lại: Task về trạng thái đầu, tắt Hiện đáp án.
  await cmd(page, 'showAnswer').click();
  await page.evaluate(() => (window as any).__scPlay.rt.setShown('o_t3s', 0));
  expect('o_t3s' in (await play(page)).shown).toBe(true);
  await cmd(page, 'retry').click();
  expect('o_t3s' in (await play(page)).shown).toBe(false);
  await expect(cmd(page, 'showAnswer')).toHaveAttribute('aria-pressed', 'false');

  // Quiz thường không có phần điểm; Quiz Card tính điểm (Task 4) hiện điểm ngay trong card.
  await expect(pobj(page, 'o_t3q').getByTestId('quiz-score')).toHaveCount(0);
  await nums(page).nth(3).click();
  await expect(pobj(page, 'o_t4q').getByTestId('quiz-score')).toBeVisible();

  // Task không đánh giá hoàn thành: nút số chỉ có số, không có dòng "Hoàn thành".
  await expect(nums(page)).toHaveText(['1', '2', '3', '4']);
  await expect(frame(page).getByTestId('lesson-shell')).not.toContainText('Hoàn thành');
  await expect(frame(page).getByTestId('lesson-shell')).not.toContainText('✓');
});

test('7. Lesson plan hiện trong khung (chỉ đọc), bấm lại hoặc bấm số Task để rời; Take note bấm được', async ({
  page,
}) => {
  await openLesson(page);
  const plan = frame(page).getByTestId('lesson-plan');
  const info = frame(page).getByTestId('lesson-info');
  await pobj(page, 'o_t1hint').click({ position: { x: 20, y: 40 } });
  await plan.click();
  await expect(info).toBeVisible();
  await covers(info, box(page));
  await expect(info).toContainText('Mục tiêu');
  await expect(info.locator('[contenteditable="true"], textarea, input')).toHaveCount(0);
  await expect(plan).toHaveAttribute('aria-pressed', 'true');
  // Mở Task thông tin thì khung nổi của Task đóng; Task hiện hành vẫn là Task 1 nhưng nút số không tô.
  await expect(frame(page).getByTestId('task-float')).toHaveCount(0);
  expect((await play(page)).cur).toEqual({ ly_lesson: 'tk1' });
  await expect(nums(page).nth(0)).toHaveAttribute('aria-current', 'false');
  await expect(frame(page).getByTestId('task-bar')).toHaveCount(0);
  // Bấm lại để rời.
  await plan.click();
  await expect(info).toHaveCount(0);
  await expect(nums(page).nth(0)).toHaveAttribute('aria-current', 'true');
  // Bấm số của Task đang hiện, hoặc số Task khác, cũng rời.
  await plan.click();
  await nums(page).nth(0).click();
  await expect(info).toHaveCount(0);
  await plan.click();
  await nums(page).nth(1).click();
  await expect(info).toHaveCount(0);
  expect((await play(page)).cur).toEqual({ ly_lesson: 'tk2' });
  // Take note (đợt 7.5) bấm được; kiểm chi tiết ở m7-note.
  await expect(frame(page).getByTestId('lesson-note')).toBeEnabled();
});

test('8. Ngoài Task, khung nổi vẫn giữa slide và phủ cả slide như cũ', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [
    {
      id: 'o_vid',
      type: 'video',
      name: 'Video',
      x: 200,
      y: 200,
      w: 320,
      h: 180,
      config: { src: 'https://www.w3schools.com/html/mov_bbb.mp4' },
    },
  ]);
  await preview(page);
  await pobj(page, 'o_vid').click();
  const video = frame(page).getByTestId('quick-video');
  await expect(video).toBeVisible();
  await expect(video).not.toHaveAttribute('data-bounded', '1');
  await covers(video, frame(page));
  await covers(video.getByTestId('float-dim'), frame(page));
  // ✕ ở toàn màn hình đóng luôn (không có bước thu về khung như trong Task).
  await video.getByTestId('float-full').click();
  await video.getByTestId('float-close').click();
  await expect(video).toHaveCount(0);
});

test('9. Đổi theme thì khung bài học đổi theo token; LessonView không có mã màu cứng', async ({
  page,
}) => {
  await openSample(page);
  await preview(page);
  await pobj(page, 'o_start').click();
  const radius = () => box(page).evaluate((el) => getComputedStyle(el).borderRadius);
  const activeBg = () =>
    nums(page)
      .nth(0)
      .evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(await radius()).toBe('24px');
  const before = await activeBg();
  await page.keyboard.press('Escape');
  await expect(player(page)).toHaveCount(0);

  await editCourse(
    page,
    `for (const sc of d.scenes) for (const sl of sc.slides) for (const ly of sl.layers)
       if (ly.kind === 'lesson' && ly.lesson?.shell?.focus) delete ly.lesson.shell.focus.dim;
     d.theme.tokens.lesson.frameRadius = 6;
     d.theme.tokens.lesson.menuActiveBg = 'success';
     d.theme.tokens.lesson.focusDim = 0.6;`,
  );
  await preview(page);
  await pobj(page, 'o_start').click();
  expect(await radius()).toBe('6px');
  expect(await activeBg()).not.toBe(before);
  await frame(page).getByTestId('lesson-focus').click();
  const dim = frame(page).getByTestId('lesson-dim');
  expect(Number(await dim.evaluate((el) => getComputedStyle(el).opacity))).toBeCloseTo(0.6, 2);

  // Thành phần bài giảng chỉ lấy màu từ token theme.
  const src = readFileSync('src/lecture/LessonView.tsx', 'utf8');
  expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  expect(src).not.toMatch(/\brgba?\(/);
});
