// Mốc 11 đợt 6 (0.11.6): mất mạng và tài nguyên trên R2.
// - Cắt mạng, sửa 20 lần, tải lại trang, nối mạng → máy chủ có đủ 20 gói đúng thứ tự.
// - Mất trả lời của máy chủ (gói đã ghi) → gửi lại không ghi hai lần.
// - Mất khóa khi mất mạng và người khác đã sửa → phần của mình thành bài mới, bài gốc không bị đè (K2).
// - Cùng ảnh tải 2 lần chỉ 1 tệp R2; JSON bài trên máy chủ không có `data:`; ảnh hiện qua Worker;
//   xuất rồi nhập lại vào "Trên máy này" khớp nội dung; mở Dạy thì tải trước tài nguyên.
/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc, JSON trả về */
import { readFileSync } from 'node:fs';
import { request, type Browser, type Page } from '@playwright/test';
import { canon } from '../src/core/sync';
import { expect, test } from './fixtures';
import { as, BASE, freshSchool, loginPage } from './m11Kit';

async function machine(browser: Browser, email: string) {
  const ctx = await browser.newContext({ acceptDownloads: true });
  const page = await ctx.newPage();
  await loginPage(page, email);
  await page.goto('/#/kho/cua-toi');
  await expect(page.getByTestId('lib-create')).toBeVisible();
  return page;
}
async function createCourse(page: Page, title: string) {
  await page.getByTestId('lib-create').click();
  await page.getByTestId('lib-create-course').click();
  await page.getByLabel('Tên course mới').fill(title);
  await page.getByRole('button', { name: 'Tạo và mở trình soạn' }).click();
  await expect(page.getByTestId('topbar')).toBeVisible();
  return decodeURIComponent(/#\/c\/(.+)$/.exec(page.url())![1]);
}
const edit = (page: Page, name: string) =>
  page.evaluate(
    (n) =>
      (window as any).__sc.store.edit(n, (d: any) => {
        d.scenes[0].slides[0].name = n;
      }),
    name,
  );
async function dev(path: string): Promise<any> {
  const c = await request.newContext({ baseURL: BASE });
  try {
    const r = await c.get(`/api/v1/dev/${path}`);
    return r.ok() ? r.json() : null;
  } finally {
    await c.dispose();
  }
}
const raw = (sid: string, id: string) =>
  dev(`course-raw?school=${sid}&course=${encodeURIComponent(id)}`);
/** Cắt / nối mạng tới máy chủ (app vẫn tải được từ máy phục vụ trang). */
const cut = (page: Page) => page.route('**/api/v1/**', (r) => r.abort('internetdisconnected'));
const mend = (page: Page) => page.unroute('**/api/v1/**');

test('cắt mạng, sửa 20 lần, tải lại trang, nối mạng: máy chủ có đủ 20 gói đúng thứ tự', async ({
  browser,
}) => {
  test.setTimeout(60_000);
  const s = await freshSchool();
  const page = await machine(browser, s.teacher.email);
  const id = await createCourse(page, 'Bài mất mạng');
  await cut(page);
  const names = Array.from({ length: 20 }, (_, i) => `Sửa ${i + 1}`);
  for (const n of names) expect(await edit(page, n)).toBe(true);
  await expect(page.getByTestId('save-status')).toHaveAttribute('data-status', 'offline');
  await expect.poll(() => page.evaluate(() => (window as any).__sc.server().pending())).toBe(20);
  await page.evaluate(() => (window as any).__sc.server().flushed());
  // Tải lại trang khi vẫn mất mạng: bài mở từ bản trên máy, còn đủ thay đổi.
  await page.reload();
  await expect(page.getByTestId('topbar')).toBeVisible();
  expect(
    await page.evaluate(
      () => (window as any).__sc.store.getState().course.scenes[0].slides[0].name,
    ),
  ).toBe('Sửa 20');
  expect((await raw(s.sid, id)).packs).toEqual([]);
  await mend(page);
  await expect
    .poll(async () => (await raw(s.sid, id)).packs.map((p: any) => p.label), { timeout: 30_000 })
    .toEqual(names);
  expect((await raw(s.sid, id)).packs.map((p: any) => p.seq)).toEqual(names.map((_, i) => i + 1));
  await expect(page.getByTestId('save-status')).toHaveAttribute('data-status', 'saved');
});

test('mất trả lời của máy chủ: gói gửi lại không bị ghi hai lần', async ({ browser }) => {
  const s = await freshSchool();
  const page = await machine(browser, s.teacher.email);
  const id = await createCourse(page, 'Bài mất trả lời');
  let dropped = 0;
  await page.route('**/packs', async (r) => {
    // Hai gói đầu: máy chủ nhận và ghi, nhưng trả lời không về tới máy.
    if (dropped < 2) {
      dropped++;
      await r.fetch();
      return r.abort('connectionreset');
    }
    return r.continue();
  });
  for (const n of ['Một', 'Hai', 'Ba']) expect(await edit(page, n)).toBe(true);
  await expect
    .poll(async () => (await raw(s.sid, id)).packs.map((p: any) => p.label), { timeout: 30_000 })
    .toEqual(['Một', 'Hai', 'Ba']);
  await expect(page.getByTestId('save-status')).toHaveAttribute('data-status', 'saved', {
    timeout: 15_000,
  });
});

test('mất khóa khi mất mạng và người khác đã sửa: phần của mình thành bài mới, bài gốc không bị đè (K2)', async ({
  browser,
}) => {
  test.setTimeout(60_000);
  const s = await freshSchool();
  const a = await machine(browser, s.teacher.email);
  const id = await createCourse(a, 'Bài tranh chấp');
  await cut(a);
  for (const n of ['A1', 'A2', 'A3']) expect(await edit(a, n)).toBe(true);
  await expect(a.getByTestId('save-status')).toHaveAttribute('data-status', 'offline');
  // Khóa của A hết (2 phút không tín hiệu); chủ bài mở và sửa ở máy khác (bản 3.0: chỉ chủ bài sửa).
  const c = await request.newContext({ baseURL: BASE });
  await c.post('/api/v1/dev/course-lock-age', { data: { school: s.sid, course: id, ms: 121_000 } });
  await c.dispose();
  const b = await machine(browser, s.teacher.email);
  await b.goto(`/#/c/${encodeURIComponent(id)}`);
  await expect(b.getByTestId('topbar')).toBeVisible();
  await expect(b.getByTestId('view-only')).toHaveCount(0);
  expect(await edit(b, 'B sửa')).toBe(true);
  await expect(b.getByTestId('save-status')).toHaveAttribute('data-status', 'saved');
  // A có mạng lại.
  await mend(a);
  await a.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(a.getByText(/Phần của bạn được lưu thành bài mới/)).toBeVisible({ timeout: 30_000 });
  await expect
    .poll(() => a.evaluate(() => (window as any).__sc.store.getState().course?.id), {
      timeout: 15_000,
    })
    .not.toBe(id);
  const forkTitle = await a.evaluate(() => (window as any).__sc.store.getState().course.title);
  expect(forkTitle).toMatch(/^Bài tranh chấp \(bản của Giáo viên \w+\)$/);
  expect(
    await a.evaluate(() => (window as any).__sc.store.getState().course.scenes[0].slides[0].name),
  ).toBe('A3');
  // Bài gốc giữ phần của B.
  const qt = await as(s.teacher.email);
  const orig = await qt.get(`/lib/courses/${id}`);
  expect(orig.course.scenes[0].slides[0].name).toBe('B sửa');
  const titles = (await qt.get('/lib/mine')).map((m: any) => m.title);
  expect(titles).toEqual(expect.arrayContaining(['Bài tranh chấp', forkTitle]));
  await qt.dispose();
});

test('tài nguyên: cùng ảnh tải 2 lần chỉ 1 tệp R2; không có data: trên máy chủ; ảnh hiện qua Worker; xuất → nhập "Trên máy này" khớp', async ({
  browser,
}) => {
  test.setTimeout(60_000);
  const s = await freshSchool();
  const page = await machine(browser, s.teacher.email);
  const file = 'docs/vi-du/course-mau.json';
  for (let i = 0; i < 2; i++) {
    await page.getByTestId('course-file').setInputFiles(file);
    await expect(page.getByTestId('kho-item')).toHaveCount(i + 1);
  }
  const gv = await as(s.teacher.email);
  const list = await gv.get('/lib/mine');
  const got = await gv.get(`/lib/courses/${list[0].id}`);
  const srcs = Object.values(got.course.library as Record<string, any>).map((a) => a.src as string);
  expect(srcs.length).toBeGreaterThan(0);
  expect(srcs.every((x) => /^r2:[0-9a-f]{64}$/.test(x))).toBe(true);
  for (const x of srcs)
    expect(
      (await dev(`r2?prefix=${encodeURIComponent(`assets/${x.slice(3)}`)}`)).keys,
    ).toHaveLength(1);
  for (const m of list) {
    const r = await raw(s.sid, m.id);
    expect(JSON.stringify(r).includes('data:')).toBe(false);
  }
  // Mở bài: ảnh đọc qua đường tài nguyên của Worker và hiện được.
  await page.getByTestId('kho-item').first().getByTestId('more').click();
  await page.getByTestId('lib-act-edit').click();
  await expect(page.getByTestId('topbar')).toBeVisible();
  const img = page.locator('[data-testid="canvas"] img[src*="/api/v1/lib/assets/"]').first();
  await expect(img).toBeVisible();
  await expect
    .poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
    .toBe(true);
  // Xuất: tệp tự đủ (data:), không còn r2:.
  await page.getByRole('button', { name: 'Về danh sách course' }).click();
  const wait = page.waitForEvent('download');
  await page.getByTestId('kho-item').first().getByTestId('more').click();
  await page.getByTestId('lib-act-export').click();
  const text = readFileSync((await (await wait).path())!, 'utf8');
  expect(text.includes('r2:')).toBe(false);
  expect(text.includes('data:image/svg+xml')).toBe(true);
  // Nhập vào "Course trên máy": khớp nội dung bài trên máy chủ (tài nguyên so theo băm).
  await page.goto('/#/soan');
  await expect(page.getByTestId('course-item')).toHaveCount(0);
  await page.getByTestId('course-file').setInputFiles({
    name: 'xuat.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
  await expect(page.getByTestId('course-item')).toHaveCount(1);
  const exported = JSON.parse(text);
  const local = await page.evaluate((cid) => (window as any).__sc.storage.load(cid), exported.id);
  const server = (await gv.get(`/lib/courses/${exported.id}`)).course;
  const strip = (c: any) => ({
    ...c,
    library: Object.fromEntries(
      Object.entries(c.library).map(([k, a]: [string, any]) => [k, { ...a, src: null }]),
    ),
  });
  expect(canon(strip(local))).toBe(canon(strip(server)));
  await gv.dispose();
});

test('mở Dạy bài trên máy chủ: tải trước mọi tài nguyên của bài', async ({ browser }) => {
  const s = await freshSchool();
  const page = await machine(browser, s.teacher.email);
  await page.getByTestId('course-file').setInputFiles('docs/vi-du/course-mau.json');
  await expect(page.getByTestId('kho-item')).toHaveCount(1);
  const seen = new Set<string>();
  page.on('request', (r) => {
    const m = /\/assets\/([0-9a-f]{64})/.exec(r.url());
    if (m) seen.add(m[1]);
  });
  await page.getByTestId('kho-item').getByTestId('more').click();
  await page.getByTestId('lib-act-teach').click();
  const lib = Object.keys(JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8')).library);
  await expect.poll(() => seen.size).toBe(lib.length);
});
