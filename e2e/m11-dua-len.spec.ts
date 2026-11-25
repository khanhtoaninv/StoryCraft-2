// Mốc 11 đợt 8: đưa dữ liệu trên máy lên tài khoản, Đồng ý. Tiêu chí: đưa `course-mau.json`,
// `course-mau-ban-3.json`, `course-thu-nghiem.json` lên rồi tải về → JSON chuẩn hóa trùng khớp bản trên máy
// (tài nguyên so theo băm); Take note và Mẫu của tôi đủ số lượng; dữ liệu trên máy giữ nguyên; học sinh thiếu
// đồng ý gửi sự kiện ẩn danh; mỗi lần ghi đồng ý có một dòng `access_log`.
/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc */
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

const RUN = Date.now().toString(36);
const FILES = [
  'docs/vi-du/course-mau.json',
  'docs/vi-du/course-mau-ban-3.json',
  'docs/vi-du/course-thu-nghiem.json',
];

/** Dựng dữ liệu trên máy (chưa đăng nhập): 3 course (1 ở Thùng rác), 1 Take note, 1 Mẫu của tôi. */
async function localSetup(page: Page) {
  await page.goto('/');
  for (let i = 0; i < FILES.length; i++) {
    // Mã bài riêng mỗi lần chạy: máy chủ thử giữ dữ liệu giữa các lần, mã trùng của người khác bị từ chối.
    const c = JSON.parse(readFileSync(FILES[i], 'utf8'));
    c.id = `${c.id}_${RUN}`;
    await page.getByTestId('course-file').setInputFiles({
      name: `bai-${i}.json`,
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(c)),
    });
    await expect(page.getByTestId('course-item')).toHaveCount(i + 1);
  }
  return page.evaluate(async (run) => {
    const sc = (window as any).__sc;
    const list = await sc.storage.list();
    const trashed = list.find((m: any) => /thử nghiệm/i.test(m.title)) ?? list[2];
    await sc.storage.trash(trashed.id);
    const keep = list.find((m: any) => m.id !== trashed.id);
    await sc.notes.storage.save(
      { account: 'local', courseId: keep.id, lessonId: 'l1' },
      '<p>Ghi chú trên máy</p>',
    );
    await sc.templates.storage.put({
      id: `t_tren_may_${run}`,
      name: 'Mẫu trên máy',
      kind: 'object',
      objects: [],
    });
    return {
      ids: list.map((m: any) => m.id) as string[],
      titles: list.map((m: any) => m.title) as string[],
      trashed: { id: trashed.id as string, title: trashed.title as string },
      noteCourse: keep.id as string,
    };
  }, RUN);
}

const localCounts = (page: Page) =>
  page.evaluate(async () => {
    const d = await (window as any).__sc.upload.localData();
    return {
      courses: d.courses.length,
      trashed: d.courses.filter((c: any) => c.trashed).length,
      notes: d.notes.length,
      templates: d.templates.length,
    };
  });

test('đưa course (gồm Thùng rác), Take note, Mẫu lên; tải về trùng khớp bản trên máy; trên máy giữ nguyên', async ({
  page,
}) => {
  const s = await freshSchool();
  const local = await localSetup(page);
  const before = await localCounts(page);
  expect(before).toEqual({ courses: 3, trashed: 1, notes: 1, templates: 1 });

  await loginPage(page, s.teacher.email);
  await page.goto('/#/dua-len');
  await page.reload();
  const box = page.getByTestId('import-local');
  await expect(box).toBeVisible();
  await expect(page.getByTestId('import-courses').getByRole('listitem')).toHaveCount(2);
  await page.getByTestId('import-trash').check();
  await expect(page.getByTestId('import-courses').getByRole('listitem')).toHaveCount(3);
  await page
    .getByTestId('import-courses')
    .getByRole('listitem')
    .filter({ hasText: 'Thùng rác' })
    .getByRole('checkbox')
    .check();
  await page.getByTestId('import-run').click();
  const rows = page.getByTestId('import-results').locator('tbody tr');
  await expect(rows).toHaveCount(5);
  await expect(page.getByTestId('import-results').locator('tr[data-state="ok"]')).toHaveCount(5);

  // Tải về từ máy chủ, so với bản trên máy (bài ở Thùng rác: có trong Thùng rác, khôi phục rồi so).
  const api = await as(s.teacher.email);
  const trash = (await api.get('/lib/trash')) as any[];
  expect(trash.map((t) => t.id)).toEqual([local.trashed.id]);
  await api.post(`/lib/courses/${local.trashed.id}/restore`);
  const server: Record<string, any> = {};
  for (const id of local.ids) server[id] = (await api.get(`/lib/courses/${id}`)).course;
  const same = await page.evaluate(async (srv) => {
    const sc = (window as any).__sc;
    const d = await sc.upload.localData();
    return d.courses.map((c: any) => ({
      id: c.course.id,
      r2: Object.values(srv[c.course.id]?.library ?? {}).every(
        (a: any) => !String(a.src).startsWith('data:'),
      ),
      same: !!srv[c.course.id] && sc.upload.sameCourse(c.course, srv[c.course.id]),
    }));
  }, server);
  expect(same).toHaveLength(3);
  for (const x of same) expect(x, x.id).toEqual({ id: x.id, r2: true, same: true });

  // Take note và Mẫu của tôi đủ số lượng.
  const note = await api.get(`/me/notes/${local.noteCourse}`);
  expect(note.lessons).toEqual({ l1: '<p>Ghi chú trên máy</p>' });
  const tpls = (await api.get('/me/templates')) as any[];
  expect(tpls.filter((t) => t.mine).map((t) => t.template.id)).toEqual([`t_tren_may_${RUN}`]);
  await api.dispose();

  // Dữ liệu trên máy giữ nguyên.
  expect(await localCounts(page)).toEqual(before);

  // Đưa lần nữa: bài, mẫu đã có thì bỏ qua, không ghi đè.
  await page.getByTestId('import-run').click();
  await expect(page.getByTestId('import-results').locator('tr[data-state="had"]')).toHaveCount(4);
  await expect(page.getByTestId('import-results').locator('tr[data-state="error"]')).toHaveCount(0);
});

test('Đồng ý: quản trị ghi cho lớp (có access_log); giáo viên chỉ xem; thiếu đồng ý thì ẩn danh', async ({
  page,
}) => {
  const s = await freshSchool(['Nguyễn An', 'Trần Bình']);
  const [an, binh] = s.students;
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  await page.getByRole('tab', { name: 'Đồng ý' }).click();
  const panel = page.getByTestId('consent-panel');
  await expect(panel).toContainText('2 học sinh chưa có đồng ý');
  await expect(panel.getByTestId('consent-row')).toHaveCount(2);
  // Thiếu bằng chứng: nút ghi bị chặn ở máy (báo lỗi), không ghi gì.
  await panel.getByLabel(`Chọn ${an.name}`).check();
  await panel.getByRole('button', { name: /Ghi nhận cho 1 học sinh/ }).click();
  await expect(page.getByText(/Thiếu bằng chứng/)).toBeVisible();
  await panel.getByLabel('Bằng chứng').fill('Phiếu số 3, lưu ở văn phòng');
  await panel.getByRole('button', { name: /Ghi nhận cho 1 học sinh/ }).click();
  await expect(panel).toContainText('1 học sinh chưa có đồng ý');
  await expect(
    panel
      .getByTestId('consent-row')
      .filter({ hasText: an.name })
      .locator('[data-consent="interaction"]'),
  ).toHaveText('Có');

  const qt = await as(s.admin.email);
  const log = (await qt.get(`/schools/${s.sid}/access-log`)) as any[];
  expect(log.filter((x) => x.action === 'consent.record')).toHaveLength(1);
  await qt.dispose();

  // Giáo viên của lớp: chỉ xem có / không.
  await page.context().clearCookies();
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  await page.reload();
  await page.getByRole('tab', { name: 'Đồng ý' }).click();
  const tp = page.getByTestId('consent-panel');
  await expect(tp.getByTestId('consent-row')).toHaveCount(2);
  await expect(tp.getByTestId('consent-form')).toHaveCount(0);
  await expect(
    tp
      .getByTestId('consent-row')
      .filter({ hasText: binh.name })
      .locator('[data-consent="interaction"]'),
  ).toHaveText('Chưa có');

  // Vào buổi: em có đồng ý gắn tên, em thiếu đồng ý ẩn danh.
  const gv = await as(s.teacher.email);
  const { joinCode } = await gv.post(`/schools/${s.sid}/classes/${s.classId}/live`, {
    liveMode: 'live_course',
  });
  await gv.dispose();
  const actor = async (st: { id: string }) => {
    const r = await page.request.post('/api/v1/hoc/vao', {
      data: { code: joinCode, student: st.id },
    });
    expect(r.ok()).toBe(true);
    return (await r.json()).actor as string;
  };
  expect(await actor(an)).toBe(an.id);
  expect(await actor(binh)).toBe('anon');
});
