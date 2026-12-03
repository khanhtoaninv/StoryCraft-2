// Dụng cụ cho kiểm trình duyệt sửa UI mốc 12 theo bản phác (0.12.32 trở đi): thêm một bài giảng vào buổi,
// kiểm không tràn khung, kiểm bấm được thật.
import { readFileSync } from 'node:fs';
import { expect, type Locator, type Page } from './fixtures';
import { as, type Fresh } from './m11Kit';

const SAMPLE = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));

/** Giáo viên tạo một bài của mình rồi thêm vào buổi (nhóm Thư viện); trả id bài. */
export async function lessonInSession(s: Fresh, sesId: string, title = 'Bài chiếu thử') {
  const id = `c_ui_${Math.random().toString(36).slice(2, 8)}`;
  const gv = await as(s.teacher.email);
  await gv.put(`/lib/courses/${id}`, {
    client: 'e2e',
    course: { ...SAMPLE, id, title, status: 'draft', doneAt: null },
  });
  await gv.post(`/schools/${s.sid}/classes/${s.classId}/sessions/${sesId}/items`, {
    kind: 'lesson',
    ref: id,
    title,
    group: 'library',
  });
  await gv.dispose();
  return id;
}

/** Bài của giáo viên `email` đã được Học vụ duyệt (vào Hệ thống, thêm được vào lesson); trả mã dòng bài. */
export async function approvedLesson(email: string, title: string) {
  const id = `c_ap_${Math.random().toString(36).slice(2, 8)}`;
  const gv = await as(email);
  await gv.put(`/lib/courses/${id}`, {
    client: 'e2e',
    course: { ...SAMPLE, id, title, status: 'draft', doneAt: null },
  });
  await gv.post(`/lib/items/${id}/submit`, { client: 'e2e' });
  await gv.dispose();
  const hv = await as('hocvu@thu.local');
  await hv.post(`/lib/items/${id}/review`, { decision: 'approve' });
  await hv.dispose();
  return id;
}

/** Thân một Unit của giáo trình: mỗi lesson giữ các tài nguyên `items`. */
export const unitOf = (id: string, lessons: { name: string; items: string[] }[]) => ({
  id,
  code: `M-${id}`,
  name: 'Unit 1',
  lessons: lessons.map((k, i) => ({
    id: `ls_${id}_${Math.random().toString(36).slice(2, 8)}`,
    code: `M-${id}-${i + 1}`,
    // Đã khởi tạo Bài giảng (lesson trống vẫn dạy được trong các ca dùng bộ dựng này).
    ready: true,
    ...k,
  })),
});

/** Điểm giữa của phần tử đang thật sự là phần tử đó (không bị lớp khác che). */
export async function expectOnTop(el: Locator) {
  await expect(el).toBeVisible();
  await expect
    .poll(() =>
      el.evaluate((n) => {
        const r = n.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !!hit && (n === hit || n.contains(hit));
      }),
    )
    .toBe(true);
}

/** Mọi nút, ô chọn, ô nhập trong các khung `box` nằm trọn trong khung (không tràn ngang). */
export async function expectNoOverflow(page: Page, box: string) {
  const bad = await page.locator(box).evaluateAll((boxes) =>
    boxes.flatMap((b) => {
      const r = b.getBoundingClientRect();
      return [...b.querySelectorAll('button, select, input, a.ui-btn')]
        .filter((el) => {
          const x = el.getBoundingClientRect();
          return x.width > 0 && (x.right > r.right + 1 || x.left < r.left - 1);
        })
        .map((el) => (el.getAttribute('aria-label') || el.textContent || el.tagName).trim());
    }),
  );
  expect(bad).toEqual([]);
}

/** Mọi ô chọn trong `scope` đủ rộng để đọc hết lựa chọn đang chọn. */
export async function expectSelectsReadable(page: Page, scope: string) {
  const bad = await page.locator(`${scope} select`).evaluateAll((els) =>
    (els as HTMLSelectElement[])
      .filter((el) => {
        const text = el.selectedOptions[0]?.textContent ?? '';
        const ctx = document.createElement('canvas').getContext('2d')!;
        const cs = getComputedStyle(el);
        ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
        return el.getBoundingClientRect().width < ctx.measureText(text).width + pad + 16;
      })
      .map((el) => el.getAttribute('aria-label') ?? el.name),
  );
  expect(bad).toEqual([]);
}
