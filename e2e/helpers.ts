// Trợ giúp cho kiểm trình duyệt: dựng course, đọc trạng thái, thao tác chuột theo đơn vị logic.
import { readFileSync } from 'node:fs';
import { expect, type Locator, type Page } from '@playwright/test';
import { freshSchool, loginPage } from './m11Kit';

export const SAMPLE_PATH = 'docs/vi-du/course-mau.json';
export const sampleCourse = () => JSON.parse(readFileSync(SAMPLE_PATH, 'utf8'));

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Tạo course mới từ màn danh sách và mở trình soạn. */
export async function createCourse(
  page: Page,
  title = 'Course kiểm thử',
  opts: { ratio?: string; theme?: string; at?: string } = {},
) {
  await page.goto(opts.at ?? '/');
  await page.getByLabel('Tên course mới').fill(title);
  if (opts.ratio) await page.getByLabel('Tỉ lệ khung').selectOption(opts.ratio);
  await page.getByRole('button', { name: 'Tạo course' }).click();
  await expect(page.getByTestId('canvas')).toBeVisible();
  if (opts.theme) await setCourseTheme(page, opts.theme);
}

const THEME_FILES: Record<string, string> = {
  'Soft Mono': 'docs/theme-mac-dinh.json',
  'Ấm áp': 'src/lecture/themes/am-ap.json',
  'Biển đêm': 'src/lecture/themes/ocean.json',
};
/**
 * Đổi theme của bài đang mở qua hàm chỉnh sửa trung tâm (trình soạn không còn menu Theme, SPEC §7.6): dựng
 * trạng thái cho kiểm vẽ theo token.
 */
export async function setCourseTheme(page: Page, name: string) {
  const theme = JSON.parse(readFileSync(THEME_FILES[name], 'utf8'));
  await page.evaluate((t) => {
    (window as any).__sc.store.edit('Đổi theme', (d: any) => {
      d.theme = t;
    });
  }, theme);
}

/**
 * Đăng nhập một giáo viên, course vẫn lưu trên máy, rồi tạo course: tạo script, Tạo âm cần đăng nhập
 * (SPEC §12.4).
 */
export async function createCourseSignedIn(page: Page) {
  const s = await freshSchool();
  await loginPage(page, s.teacher.email);
  await page.addInitScript(() => localStorage.setItem('sc.where', 'local'));
  await page.goto('about:blank');
  await createCourse(page, 'Course kiểm thử', { at: '/#/soan' });
}

/** Nhập course mẫu từ màn danh sách (chưa mở). */
export async function importSample(page: Page) {
  await page.goto('/');
  await page.getByTestId('course-file').setInputFiles(SAMPLE_PATH);
  await expect(page.getByTestId('course-item')).toHaveCount(1);
}
export async function openSample(page: Page) {
  await importSample(page);
  await page.getByTestId('course-item').first().getByRole('button').first().click();
  await expect(page.getByTestId('canvas')).toBeVisible();
}

export const course = (page: Page) =>
  page.evaluate(() => (window as any).__sc.store.getState().course);
export const state = (page: Page) =>
  page.evaluate(() => {
    const s = (window as any).__sc.store.getState();
    return {
      sel: s.sel as string[],
      scope: s.scope as string | null,
      editing: s.editing as string | null,
      slideId: s.slideId as string,
      layerId: s.layerId as string,
      canUndo: s.canUndo as boolean,
      canRedo: s.canRedo as boolean,
    };
  });
/** Đối tượng của layer đang soạn. */
export const objs = (page: Page): Promise<any[]> =>
  page.evaluate(() => (window as any).__sc.store.layer.objects);
export const objByName = async (page: Page, name: string) =>
  (await objs(page)).find((o) => o.name === name);
export const trash = (page: Page): Promise<any[]> =>
  page.evaluate(() => (window as any).__sc.store.slide.trash ?? []);
export const slide = (page: Page): Promise<any> =>
  page.evaluate(() => (window as any).__sc.store.slide);
/** Hình học đo được (đơn vị logic) của đối tượng theo tên. */
export async function rectOf(page: Page, name: string): Promise<Rect> {
  await page.waitForTimeout(50);
  return page.evaluate((n) => {
    const o = (window as any).__sc.store.layer.objects.find((x: any) => x.name === n);
    return (window as any).__sc.geom.get(o.id);
  }, name);
}
/** Chờ lưu xong (trạng thái "Đã lưu"). */
export const saved = (page: Page) =>
  expect(page.getByTestId('save-status')).toHaveAttribute('data-status', 'saved');

/** Thêm thẳng đối tượng vào layer đang soạn qua hàm chỉnh sửa trung tâm (chỉ để dựng dữ liệu kiểm). */
export async function addObjects(page: Page, list: Record<string, unknown>[]) {
  await page.evaluate((items) => {
    const { store } = (window as any).__sc;
    const s = store.getState();
    store.edit('dựng dữ liệu kiểm', (d: any) => {
      for (const sc2 of d.scenes)
        for (const sl of sc2.slides)
          for (const l of sl.layers) {
            if (l.id !== s.layerId) continue;
            items.forEach((it: any, i: number) =>
              l.objects.push({
                id: `o_test_${Date.now()}_${i}_${l.objects.length}`,
                type: 'image',
                name: `Đối tượng ${i}`,
                x: 0,
                y: 0,
                w: 100,
                h: 100,
                rot: 0,
                img: { items: [{ kind: 'color' }] },
                ...it,
              }),
            );
          }
    });
  }, list);
}
/** Sửa dữ liệu course qua hàm chỉnh sửa trung tâm (chỉ để dựng dữ liệu kiểm). */
export async function editCourse(page: Page, fn: string) {
  await page.evaluate((src) => {
    const { store } = (window as any).__sc;
    const recipe = new Function('d', 's', src);
    store.edit('dựng dữ liệu kiểm', (d: any) => recipe(d, store.getState()));
  }, fn);
}

export const canvas = (page: Page) => page.getByTestId('canvas');
/** Phần tử trên màn thao tác theo tên đối tượng. */
export async function objEl(page: Page, name: string): Promise<Locator> {
  const o = await objByName(page, name);
  if (!o) throw new Error(`không có đối tượng tên "${name}"`);
  return canvas(page).locator(`[data-oid="${o.id}"]`);
}
/** Tỉ lệ hiển thị hiện tại (px màn hình / đơn vị logic). */
export async function scaleOf(page: Page): Promise<number> {
  const w = await page.evaluate(() => (window as any).__sc.store.getState().course.frame.w);
  const box = (await canvas(page).boundingBox())!;
  return box.width / w;
}
/** Đổi tọa độ logic sang tọa độ màn hình. */
export async function toScreen(page: Page, x: number, y: number) {
  const box = (await canvas(page).boundingBox())!;
  const k = await scaleOf(page);
  return { x: box.x + x * k, y: box.y + y * k };
}
/** Kéo chuột giữa hai điểm màn hình, đi qua các điểm giữa để ứng dụng nhận đủ sự kiện. */
export async function dragScreen(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
  opts: { alt?: boolean; shift?: boolean; before?: () => Promise<void> } = {},
) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + (to.x - from.x) / 3, from.y + (to.y - from.y) / 3, { steps: 3 });
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await opts.before?.();
  if (opts.alt) await page.keyboard.down('Alt');
  if (opts.shift) await page.keyboard.down('Shift');
  await page.mouse.up();
  if (opts.alt) await page.keyboard.up('Alt');
  if (opts.shift) await page.keyboard.up('Shift');
}
/** Kéo đối tượng (nắm ở tâm) đi một khoảng tính bằng đơn vị logic. */
export async function dragObjectBy(
  page: Page,
  name: string,
  dx: number,
  dy: number,
  opts: Parameters<typeof dragScreen>[3] = {},
) {
  const r = await rectOf(page, name);
  const from = await toScreen(page, r.x + r.w / 2, r.y + r.h / 2);
  const to = await toScreen(page, r.x + r.w / 2 + dx, r.y + r.h / 2 + dy);
  await dragScreen(page, from, to, opts);
}
/** Kéo đối tượng (nắm ở tâm) tới một điểm logic. */
export async function dragObjectTo(
  page: Page,
  name: string,
  x: number,
  y: number,
  opts: Parameters<typeof dragScreen>[3] = {},
) {
  const r = await rectOf(page, name);
  await dragScreen(
    page,
    await toScreen(page, r.x + r.w / 2, r.y + r.h / 2),
    await toScreen(page, x, y),
    opts,
  );
}
/** Bấm vào tâm đối tượng trên màn thao tác. */
export async function clickObject(
  page: Page,
  name: string,
  opts: { modifiers?: ('Shift' | 'Control')[]; double?: boolean } = {},
) {
  const r = await rectOf(page, name);
  const p = await toScreen(page, r.x + r.w / 2, r.y + r.h / 2);
  if (opts.double) await page.mouse.dblclick(p.x, p.y);
  else {
    for (const m of opts.modifiers ?? []) await page.keyboard.down(m);
    await page.mouse.click(p.x, p.y);
    for (const m of opts.modifiers ?? []) await page.keyboard.up(m);
  }
}
/** Bấm chỗ trống trên khung (góc dưới phải) để bỏ chọn. */
export async function clickEmpty(page: Page) {
  const f = await page.evaluate(() => (window as any).__sc.store.getState().course.frame);
  const p = await toScreen(page, f.w - 6, f.h - 6);
  await page.mouse.click(p.x, p.y);
}
/** Chọn đối tượng qua cây ở thanh bên (không phụ thuộc thứ tự chồng trên màn thao tác). */
export async function selectInTree(page: Page, name: string, additive = false) {
  await page
    .getByTestId('obj-row')
    .filter({ hasText: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) })
    .first()
    .click({ modifiers: additive ? ['Control'] : [] });
}
export const tool = (page: Page, name: string) =>
  page.getByTestId('toolbar').getByRole('button', { name, exact: true });
export async function pickFromSplit(page: Page, group: string, item: string) {
  await page
    .getByTestId('toolbar')
    .getByRole('button', { name: `Danh sách ${group}` })
    .click();
  // Block mở Thư viện mẫu đã lọc Block (mốc 10 đợt 3); các nhóm khác vẫn là menu.
  if (group === 'Block')
    await page
      .getByTestId('template-library')
      .getByRole('button', { name: item.replace(/^Mẫu của tôi: /, ''), exact: true })
      .click();
  else await page.getByRole('menuitem', { name: item, exact: true }).click();
}
export const dialog = (page: Page) => page.getByRole('alertdialog');
export async function confirmIn(page: Page, label: string) {
  await dialog(page).getByRole('button', { name: label, exact: true }).click();
  await expect(dialog(page)).toHaveCount(0);
}
/** Đổi theme của bài; tên theme nằm trong biểu thức (ví dụ /Theme: Biển đêm/). */
export async function themeKeep(page: Page, name: RegExp) {
  const found = Object.keys(THEME_FILES).find((k) => name.source.includes(k));
  if (!found) throw new Error(`Không có theme ${name}`);
  await setCourseTheme(page, found);
}
export async function courseMenu(page: Page, item: string | RegExp) {
  await page.getByRole('button', { name: 'Menu course' }).click();
  await page.getByRole('menuitem', { name: item }).click();
}

/**
 * Panel card theo cấp (SPEC §8.5.1): vào một cấp con của card đang chọn. `part` = khóa của phần
 * ("shared", "title"…), "ques" cho cấp Câu đang hiện, "opt:<id>" cho một đáp án; null = về cấp card.
 */
export const cardPart = (page: Page, part: string | null) =>
  page.evaluate((p) => (window as any).__sc.store.ui({ part: p }), part);

/** Mở một mục của Panel (đang gập thì bấm mở), ví dụ "Kiểu" của card (gập sẵn, SPEC §8.5.1). */
export async function openSection(page: Page, title: string) {
  const head = page.getByTestId('panel').getByRole('button', { name: title, exact: true });
  if ((await head.getAttribute('aria-expanded')) !== 'true') await head.click();
}

/**
 * Giả course cũ (trước bản 2.6): bỏ nhóm `type` khỏi theme để chữ vẽ theo thang cũ (S / M / L / XL, card
 * 16 × scale). Dùng cho kiểm viết từ trước thang chữ theo vai trò (mốc 10 đợt 14–16).
 */
export async function legacyType(page: Page) {
  await page.evaluate(() => {
    const { store } = (window as any).__sc;
    store.edit('giả course cũ', (d: any) => {
      delete d.theme.tokens.type;
    });
  });
}
