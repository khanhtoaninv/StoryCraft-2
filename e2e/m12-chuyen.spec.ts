// Mốc 12 đợt 8: chuyển dữ liệu mốc 11 (KIEN-TRUC 12.6). Một trường có bài mốc 11 ở kho trường (dựng qua
// đường dev); Admin bấm "Chuyển dữ liệu…" ở màn Hệ thống → bảng báo cáo của trường ghi số dòng khớp; giáo
// viên chủ bài mở được bài trong "Của tôi".
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON */
import { readFileSync } from 'node:fs';
import { request } from '@playwright/test';
import { expect, test } from './fixtures';
import { BASE, freshSchool, loginPage } from './m11Kit';

test('Admin chuyển dữ liệu mốc 11: báo cáo khớp, bài nháp vào Của tôi của chủ bài', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const s = await freshSchool();
  const id = `m11e2e_${s.sid.slice(-6)}`;
  const course = {
    ...JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8')),
    id,
    title: 'Bài mốc 11 E2E',
    status: 'draft',
  };
  const dev = await request.newContext({ baseURL: BASE });
  const key = `courses/${s.sid}/${id}/0.json`;
  expect(
    (await dev.post('/api/v1/dev/r2-put', { data: { key, text: JSON.stringify(course) } })).ok(),
  ).toBe(true);
  const r = await dev.post('/api/v1/dev/school-sql', {
    data: {
      school: s.sid,
      stmts: [
        {
          sql: `INSERT INTO courses (id, origin_id, rev, title, status, owner_id, r2_key, last_seq, updated_at)
                VALUES (?, ?, 1, ?, 'draft', ?, ?, 0, 1000)`,
          params: [id, id, course.title, s.teacher.id, key],
        },
      ],
    },
  });
  expect(r.ok()).toBe(true);
  await dev.dispose();

  await loginPage(page, 'admin@thu.local');
  await page.goto('/#/he-thong');
  await page.getByTestId('sys-tools').locator('summary').click();
  const box = page.getByTestId('sys-convert');
  await box.getByRole('button', { name: 'Chuyển dữ liệu…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Chuyển' }).click();
  const row = box.getByTestId('sys-convert-row').filter({ hasText: s.schoolName });
  await expect(row).toContainText('1 → 1', { timeout: 150_000 });
  await expect(row).toContainText('Khớp');

  await page.context().clearCookies();
  await loginPage(page, s.teacher.email);
  const got = await page.request.get(`/api/v1/lib/courses/${id}`);
  expect(got.ok()).toBe(true);
  const body = (await got.json()) as any;
  expect(body.course.title).toBe('Bài mốc 11 E2E');
  expect(body.item.libStatus).toBe('my');
});
