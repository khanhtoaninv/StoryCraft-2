// Mốc 5 · Trigger, biến, trình dạy (KE-HOACH-DUNG.md).
// Mỗi cặp sự kiện – hành động của §2.6 có kiểm ở src/player/runtime.test.ts; tệp này kiểm trên trình duyệt thật.
import { expect, test, type Page } from '@playwright/test';
import {
  addObjects,
  clickObject,
  confirmIn,
  createCourse,
  dialog,
  editCourse,
  objEl,
  openSample,
  pickFromSplit,
  saved,
  slide,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const panel = (page: Page) => page.getByTestId('panel');
const frame = (page: Page) => page.getByTestId('play-frame');
const pobj = (page: Page, id: string) => frame(page).locator(`[data-oid="${id}"]`);
const player = (page: Page) => page.getByTestId('player');
const run = (page: Page) =>
  page.evaluate(() => {
    const { rt } = (window as any).__scPlay;
    return { slideId: rt.getState().slideId as string, ...rt.run } as any;
  });
const soundLog = (page: Page): Promise<any[]> =>
  page.evaluate(() => (window as any).__scPlay.sound.log);
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(player(page)).toBeVisible();
}

/** Tệp WAV im lặng 0,1 giây (đủ để trình duyệt nhận là âm thanh). */
function wav(): string {
  const n = 800;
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
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const box = (
  id: string,
  type: string,
  x: number,
  y: number,
  extra: Record<string, unknown> = {},
) => ({
  id,
  type,
  name: id,
  x,
  y,
  w: 300,
  h: 120,
  ...(type === 'button' || type === 'text' ? { text: id } : {}),
  ...extra,
});

/** Dựng slide đang mở: thêm layer phụ, biến, trigger (qua hàm chỉnh sửa trung tâm). */
async function build(
  page: Page,
  spec: {
    layers?: Record<string, unknown>[];
    vars?: unknown[];
    triggers?: Record<string, unknown>[];
    settings?: Record<string, unknown>;
    library?: Record<string, unknown>;
  },
) {
  await editCourse(
    page,
    `const spec = ${JSON.stringify(spec)};
     Object.assign(d.library, spec.library || {});
     for (const sc of d.scenes) for (const sl of sc.slides) {
       if (sl.id !== s.slideId) continue;
       for (const l of spec.layers || []) sl.layers.push(Object.assign({
         name: l.id, base: false, kind: 'normal', owner: null,
         props: { hideOthers: true, blockBelow: true, closeButton: true, pauseBase: false },
         bg: { color: 'token:color.overlay', opacity: 0.8, image: null }, box: null, media: null, objects: [],
       }, l));
       if (spec.vars) sl.vars = spec.vars;
       if (spec.settings) sl.settings = Object.assign({}, sl.settings, spec.settings);
       (spec.triggers || []).forEach((t, i) => sl.triggers.push(Object.assign({ id: 't_k' + i, conds: [] }, t)));
     }`,
  );
}

test('course mẫu: Xem trước, bấm Start mở Layer Bài học, ✕ đóng về slide', async ({ page }) => {
  await openSample(page);
  await preview(page);
  await expect(frame(page).locator('[data-layer="ly_lesson"]')).toHaveCount(0);
  await pobj(page, 'o_start').click();
  await expect(frame(page).locator('[data-layer="ly_lesson"]')).toBeVisible();
  await frame(page).getByTestId('lesson-close').click();
  await expect(frame(page).locator('[data-layer="ly_lesson"]')).toHaveCount(0);
  await expect(pobj(page, 'o_start')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(player(page)).toHaveCount(0);
});

test('Xem trước bắt đầu ở slide đang mở; phím → ← và nút chuyển slide; Esc thoát', async ({
  page,
}) => {
  await openSample(page);
  await preview(page);
  // Course mẫu bản 4 có 3 slide (bài 1, Card, bài 2).
  const count = page.getByTestId('play-count');
  await expect(count).toHaveText('1 / 3');
  await page.keyboard.press('ArrowRight');
  await expect(count).toHaveText('2 / 3');
  await page.keyboard.press('ArrowLeft');
  await expect(count).toHaveText('1 / 3');
  await page.getByRole('button', { name: 'Sau ›' }).click();
  await expect(count).toHaveText('2 / 3');
  await page.getByRole('button', { name: 'Sau ›' }).click();
  await expect(count).toHaveText('3 / 3');
  await expect(page.getByRole('button', { name: 'Sau ›' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(player(page)).toHaveCount(0);
  // Phím của trình soạn không chạy trong lúc xem trước: dữ liệu không đổi.
  await expect(page.getByRole('button', { name: 'Hoàn tác (Ctrl Z)' })).toBeDisabled();
});

test('biến: cộng lên, hiện trong chữ bằng %tên%, điều kiện >= mở layer', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [
    box('o_add', 'button', 100, 100),
    box('o_txt', 'text', 100, 300, { text: 'Điểm: %score%' }),
  ]);
  await build(page, {
    layers: [{ id: 'ly_win', objects: [box('o_win', 'text', 500, 500)] }],
    vars: [{ name: 'score', type: 'number', value: 0 }],
    triggers: [
      { event: 'click', source: 'o_add', action: 'addVar', target: 'score', value: 1 },
      {
        event: 'varChange',
        source: 'score',
        action: 'showLayer',
        target: 'ly_win',
        conds: [{ var: 'score', op: '>=', value: 3 }],
      },
    ],
  });
  await preview(page);
  await expect(pobj(page, 'o_txt')).toHaveText('Điểm: 0');
  await pobj(page, 'o_add').click();
  await pobj(page, 'o_add').click();
  await expect(pobj(page, 'o_txt')).toHaveText('Điểm: 2');
  await expect(pobj(page, 'o_win')).toHaveCount(0);
  await pobj(page, 'o_add').click();
  // Layer mở có blockBelow nên chữ ở layer nền vẫn thấy được nhưng nút bên dưới không bấm được nữa.
  await expect(pobj(page, 'o_win')).toBeVisible();
  expect((await run(page)).vars.score).toBe(3);
});

for (const mode of ['reset', 'keep'] as const) {
  test(`quay lại slide: ${mode === 'reset' ? 'đặt lại từ đầu' : 'giữ nguyên trạng thái'}`, async ({
    page,
  }) => {
    await createCourse(page);
    await addObjects(page, [
      box('o_add', 'button', 100, 100),
      box('o_hid', 'text', 100, 400, { hidden: true }),
    ]);
    await build(page, {
      vars: [{ name: 'n', type: 'number', value: 0 }],
      settings: { onRevisit: mode },
      triggers: [
        { event: 'click', source: 'o_add', action: 'addVar', target: 'n', value: 1 },
        { event: 'click', source: 'o_add', action: 'showObj', target: 'o_hid' },
      ],
    });
    const scene1 = page.getByTestId('scene').first();
    await scene1.locator('.sb-row--scene').hover();
    await scene1.getByRole('button', { name: 'Thêm slide vào scene' }).click();
    await page.getByTestId('slide-row').first().click();
    await preview(page);
    await expect(pobj(page, 'o_hid')).toHaveCount(0);
    await pobj(page, 'o_add').click();
    await expect(pobj(page, 'o_hid')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowLeft');
    const r = await run(page);
    expect(r.vars.n).toBe(mode === 'reset' ? 0 : 1);
    await expect(pobj(page, 'o_hid')).toHaveCount(mode === 'reset' ? 0 : 1);
  });
}

test('layer lồng nhiều cấp: đóng lùi từng cấp, về đúng nơi đã mở', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [box('o_a', 'button', 100, 100)]);
  await build(page, {
    layers: [
      { id: 'ly_1', objects: [box('o_b', 'button', 100, 300)] },
      { id: 'ly_2', objects: [box('o_c', 'button', 100, 500)] },
      { id: 'ly_3', objects: [box('o_d', 'text', 100, 700)] },
    ],
    triggers: [
      { event: 'click', source: 'o_a', action: 'showLayer', target: 'ly_1' },
      { event: 'click', source: 'o_b', action: 'showLayer', target: 'ly_2' },
      { event: 'click', source: 'o_c', action: 'showLayer', target: 'ly_3' },
    ],
  });
  await preview(page);
  await pobj(page, 'o_a').click();
  await pobj(page, 'o_b').click();
  await pobj(page, 'o_c').click();
  const shown = () =>
    frame(page)
      .locator('.lt-layer')
      .evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.layer));
  expect((await shown()).slice(1)).toEqual(['ly_3']);
  await frame(page).getByTestId('layer-close').click();
  expect((await shown()).slice(1)).toEqual(['ly_2']);
  await frame(page).getByTestId('layer-close').click();
  expect((await shown()).slice(1)).toEqual(['ly_1']);
  await frame(page).getByTestId('layer-close').click();
  expect((await shown()).length).toBe(1);
});

test('báo trước media: đối tượng có âm / mở layer video luôn có biểu tượng, khi soạn và khi dạy', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [
    box('o_snd', 'text', 100, 100, { audios: ['asset:a_wav'] }),
    box('o_vid', 'button', 100, 300),
    box('o_plain', 'text', 100, 500),
    box('o_pic', 'image', 600, 100, {
      img: { items: [{ kind: 'color' }] },
      audios: ['asset:a_wav'],
    }),
  ]);
  await build(page, {
    library: { a_wav: { name: 'a.wav', type: 'audio', src: wav() } },
    layers: [{ id: 'ly_v', kind: 'video', media: { src: null, autoplay: false, controls: true } }],
    triggers: [{ event: 'click', source: 'o_vid', action: 'showLayer', target: 'ly_v' }],
  });
  const editor = page.getByTestId('canvas');
  for (const root of [editor, null]) {
    if (!root) await preview(page);
    const at = (id: string) => (root ?? frame(page)).locator(`[data-oid="${id}"] > .lt-badge`);
    await expect(at('o_snd')).toHaveAttribute('data-badge', 'audio');
    await expect(at('o_pic')).toHaveAttribute('data-badge', 'audio');
    await expect(at('o_vid')).toHaveAttribute('data-badge', 'video');
    await expect(at('o_plain')).toHaveCount(0);
  }
  // Bấm vào thân đối tượng có âm: không phát (đối tượng làm việc của nó).
  await pobj(page, 'o_snd').click({ position: { x: 10, y: 10 } });
  expect((await soundLog(page)).some((x) => x.kind === 'play')).toBe(false);
  // Bấm biểu tượng loa ở góc: phát âm, không cần trigger.
  await pobj(page, 'o_snd').getByRole('button', { name: 'Nghe' }).click();
  expect((await soundLog(page)).some((x) => x.kind === 'play' && x.source === 'o_snd')).toBe(true);
});

test('một âm tại một thời điểm: âm mới dừng âm cũ', async ({ page }) => {
  await createCourse(page);
  // Âm dài để còn đang phát lúc bấm âm thứ hai.
  await addObjects(page, [
    box('o_1', 'audio', 100, 100, { config: { src: 'asset:a_wav' } }),
    box('o_2', 'audio', 400, 100, { config: { src: 'asset:a_wav' } }),
  ]);
  await build(page, { library: { a_wav: { name: 'a.wav', type: 'audio', src: wav() } } });
  await preview(page);
  await pobj(page, 'o_1').click();
  await pobj(page, 'o_2').click();
  const log = await soundLog(page);
  const kinds = log.map((x) => `${x.kind}:${x.source ?? ''}`);
  const first = kinds.indexOf('play:o_1');
  const second = kinds.indexOf('play:o_2');
  expect(first).toBeGreaterThanOrEqual(0);
  expect(second).toBeGreaterThan(first);
  expect(await page.evaluate(() => (window as any).__scPlay.sound.playing)).not.toBe('o_1');
});

test('Panel: thêm trigger khi bấm bằng giao diện, chạy được khi dạy; xóa trigger có hỏi', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [
    box('o_btn', 'button', 100, 100),
    box('o_hid', 'text', 100, 400, { hidden: true }),
  ]);
  await clickObject(page, 'o_btn');
  await panel(page).getByTestId('add-trigger').click();
  const card = panel(page).getByTestId('trigger');
  await expect(card).toHaveCount(1);
  await card.getByTestId('trig-action').selectOption('showObj');
  await card.getByTestId('trig-target').selectOption('o_hid');
  const t = (await slide(page)).triggers[0];
  expect(t).toMatchObject({ event: 'click', source: 'o_btn', action: 'showObj', target: 'o_hid' });
  await saved(page);
  await preview(page);
  await pobj(page, 'o_btn').click();
  await expect(pobj(page, 'o_hid')).toBeVisible();
  await page.keyboard.press('Escape');
  // Xóa: luôn hỏi; Hủy thì còn nguyên.
  await card.getByRole('button', { name: 'Xóa trigger' }).click();
  await expect(dialog(page)).toBeVisible();
  await confirmIn(page, 'Thôi');
  expect((await slide(page)).triggers).toHaveLength(1);
  await card.getByRole('button', { name: 'Xóa trigger' }).click();
  await confirmIn(page, 'Xóa');
  expect((await slide(page)).triggers).toHaveLength(0);
  // Hoàn tác đưa trigger về.
  await page.keyboard.press('Control+z');
  expect((await slide(page)).triggers).toHaveLength(1);
});

test('Panel Slide: thêm biến, đổi tên biến sửa luôn trigger đang dùng, trigger cấp slide', async ({
  page,
}) => {
  await createCourse(page);
  await panel(page).getByTestId('add-var').click();
  const row = panel(page).getByTestId('var-row');
  await expect(row).toHaveCount(1);
  await panel(page).getByTestId('add-slide-trigger').click();
  const card = panel(page).getByTestId('trigger');
  await card.getByTestId('trig-action').selectOption('addVar');
  await card.getByTestId('trig-target').selectOption('bien1');
  await row.getByLabel('Tên biến').fill('score');
  await row.getByLabel('Tên biến').press('Enter');
  const s = await slide(page);
  expect(s.vars).toEqual([{ name: 'score', type: 'number', value: 0 }]);
  expect(s.triggers[0]).toMatchObject({ event: 'enterSlide', action: 'addVar', target: 'score' });
  await preview(page);
  expect((await run(page)).vars.score).toBe(1);
});

test('tạo layer từ đối tượng: layer có owner và trigger "bấm thì hiện layer"', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [box('o_btn', 'button', 100, 100)]);
  await clickObject(page, 'o_btn');
  await panel(page).getByTestId('create-layer').click();
  const s = await slide(page);
  expect(s.layers).toHaveLength(2);
  expect(s.layers[1].owner).toBe('o_btn');
  expect(s.triggers[0]).toMatchObject({
    event: 'click',
    source: 'o_btn',
    action: 'showLayer',
    target: s.layers[1].id,
  });
  await preview(page);
  await pobj(page, 'o_btn').click();
  await expect(frame(page).locator(`[data-layer="${s.layers[1].id}"]`)).toBeVisible();
});

test('layer Audio / Video / Ảnh / Link: thêm từ thanh công cụ, khi dạy hiện đúng nội dung', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [
    box('o_a', 'button', 100, 100),
    box('o_v', 'button', 100, 300),
    box('o_g', 'button', 100, 500),
    box('o_l', 'button', 100, 700),
  ]);
  for (const item of ['Audio', 'Video', 'Ảnh', 'Link']) {
    await pickFromSplit(page, 'Layer mới', item);
  }
  const s = await slide(page);
  expect(s.layers.map((l: any) => l.kind)).toEqual(['normal', 'audio', 'video', 'gallery', 'link']);
  expect(s.layers[1].media).toMatchObject({ autoplay: true, timebar: true });
  const ids = s.layers.map((l: any) => l.id);
  await editCourse(
    page,
    `d.library.a_wav = { name: 'a.wav', type: 'audio', src: ${JSON.stringify(wav())} };
     d.library.a_png = { name: 'a.png', type: 'image', src: ${JSON.stringify(PNG)} };
     const ids = ${JSON.stringify(ids)};
     for (const sc of d.scenes) for (const sl of sc.slides) {
       if (sl.id !== s.slideId) continue;
       sl.layers[1].media.src = 'asset:a_wav';
       sl.layers[3].media.items = ['asset:a_png', 'asset:a_png'];
       sl.layers[4].media.url = 'https://example.com/';
       ['o_a', 'o_v', 'o_g', 'o_l'].forEach((o, i) => sl.triggers.push({
         id: 't_m' + i, event: 'click', source: o, action: 'showLayer', target: ids[i + 1], conds: [] }));
     }`,
  );
  await preview(page);
  const open = async (btn: string, kind: string) => {
    await pobj(page, btn).click();
    await expect(frame(page).locator(`.lt-media[data-media="${kind}"]`)).toBeVisible();
  };
  const close = () => frame(page).getByTestId('layer-close').click();
  await open('o_a', 'audio');
  await expect(frame(page).getByLabel('Thanh thời gian')).toBeVisible();
  await expect(frame(page).getByTestId('layer-audio-toggle')).toBeEnabled();
  await close();
  await open('o_v', 'video');
  await close();
  await open('o_g', 'gallery');
  await expect(frame(page).locator('[data-gallery-index="0"]')).toBeVisible();
  await frame(page).getByRole('button', { name: 'Ảnh sau' }).click();
  await expect(frame(page).locator('[data-gallery-index="1"]')).toBeVisible();
  await close();
  await open('o_l', 'link');
  await expect(frame(page).getByTestId('layer-link-open')).toHaveAttribute(
    'href',
    'https://example.com/',
  );
});

test('trạng thái: chỉnh riêng cho Selected ở Panel; khi dạy trigger đổi trạng thái thì áp', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [
    box('o_btn', 'button', 100, 100),
    box('o_tgt', 'button', 100, 400, { states: { selected: { opacity: 0.4 } } }),
  ]);
  await build(page, {
    triggers: [
      { event: 'click', source: 'o_btn', action: 'setState', target: 'o_tgt', value: 'selected' },
      {
        event: 'dblclick',
        source: 'o_btn',
        action: 'setState',
        target: 'o_btn',
        value: 'disabled',
      },
    ],
  });
  // Khi soạn: chọn trạng thái Selected thì màn thao tác vẽ đối tượng ở trạng thái đó.
  await clickObject(page, 'o_tgt');
  await panel(page)
    .getByRole('radio', { name: /Selected/ })
    .click();
  await expect(panel(page).getByTestId('state-note')).toBeVisible();
  await expect(await objEl(page, 'o_tgt')).toHaveAttribute('data-state', 'selected');
  await expect(await objEl(page, 'o_tgt')).toHaveCSS('opacity', '0.4');
  await preview(page);
  await expect(pobj(page, 'o_tgt')).toHaveCSS('opacity', '1');
  await pobj(page, 'o_btn').click();
  await expect(pobj(page, 'o_tgt')).toHaveAttribute('data-state', 'selected');
  await expect(pobj(page, 'o_tgt')).toHaveCSS('opacity', '0.4');
  await pobj(page, 'o_btn').dblclick();
  await expect(pobj(page, 'o_btn')).toHaveAttribute('data-state', 'disabled');
});

test('hiệu ứng: kiểu bấm giữ tối thiểu 180 ms, hiệu ứng vào, nhấn mạnh', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [
    box('o_btn', 'button', 100, 100, { fx: { press: 'scale', enter: 'pop', enterDelay: 0.2 } }),
    box('o_tgt', 'text', 100, 400),
  ]);
  await build(page, {
    triggers: [{ event: 'click', source: 'o_btn', action: 'fx', target: 'o_tgt', value: 'shake' }],
  });
  await preview(page);
  await expect(pobj(page, 'o_btn')).toHaveAttribute('data-enter', 'pop');
  await pobj(page, 'o_btn').click();
  // Ngay sau khi nhả chuột vẫn còn trạng thái Click.
  await expect(pobj(page, 'o_btn')).toHaveAttribute('data-press', 'scale');
  await expect(pobj(page, 'o_btn')).not.toHaveAttribute('data-press', 'scale', { timeout: 2000 });
  await expect(pobj(page, 'o_tgt')).toHaveAttribute('data-emph', 'shake');
});

test('Panel Hiệu ứng: chọn kiểu bấm và hiệu ứng vào được lưu vào đối tượng', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [box('o_btn', 'button', 100, 100)]);
  await clickObject(page, 'o_btn');
  await panel(page).getByTestId('fx-press').selectOption('clay');
  await panel(page).getByTestId('fx-enter').selectOption('up');
  const o = (await slide(page)).layers[0].objects[0];
  expect(o.fx).toEqual({ press: 'clay', enter: 'up' });
});

test('phóng to ảnh toàn màn hình: mở bằng trigger, nút đóng lớn', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [
    box('o_pic', 'image', 100, 100, { img: { items: [{ kind: 'image', src: 'asset:a_png' }] } }),
  ]);
  await build(page, {
    library: { a_png: { name: 'a.png', type: 'image', src: PNG } },
    triggers: [{ event: 'click', source: 'o_pic', action: 'zoomObj', target: null }],
  });
  await preview(page);
  await pobj(page, 'o_pic').click();
  await expect(frame(page).getByTestId('zoom-view')).toBeVisible();
  const close = frame(page).getByTestId('zoom-close');
  const size = await close.evaluate((el) => {
    const frameEl = el.closest('.lt-frame') as HTMLElement;
    const scale = frameEl.getBoundingClientRect().width / frameEl.offsetWidth;
    return el.getBoundingClientRect().width / scale;
  });
  expect(size).toBeGreaterThanOrEqual(55);
  await close.click();
  await expect(frame(page).getByTestId('zoom-view')).toHaveCount(0);
});

test('Dạy: mở từ danh sách course, không có công cụ soạn, Thoát về danh sách', async ({ page }) => {
  await openSample(page);
  await saved(page);
  await page.getByRole('button', { name: 'Về danh sách course' }).click();
  await page.getByTestId('course-item').first().getByRole('button', { name: 'Dạy' }).click();
  await expect(player(page)).toHaveAttribute('data-mode', 'teach');
  await expect(page.getByTestId('toolbar')).toHaveCount(0);
  await expect(page.getByTestId('panel')).toHaveCount(0);
  await pobj(page, 'o_start').click();
  await expect(frame(page).locator('[data-layer="ly_lesson"]')).toBeVisible();
  await page.getByRole('button', { name: 'Thoát', exact: true }).click();
  await expect(page.getByTestId('course-item')).toHaveCount(1);
});

test('sự kiện ngoài: celebrate bắn pháo giấy và phát sự kiện cho bộ công cụ', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [box('o_btn', 'button', 100, 100)]);
  await build(page, {
    triggers: [{ event: 'click', source: 'o_btn', action: 'emit', value: 'celebrate' }],
  });
  await preview(page);
  await page.evaluate(() => {
    (window as any).__got = [];
    window.addEventListener('storycraft:event', (e) =>
      (window as any).__got.push((e as CustomEvent).detail.name),
    );
  });
  await pobj(page, 'o_btn').click();
  expect(await page.evaluate(() => (window as any).__got)).toEqual(['celebrate']);
  await expect(frame(page).getByTestId('confetti')).toHaveCount(1);
});
