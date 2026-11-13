// Mốc 5 · phần làm bù: cảnh nền và nền động của theme, âm bấm chung, pauseBase,
// khung nội dung (`box`) của layer thường, số phiên bản của app.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { addObjects, canvas, createCourse, editCourse, slide } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const OCEAN = 'Biển đêm';
const frame = (page: Page) => page.getByTestId('play-frame');
const pobj = (page: Page, id: string) => frame(page).locator(`[data-oid="${id}"]`);
const presses = (page: Page): Promise<string[]> =>
  page.evaluate(() => (window as any).__scPlay.sound.presses);
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
}
const btn = (id: string, x: number, y: number, extra: Record<string, unknown> = {}) => ({
  id,
  type: 'button',
  name: id,
  x,
  y,
  w: 300,
  h: 120,
  text: id,
  ...extra,
});
/** Thêm layer phụ và trigger vào slide đang mở (qua hàm chỉnh sửa trung tâm). */
async function build(
  page: Page,
  spec: { layers?: Record<string, unknown>[]; triggers?: Record<string, unknown>[] },
) {
  await editCourse(
    page,
    `const spec = ${JSON.stringify(spec)};
     for (const sc of d.scenes) for (const sl of sc.slides) {
       if (sl.id !== s.slideId) continue;
       for (const l of spec.layers || []) sl.layers.push(Object.assign({
         name: l.id, base: false, kind: 'normal', owner: null,
         props: { hideOthers: true, blockBelow: true, closeButton: true, pauseBase: false },
         bg: { color: 'token:color.overlay', opacity: 0.8, image: null }, box: null, media: null, objects: [],
       }, l));
       (spec.triggers || []).forEach((t, i) => sl.triggers.push(Object.assign({ id: 't_k' + i, conds: [] }, t)));
     }`,
  );
}

test('số phiên bản của app hiện ở danh sách course và thanh trên, khớp package.json', async ({
  page,
}) => {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
  await page.goto('/');
  await expect(page.getByTestId('app-version')).toHaveText(`v${version}`);
  await createCourse(page);
  await expect(page.getByTestId('topbar').getByTestId('app-version')).toHaveText(`v${version}`);
});

test('cảnh nền: theme có cảnh thì Panel Slide cho chọn, vẽ trên layer nền, hoàn tác được', async ({
  page,
}) => {
  await createCourse(page, 'Cảnh nền', { theme: OCEAN });
  const select = page.getByTestId('scene-select');
  await expect(select).toBeVisible();
  await select.selectOption({ label: 'Sóng' });
  await expect(canvas(page).locator('.lt-scene[data-scene="waves"]')).toHaveCount(1);
  expect((await slide(page)).layers[0].media).toEqual({ scene: 'waves' });
  await preview(page);
  await expect(frame(page).locator('.lt-scene[data-scene="waves"]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+z');
  await expect(canvas(page).locator('.lt-scene')).toHaveCount(0);
});

test('cảnh nền: theme không có cảnh thì ô chọn chỉ có "Không" (UI không đổi theo theme)', async ({
  page,
}) => {
  await createCourse(page);
  const options = page.getByTestId('scene-select').locator('option');
  await expect(options).toHaveText(['Không']);
});

test('nền động: chỉ hiện khi dạy, theo theme; theme mặc định không có', async ({ page }) => {
  await createCourse(page, 'Nền động', { theme: OCEAN });
  await expect(canvas(page).getByTestId('ambient')).toHaveCount(0);
  await preview(page);
  await expect(frame(page).getByTestId('ambient')).toHaveAttribute('data-ambient', 'bubbles');
  await page.keyboard.press('Escape');

  await createCourse(page, 'Không nền động');
  await preview(page);
  await expect(frame(page).getByTestId('ambient')).toHaveCount(0);
});

test('nền động tắt khi prefers-reduced-motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await createCourse(page, 'Giảm chuyển động', { theme: OCEAN });
  await preview(page);
  await expect(frame(page).getByTestId('ambient')).toBeHidden();
});

test('âm bấm chung của theme: Nút có kiểu bấm thì phát (không cần trigger); tắt kiểu bấm thì không', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [
    btn('o_a', 100, 100),
    btn('o_own', 100, 300, { audios: [{ tts: 'hello' }] }),
    btn('o_none', 100, 500, { fx: { press: 'none' } }),
  ]);
  await build(page, {
    triggers: [
      { event: 'click', source: 'o_a', action: 'emit', value: 'celebrate' },
      { event: 'click', source: 'o_none', action: 'emit', value: 'celebrate' },
    ],
  });
  await preview(page);
  await pobj(page, 'o_a').click();
  expect(await presses(page)).toEqual(['click']);
  // Nút không có trigger vẫn phát âm bấm chung (A1); kiểu bấm none thì không.
  await pobj(page, 'o_own').click();
  await pobj(page, 'o_none').click();
  expect(await presses(page)).toEqual(['click', 'click']);
});

test('âm bấm chung đổi theo theme', async ({ page }) => {
  await createCourse(page, 'Âm bấm', { theme: OCEAN });
  await addObjects(page, [btn('o_a', 100, 100)]);
  await build(page, {
    triggers: [{ event: 'click', source: 'o_a', action: 'emit', value: 'celebrate' }],
  });
  await preview(page);
  await pobj(page, 'o_a').click();
  expect(await presses(page)).toEqual(['pop']);
});

test('pauseBase: mở layer phụ có "Tạm dừng nền" thì layer nền tạm dừng, đóng thì chạy lại', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [btn('o_a', 100, 100), btn('o_b', 100, 300)]);
  await build(page, {
    layers: [
      {
        id: 'ly_p',
        props: { hideOthers: true, blockBelow: false, closeButton: true, pauseBase: true },
      },
      { id: 'ly_n', props: { hideOthers: true, blockBelow: false, closeButton: true } },
    ],
    triggers: [
      { event: 'click', source: 'o_a', action: 'showLayer', target: 'ly_p' },
      { event: 'click', source: 'o_b', action: 'showLayer', target: 'ly_n' },
    ],
  });
  await preview(page);
  const base = frame(page).locator('.lt-layer').first();
  await pobj(page, 'o_b').click();
  await expect(base).not.toHaveAttribute('data-paused', '1');
  await frame(page).getByTestId('layer-close').click();
  await pobj(page, 'o_a').click();
  await expect(base).toHaveAttribute('data-paused', '1');
  await frame(page).getByTestId('layer-close').click();
  await expect(base).not.toHaveAttribute('data-paused', '1');
});

test('khung nội dung của layer thường: khi dạy đối tượng bị cắt theo khung, ngoài khung không bấm được', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [btn('o_a', 100, 100)]);
  await build(page, {
    layers: [
      {
        id: 'ly_1',
        box: { x: 400, y: 300, w: 800, h: 400 },
        objects: [btn('o_in', 500, 400), btn('o_out', 1400, 800)],
      },
    ],
    triggers: [
      { event: 'click', source: 'o_a', action: 'showLayer', target: 'ly_1' },
      { event: 'click', source: 'o_in', action: 'setVar', target: 'hit', value: 1 },
      { event: 'click', source: 'o_out', action: 'setVar', target: 'hit', value: 2 },
    ],
  });
  await preview(page);
  await pobj(page, 'o_a').click();
  const clip = frame(page).getByTestId('layer-clip');
  await expect(clip).toHaveCount(1);
  expect(await clip.evaluate((el) => (el as HTMLElement).style.clipPath)).toBe(
    'inset(300px 720px 380px 400px)',
  );
  // Tâm của đối tượng ngoài khung: phần tử trên cùng tại đó không phải là nó.
  const hit = await pobj(page, 'o_out').evaluate((el) => {
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return !!top && el.contains(top);
  });
  expect(hit).toBe(false);
  const hitIn = await pobj(page, 'o_in').evaluate((el) => {
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return !!top && el.contains(top);
  });
  expect(hitIn).toBe(true);
});
