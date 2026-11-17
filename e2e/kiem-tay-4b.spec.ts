// Đợt 0.6.21 (kiểm tay lần 4, SPEC bản 1.4): F4 màu nút loa tự động, F5 đang phát là Dừng nền đỏ,
// F10 bộ chuyển ‹ Hình x / n › kèm âm, F16 Audio độc lập phát như nút loa, F17 cỡ Video cao bằng icon,
// F20 Icon không nền.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import {
  addObjects,
  canvas,
  course,
  createCourse,
  editCourse,
  objByName,
  pickFromSplit,
  selectInTree,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const C = JSON.parse(readFileSync('docs/theme-mac-dinh.json', 'utf8')).tokens.color;
const rgb = (hex: string) =>
  `rgb(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)})`;
const panel = (page: Page) => page.getByTestId('panel');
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
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
}

test('F4 / F5: nút loa của Hình lấy màu nền của khối; đang phát thì đảo màu', async ({ page }) => {
  await editCourse(
    page,
    `d.library.a_tom = { name: 'tom.wav', type: 'audio', src: ${JSON.stringify(wav(6))} };`,
  );
  await addObjects(page, [
    {
      id: 'o_light',
      name: 'Hình sáng',
      x: 100,
      y: 100,
      w: 400,
      h: 300,
      style: { fill: 'token:color.card' },
      img: { items: [{}] },
      audios: ['asset:a_tom'],
    },
    {
      id: 'o_accent',
      name: 'Hình cam',
      x: 700,
      y: 100,
      w: 400,
      h: 300,
      style: { fill: 'token:color.accent' },
      img: { items: [{}] },
      audios: ['asset:a_tom'],
    },
  ]);
  await preview(page);
  const light = frame(page).locator('[data-badge-btn="o_light"]');
  const onAccent = frame(page).locator('[data-badge-btn="o_accent"]');
  // Đồng bộ 10: nút loa lấy màu nền của khối (nền trắng → nút trắng; nền cam → nút cam).
  await expect(light).toHaveCSS('background-color', rgb(C.card));
  await expect(onAccent).toHaveCSS('background-color', rgb(C.accent));
  const fg = await light.evaluate((el) => getComputedStyle(el).color);

  // Đang phát: đảo màu (nền = màu icon, icon = màu nền), không còn nền đỏ.
  await light.click();
  await expect(light).toHaveAttribute('aria-label', 'Dừng âm');
  await expect(light).toHaveCSS('background-color', fg);
  await expect(light).toHaveCSS('color', rgb(C.card));
  await light.click();
  await expect(light).toHaveCSS('background-color', rgb(C.card));
});

test('F5 / F16: đối tượng Audio đang phát đảo màu, rê chuột có bảng điều khiển như nút loa', async ({
  page,
}) => {
  await editCourse(
    page,
    `d.library.a_tom = { name: 'tom.wav', type: 'audio', src: ${JSON.stringify(wav(6))} };`,
  );
  await addObjects(page, [
    {
      id: 'o_aud',
      name: 'Audio',
      type: 'audio',
      x: 300,
      y: 300,
      w: 96,
      h: 96,
      config: { src: 'asset:a_tom' },
    },
  ]);
  await preview(page);
  const aud = frame(page).locator('[data-oid="o_aud"]');
  await expect(aud).toHaveCSS('background-color', rgb(C.card));
  const fg = await aud.evaluate((el) => getComputedStyle(el).color);
  await aud.click();
  await expect(aud).toHaveCSS('background-color', fg);
  await expect(aud).toHaveCSS('color', rgb(C.card));
  await aud.hover();
  const ctl = aud.getByTestId('audio-ctl');
  await expect(ctl).toBeVisible();
  await expect(ctl.getByTestId('audio-pause')).toBeVisible();
  await expect(ctl.getByRole('button', { name: 'Nghe lại từ đầu' })).toBeVisible();
  await aud.click();
  await expect(aud).toHaveCSS('background-color', rgb(C.card));
});

test('F10: ‹ Hình x / n › chuyển hình đang hiện và ghi âm của hình đó', async ({ page }) => {
  await editCourse(
    page,
    `d.library.a_one = { name: 'one.wav', type: 'audio', src: ${JSON.stringify(wav(1))} };
     d.library.a_two = { name: 'two.wav', type: 'audio', src: ${JSON.stringify(wav(1))} };`,
  );
  await addObjects(page, [
    {
      id: 'o_pics',
      name: 'Ba hình',
      x: 100,
      y: 100,
      w: 300,
      h: 200,
      // Bản 7: Hình 1 theo kiểu chung (`style`), Hình 2, 3 có màu nền riêng (`looks`).
      style: { fill: 'token:color.card' },
      looks: [null, { fill: 'token:color.accent' }, { fill: 'token:color.ink' }],
      img: { items: [{}, {}, {}] },
      audios: ['asset:a_one', 'asset:a_two'],
    },
  ]);
  await selectInTree(page, 'Ba hình');
  const step = panel(page).getByTestId('item-stepper');
  await expect(step).toBeVisible();
  await expect(panel(page).getByTestId('item-stepper-label')).toHaveText('Hình 1/3');
  await expect(panel(page).getByTestId('audio-name')).toHaveText('one.wav');
  await expect(step.getByRole('button', { name: 'Hình trước' })).toBeDisabled();

  await step.getByRole('button', { name: 'Hình sau' }).click();
  await expect(panel(page).getByTestId('item-stepper-label')).toHaveText('Hình 2/3');
  await expect(panel(page).getByTestId('audio-name')).toHaveText('two.wav');
  expect(await page.evaluate(() => (window as any).__sc.store.getState().shown.o_pics)).toBe(1);
  // Màn thao tác hiện hình 1 (màu nhấn).
  await expect(canvas(page).locator('[data-oid="o_pics"]')).toHaveCSS(
    'background-color',
    rgb(C.accent),
  );
  await step.getByRole('button', { name: 'Hình sau' }).click();
  await expect(panel(page).getByTestId('item-stepper-label')).toHaveText('Hình 3/3');
  // Hình 3 chưa có âm: không còn dùng chung âm của hình đầu (bản 5, đợt dùng thử A1).
  await expect(panel(page).getByTestId('audio-name')).toHaveText('Chưa có');
  await expect(step.getByRole('button', { name: 'Hình sau' })).toBeDisabled();
});

test('F17: Video mới cỡ S 114 × 64 (0-04); cỡ sẵn cao bằng icon', async ({ page }) => {
  await pickFromSplit(page, 'Media', 'Video');
  const v = (await course(page)).scenes
    .flatMap((s: any) => s.slides)
    .flatMap((s: any) => s.layers)
    .flatMap((l: any) => l.objects)
    .find((o: any) => o.type === 'video');
  expect(v).toMatchObject({ w: 114, h: 64 });
  await selectInTree(page, v.name);
  const sizes = panel(page).getByLabel('Cỡ nút Video');
  await expect(sizes.getByRole('radio', { name: 'S', exact: true })).toBeChecked();
  for (const [id, w, h] of [
    ['XS', 85, 48],
    ['M', 171, 96],
    ['L', 228, 128],
  ] as const) {
    await sizes.getByRole('radio', { name: id, exact: true }).click();
    expect(await objByName(page, v.name)).toMatchObject({ w, h });
  }
});

test('F20: Icon tròn chọn "Không màu" ở ô Nền: bỏ nền, biểu tượng lấy màu nền cũ; Ctrl Z một bước', async ({
  page,
}) => {
  await addObjects(page, [
    {
      id: 'o_ic',
      name: 'Sao',
      type: 'icon',
      x: 200,
      y: 200,
      w: 96,
      h: 96,
      config: { icon: 'star', shape: 'circle' },
    },
  ]);
  await selectInTree(page, 'Sao');
  await panel(page).getByRole('button', { name: 'Nền', exact: true }).click();
  await panel(page).getByRole('button', { name: 'Không màu' }).click();
  expect((await objByName(page, 'Sao')).style).toEqual({
    fill: 'none',
    color: 'token:color.card',
  });
  const el = canvas(page).locator('[data-oid="o_ic"]');
  await expect(el).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(el).toHaveCSS('color', rgb(C.card));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await objByName(page, 'Sao')).style ?? {}).toEqual({});
});
