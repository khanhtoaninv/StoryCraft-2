// Mốc 7 · đợt 7.6 · hồi quy và nghiệm thu (DE-XUAT-KE-HOACH-MOC-7.md mục 8, SPEC §13 mục 6, 6b, 7):
// các ý của tiêu chí nghiệm thu chưa có ca kiểm trình duyệt ở m7-day / m7-soan / m7-note.
import { expect, test, type Page } from './fixtures';
import { editCourse, openSample } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const frame = (page: Page) => page.getByTestId('play-frame');
const pobj = (page: Page, id: string) => frame(page).locator(`[data-oid="${id}"]`);
const player = (page: Page) => page.getByTestId('player');
const nums = (page: Page) => frame(page).getByTestId('lesson-num');
const shown = (page: Page): Promise<string[]> =>
  frame(page)
    .locator('.lt-layer')
    .evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.layer!));
const playing = (page: Page): Promise<string | null> =>
  page.evaluate(() => (window as any).__scPlay.sound.playing);
const soundKinds = (page: Page): Promise<string[]> =>
  page.evaluate(() => (window as any).__scPlay.sound.log.map((x: any) => x.kind));
const events = (page: Page): Promise<string[]> =>
  page.evaluate(() => [...(window as any).__scPlay.events]);
const runShown = (page: Page): Promise<Record<string, number>> =>
  page.evaluate(() => (window as any).__scPlay.rt.run.shown);
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(player(page)).toBeVisible();
}
async function openLesson(page: Page) {
  await openSample(page);
  await preview(page);
  await pobj(page, 'o_start').click();
  await expect(nums(page)).toHaveCount(4);
}

test('1. Đổi Task hoặc đóng bài học thì âm đang phát dừng, không tự phát lại; mở Lesson plan thì âm không dừng', async ({
  page,
}) => {
  await openLesson(page);
  const aud = pobj(page, 'o_t1au');

  // Đổi Task: âm dừng.
  await aud.click();
  await expect.poll(() => playing(page)).toBe('o_t1au');
  await nums(page).nth(1).click();
  await expect.poll(() => playing(page)).toBeNull();
  expect((await soundKinds(page)).at(-1)).toBe('stop');
  // Quay về Task 1: không tự phát lại.
  await nums(page).nth(0).click();
  await expect(aud).toBeVisible();
  expect(await playing(page)).toBeNull();
  expect((await soundKinds(page)).at(-1)).toBe('stop');

  // Mở Lesson plan: không rời Task, âm không bị dừng (không có thêm lệnh dừng).
  await aud.click();
  await expect.poll(() => playing(page)).toBe('o_t1au');
  const stops = (await soundKinds(page)).filter((k) => k === 'stop').length;
  await frame(page).getByTestId('lesson-plan').click();
  expect((await soundKinds(page)).filter((k) => k === 'stop').length).toBe(stops);
  await frame(page).getByTestId('lesson-plan').click();

  // Đóng bài học: âm dừng. (Âm mẫu ngắn: chờ nó tự hết rồi phát lại từ đầu.)
  await expect.poll(() => playing(page)).toBeNull();
  await aud.click();
  await expect.poll(() => playing(page)).toBe('o_t1au');
  await frame(page).getByTestId('lesson-close').click();
  await expect.poll(() => playing(page)).toBeNull();
  expect((await soundKinds(page)).at(-1)).toBe('stop');
  expect(await shown(page)).toEqual(['ly_base1']);
});

test('2. Video đang xem nhanh: đổi Task hoặc đóng bài học thì khung đóng và video bị gỡ (dừng); mở lại bài học không còn khung nổi', async ({
  page,
}) => {
  await openLesson(page);
  const quick = frame(page).getByTestId('quick-video');
  const detached = async (go: () => Promise<void>) => {
    await pobj(page, 'o_t1v').click();
    await expect(quick).toBeVisible();
    const el = await quick.locator('video').first().elementHandle();
    expect(el).not.toBeNull();
    await go();
    await expect(quick).toHaveCount(0);
    // Phần tử video không còn trong trang nên không thể tiếp tục phát.
    expect(await el!.evaluate((v) => v.isConnected)).toBe(false);
    expect(await el!.evaluate((v) => (v as HTMLVideoElement).paused)).toBe(true);
  };

  await detached(() => nums(page).nth(1).click());
  await expect(frame(page).locator('video')).toHaveCount(0);
  await nums(page).nth(0).click();
  await expect(quick).toHaveCount(0);

  // ✕ của menu dọc đóng khung nổi (video bị gỡ) trước; ✕ lần nữa mới đóng bài học.
  await detached(() => frame(page).getByTestId('lesson-close').click());
  await frame(page).getByTestId('lesson-close').click();
  expect(await shown(page)).toEqual(['ly_base1']);
  await expect(frame(page).locator('video')).toHaveCount(0);
  // Mở lại bài học: vào Task 1, không có khung nổi nào.
  await pobj(page, 'o_start').click();
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk1']);
  await expect(quick).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__scPlay.rt.getState().quick)).toBeNull();
});

test('3. Khi dạy: đối tượng tự do trong Task nằm đúng chỗ so với Block gốc; Block gốc phủ đúng khung nội dung', async ({
  page,
}) => {
  await openLesson(page);
  await nums(page).nth(2).click();
  const [fr, root, free, box] = await Promise.all([
    frame(page).boundingBox(),
    pobj(page, 'o_t3').boundingBox(),
    pobj(page, 'o_t3s').boundingBox(),
    frame(page).getByTestId('lesson-frame').boundingBox(),
  ]);
  const k = fr!.width / 1920;
  // Block gốc nằm trong khung nội dung (300, 150, 1320 × 780), cách 4 cạnh một lề 20 (bản 7).
  expect(Math.abs(root!.x - (fr!.x + 320 * k))).toBeLessThan(2);
  expect(Math.abs(root!.y - (fr!.y + 170 * k))).toBeLessThan(2);
  expect(Math.abs(root!.width - 1280 * k)).toBeLessThan(2);
  expect(Math.abs(root!.height - 740 * k)).toBeLessThan(2);
  expect(Math.abs(root!.x - (box!.x + 20 * k))).toBeLessThan(2);
  expect(Math.abs(root!.y - (box!.y + 20 * k))).toBeLessThan(2);
  // Đối tượng tự do: x = 960, y = 40 tính từ góc Block gốc, không bị luồng đẩy đi.
  expect(Math.abs(free!.x - (root!.x + 960 * k))).toBeLessThan(2);
  expect(Math.abs(free!.y - (root!.y + 40 * k))).toBeLessThan(2);
  expect(Math.abs(free!.width - 300 * k)).toBeLessThan(2);
});

test('4. enterTask / leaveTask đúng nguồn và đúng thứ tự khi bấm thật (đổi Task, bấm lại, đóng bài học, mở thẳng Task 3)', async ({
  page,
}) => {
  await openSample(page);
  await editCourse(
    page,
    `const sl = d.scenes[0].slides[0];
     const t = (id, event, source, value) =>
       sl.triggers.push({ id, event, source, action: 'emit', target: null, value, conds: [] });
     t('tn1', 'enterTask', null, 'vao');
     t('tn2', 'enterTask', 'tk2', 'vao2');
     t('tn3', 'leaveTask', 'tk1', 'roi1');
     t('tn4', 'leaveTask', 'tk2', 'roi2');`,
  );
  await preview(page);
  await pobj(page, 'o_start').click();
  await expect(nums(page)).toHaveCount(4);
  expect(await events(page)).toEqual(['vao']);
  // Task 1 → Task 2: rời Task 1 trước, rồi vào Task 2.
  await nums(page).nth(1).click();
  expect(await events(page)).toEqual(['vao', 'roi1', 'vao', 'vao2']);
  // Bấm lại Task đang hiện: không phát gì.
  await nums(page).nth(1).click();
  expect(await events(page)).toEqual(['vao', 'roi1', 'vao', 'vao2']);
  // Mở Lesson plan rồi rời: không rời Task, không phát gì.
  await frame(page).getByTestId('lesson-plan').click();
  await frame(page).getByTestId('lesson-plan').click();
  expect(await events(page)).toEqual(['vao', 'roi1', 'vao', 'vao2']);
  // ✕ của bài học: rời Task 2.
  await frame(page).getByTestId('lesson-close').click();
  expect(await events(page)).toEqual(['vao', 'roi1', 'vao', 'vao2', 'roi2']);
  // "Làm ngay Task 3" khi bài học đóng: chỉ vào Task 3, không vào Task 1 trước.
  await pobj(page, 'o_go3').click();
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk3']);
  expect(await events(page)).toEqual(['vao', 'roi1', 'vao', 'vao2', 'roi2', 'vao']);
});

test('5. Task "Đặt lại": quay về thì đối tượng trong layer phụ tự dựng cũng về đầu; "Giữ nguyên" thì giữ, khung nổi vẫn đóng', async ({
  page,
}) => {
  await openSample(page);
  const touch = (id: string) =>
    page.evaluate((oid) => (window as any).__scPlay.rt.setShown(oid, 0), id);
  const float = frame(page).getByTestId('task-float');

  // Đặt lại (mặc định của Task 1).
  await preview(page);
  await pobj(page, 'o_start').click();
  await pobj(page, 'o_t1hint').click({ position: { x: 20, y: 40 } });
  await expect(float).toBeVisible();
  await touch('o_htext');
  expect('o_htext' in (await runShown(page))).toBe(true);
  await nums(page).nth(1).click();
  await nums(page).nth(0).click();
  await expect(float).toHaveCount(0);
  expect('o_htext' in (await runShown(page))).toBe(false);
  await page.keyboard.press('Escape');
  await expect(player(page)).toHaveCount(0);

  // Giữ nguyên: nội dung layer phụ giữ, nhưng khung nổi không tự mở lại.
  await editCourse(
    page,
    `d.scenes[0].slides[0].layers.find((l) => l.id === 'tk1').media = { onRevisit: 'keep' };`,
  );
  await preview(page);
  await pobj(page, 'o_start').click();
  await pobj(page, 'o_t1hint').click({ position: { x: 20, y: 40 } });
  await expect(float).toBeVisible();
  await touch('o_htext');
  await nums(page).nth(1).click();
  await nums(page).nth(0).click();
  await expect(float).toHaveCount(0);
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk1']);
  expect('o_htext' in (await runShown(page))).toBe(true);
  // Đóng rồi mở lại bài học: Task "Giữ nguyên" vẫn giữ.
  await frame(page).getByTestId('lesson-close').click();
  await pobj(page, 'o_start').click();
  expect(await shown(page)).toEqual(['ly_base1', 'ly_lesson', 'tk1']);
  expect('o_htext' in (await runShown(page))).toBe(true);
});
