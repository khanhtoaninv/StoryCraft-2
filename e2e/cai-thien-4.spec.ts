// Đợt cải thiện 4 (sau kiểm tay mốc 0–4): Alt + kéo = nhân đôi; âm của Hình / Text tự gán theo
// thứ tự (`audios`), nghe bằng nút loa ở góc (thanh thời gian, nghe lại); chuyển dữ liệu bản 2 → 3.
import { expect, test, type Page } from './fixtures';
import {
  addObjects,
  canvas,
  confirmIn,
  course,
  createCourse,
  dragScreen,
  editCourse,
  objByName,
  objs,
  rectOf,
  sampleCourse,
  selectInTree,
  toScreen,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__scPlay không có kiểu ở phía kiểm */

const near = (a: number, b: number, tol = 3) =>
  expect(Math.abs(a - b), `${a} ≈ ${b}`).toBeLessThanOrEqual(tol);
const panel = (page: Page) => page.getByTestId('panel');
const frame = (page: Page) => page.getByTestId('play-frame');
const pobj = (page: Page, id: string) => frame(page).locator(`[data-oid="${id}"]`);
const soundLog = (page: Page): Promise<any[]> =>
  page.evaluate(() => (window as any).__scPlay.sound.log);
const shownOf = (page: Page, id: string): Promise<number> =>
  page.evaluate((i) => (window as any).__scPlay.rt.run.shown[i] ?? 0, id);

/** Tệp WAV im lặng dài `sec` giây. */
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
const mp3 = (name: string) => ({
  name,
  mimeType: 'audio/mpeg',
  buffer: Buffer.from(`ID3-giả-${name}`),
});

// ----- D3: Alt + kéo = nhân đôi -----

test('D3: giữ Alt rồi kéo = nhân đôi; bản gốc đứng yên, bản sao nằm ở chỗ thả; một bước hoàn tác', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [{ name: 'A', x: 300, y: 300, w: 200, h: 100 }]);
  const r = await rectOf(page, 'A');
  const from = await toScreen(page, r.x + r.w / 2, r.y + r.h / 2);
  const to = await toScreen(page, r.x + r.w / 2 + 400, r.y + r.h / 2 + 120);
  await page.keyboard.down('Alt');
  await dragScreen(page, from, to);
  await page.keyboard.up('Alt');
  const list = await objs(page);
  expect(list).toHaveLength(2);
  expect(list[0]).toMatchObject({ name: 'A', x: 300, y: 300 });
  near(list[1].x, 700);
  near(list[1].y, 420);
  expect(list[1].id).not.toBe(list[0].id);
  await page.keyboard.press('Control+z');
  expect(await objs(page)).toHaveLength(1);

  // Alt + bấm mà không kéo: không nhân đôi.
  await page.keyboard.down('Alt');
  await page.mouse.click(from.x, from.y);
  await page.keyboard.up('Alt');
  expect(await objs(page)).toHaveLength(1);
});

test('D3: Alt + kéo một con trong dòng dàn trang của Block: bản sao nằm ngay sau bản gốc', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [
    {
      id: 'o_b',
      name: 'Khối',
      type: 'block',
      x: 200,
      y: 150,
      w: 700,
      h: 700,
      clip: false,
      layout: { mode: 'flex', dir: 'column', gap: 20, padding: 20, align: 'stretch' },
    },
    { name: 'K1', parent: 'o_b', order: 0, sizing: { w: 'fill', h: 'fixed' } },
    { name: 'K2', parent: 'o_b', order: 1, sizing: { w: 'fill', h: 'fixed' } },
  ]);
  await selectInTree(page, 'K1');
  const r = await rectOf(page, 'K1');
  const from = await toScreen(page, r.x + r.w / 2, r.y + r.h / 2);
  await page.keyboard.down('Alt');
  await dragScreen(page, from, { x: from.x + 40, y: from.y + 30 });
  await page.keyboard.up('Alt');
  const kids = (await objs(page))
    .filter((o) => o.parent === 'o_b')
    .sort((a, b) => a.order - b.order);
  expect(kids.map((o) => o.name)).toEqual(['K1', 'K1', 'K2']);
});

// ----- D4: âm của Hình / Text -----

const twoImages = {
  id: 'o_pic',
  name: 'Hình',
  type: 'image',
  x: 300,
  y: 200,
  w: 400,
  h: 300,
  img: { items: [{}, {}] },
};

test('D4 (soạn): âm n đi với hình n; Panel chỉ hiện âm của hình đang chọn (bản 5)', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [twoImages]);
  await selectInTree(page, 'Hình');
  await expect(panel(page).getByTestId('audio-name')).toHaveText('Chưa có');
  await page.getByTestId('audio-file').setInputFiles(mp3('mot.mp3'));
  await expect(panel(page).getByTestId('audio-name')).toHaveText('mot.mp3');
  let o = await objByName(page, 'Hình');
  expect(o.audios).toHaveLength(1);
  expect(o.audios[0]).toMatch(/^asset:/);
  // Có âm thì có biểu tượng loa trên màn thao tác.
  await expect(canvas(page).locator('[data-oid="o_pic"] > .lt-badge')).toHaveAttribute(
    'data-badge',
    'audio',
  );

  // Sang Hình 2: chưa có âm (không còn dùng chung âm của Hình 1); tải lên thì âm đi với Hình 2.
  await panel(page).getByRole('button', { name: 'Khối 2', exact: true }).click();
  await expect(panel(page).getByTestId('audio-name')).toHaveText('Chưa có');
  await page.getByTestId('audio-file').setInputFiles(mp3('hai.mp3'));
  await expect(panel(page).getByTestId('audio-name')).toHaveText('hai.mp3');
  o = await objByName(page, 'Hình');
  expect(o.audios).toHaveLength(2);
  expect(o.audios[1]).not.toBe(o.audios[0]);
  const lib = (await course(page)).library;
  expect(lib[o.audios[1].slice(6)]).toMatchObject({ name: 'hai.mp3', type: 'audio' });

  // Gỡ âm của Hình 2 (có hỏi): còn âm của Hình 1.
  await panel(page).getByTestId('audio-remove-at').click();
  await confirmIn(page, 'Gỡ');
  expect((await objByName(page, 'Hình')).audios).toHaveLength(1);
  await expect(panel(page).getByTestId('audio-name')).toHaveText('Chưa có');
  await panel(page).getByRole('button', { name: 'Khối 1', exact: true }).click();
  await expect(panel(page).getByTestId('audio-name')).toHaveText('mot.mp3');
  await panel(page).getByTestId('audio-remove-at').click();
  await confirmIn(page, 'Gỡ');
  expect((await objByName(page, 'Hình')).audios).toBeUndefined();
  await expect(canvas(page).locator('[data-oid="o_pic"] > .lt-badge')).toHaveCount(0);
});

async function playSetup(page: Page) {
  await createCourse(page);
  await addObjects(page, [{ ...twoImages, audios: ['asset:a_1', 'asset:a_2'] }]);
  await editCourse(
    page,
    `d.library.a_1 = { name: 'mot.wav', type: 'audio', src: ${JSON.stringify(wav(20))} };
     d.library.a_2 = { name: 'hai.wav', type: 'audio', src: ${JSON.stringify(wav(20))} };
     for (const sc of d.scenes) for (const sl of sc.slides) if (sl.id === s.slideId)
       sl.triggers.push({ id: 't_next', event: 'click', source: 'o_pic', action: 'nextImage', target: 'o_pic', conds: [] });`,
  );
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
}

test('D4 (dạy): bấm Hình làm việc của Hình; nghe bằng nút loa (lần 1 phát, lần 2 dừng), âm theo hình đang hiện', async ({
  page,
}) => {
  await playSetup(page);
  const listen = pobj(page, 'o_pic').getByRole('button', { name: 'Nghe' });
  const stopBtn = pobj(page, 'o_pic').getByRole('button', { name: 'Dừng âm' });
  await listen.click();
  let log = await soundLog(page);
  expect(log.filter((x) => x.kind === 'play')).toMatchObject([
    { src: 'asset:a_1', source: 'o_pic' },
  ]);
  expect(await shownOf(page, 'o_pic')).toBe(0); // bấm nút loa không chạy trigger của Hình
  await expect(stopBtn).toHaveAttribute('aria-pressed', 'true');
  await stopBtn.click();
  log = await soundLog(page);
  expect(log[log.length - 1].kind).toBe('stop');
  await expect(listen).toHaveAttribute('aria-pressed', 'false');

  // Bấm vào thân Hình: sang hình 2, không phát âm.
  await pobj(page, 'o_pic').click({ position: { x: 20, y: 200 } });
  expect(await shownOf(page, 'o_pic')).toBe(1);
  expect((await soundLog(page)).filter((x) => x.kind === 'play')).toHaveLength(1);
  // Hình 2 đang hiện: nút loa phát âm 2.
  await listen.click();
  const plays = (await soundLog(page)).filter((x) => x.kind === 'play');
  expect(plays[plays.length - 1]).toMatchObject({ src: 'asset:a_2', source: 'o_pic' });
});

test('D4 (dạy): đang nghe, rê chuột vào nút loa hiện thanh thời gian để tua và nút nghe lại', async ({
  page,
}) => {
  await playSetup(page);
  const badge = pobj(page, 'o_pic').locator('.lt-badge');
  // Thanh điều khiển của nút loa vẽ ở lớp trên cùng của khung (không nằm trong đối tượng).
  const ctl = page.getByTestId('audio-ctl');
  await expect(ctl).toHaveCount(0); // chưa phát thì chưa có
  await pobj(page, 'o_pic').getByRole('button', { name: 'Nghe' }).click();
  await page.mouse.move(5, 5);
  await expect(ctl).toBeHidden(); // đang phát nhưng chưa rê chuột vào
  await badge.hover();
  await expect(ctl).toBeVisible();
  const bar = ctl.getByLabel('Vị trí phát');
  await expect(bar).toBeVisible();
  await bar.fill('500');
  let log = await soundLog(page);
  expect(log[log.length - 1]).toMatchObject({ kind: 'seek', at: 0.5, source: 'o_pic' });
  const pos = await page.evaluate(() => (window as any).__scPlay.sound.position());
  near(pos.t, pos.d / 2, 1);

  await ctl.getByRole('button', { name: 'Nghe lại từ đầu' }).click();
  log = await soundLog(page);
  expect(log[log.length - 1]).toMatchObject({ kind: 'restart', source: 'o_pic' });
  const again = await page.evaluate(() => (window as any).__scPlay.sound.position());
  expect(again.t).toBeLessThan(2);
  // Tua và nghe lại không chạy trigger của Hình, không dừng âm.
  expect(await shownOf(page, 'o_pic')).toBe(0);
  await expect(pobj(page, 'o_pic').getByRole('button', { name: 'Dừng âm' })).toBeVisible();
});

test('nhập course bản 2 có `audio` cũ: tự chuyển thành `audios` (formatVersion 3)', async ({
  page,
}) => {
  const old = sampleCourse();
  old.formatVersion = 2;
  old.id = 'c_cu_ban_2';
  old.title = 'Course bản 2';
  old.scenes[0].slides[0].layers[0].objects.push(
    {
      id: 'o_cu_1',
      type: 'text',
      name: 'Chữ có âm',
      x: 10,
      y: 10,
      w: 200,
      h: 80,
      text: 'Hi',
      audio: 'asset:a_cu',
    },
    {
      id: 'o_cu_2',
      type: 'image',
      name: 'Hình có âm từng hình',
      x: 10,
      y: 200,
      w: 200,
      h: 150,
      img: { items: [{ kind: 'color' }, { kind: 'color', audio: 'asset:a_cu' }] },
    },
  );
  old.library.a_cu = { name: 'cu.wav', type: 'audio', src: wav(1) };
  await page.goto('/');
  await page.getByTestId('course-file').setInputFiles({
    name: 'ban-2.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(old)),
  });
  const item = page.getByTestId('course-item').filter({ hasText: 'Course bản 2' });
  await expect(item).toHaveCount(1);
  await item.getByRole('button').first().click();
  await expect(canvas(page)).toBeVisible();
  const c = await course(page);
  expect(c.formatVersion).toBe(10);
  const list = c.scenes[0].slides[0].layers[0].objects;
  const a = list.find((o: any) => o.id === 'o_cu_1');
  const b = list.find((o: any) => o.id === 'o_cu_2');
  expect(a.audios).toEqual(['asset:a_cu']);
  expect('audio' in a).toBe(false);
  expect(b.audios).toEqual([null, 'asset:a_cu']);
  expect(JSON.stringify(b.img)).not.toContain('audio');
});
