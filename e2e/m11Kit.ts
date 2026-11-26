// Dụng cụ cho kiểm trình duyệt mốc 11: dựng một trường mới qua API (mỗi kiểm một trường riêng để chạy
// song song không đụng nhau), đăng nhập trang bằng API, tạo video webcam giả có QR.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { request, type APIRequestContext, type Page } from '@playwright/test';
import QRCode from 'qrcode';

export const BASE = 'http://localhost:4173';
export const PASS = 'matkhau123';

async function ok(r: Awaited<ReturnType<APIRequestContext['get']>>): Promise<any> {
  if (!r.ok()) throw new Error(`${r.url()} → ${r.status()}: ${await r.text()}`);
  return r.json();
}
const ctx = () => request.newContext({ baseURL: BASE });

/** Nạp dữ liệu thử (2 trường thử, quản trị hệ thống). Nhiều tiến trình gọi cùng lúc thì thử lại. */
export async function seedOnce(): Promise<any> {
  const c = await ctx();
  try {
    for (let i = 0; ; i++) {
      const r = await c.post('/api/v1/dev/seed');
      if (r.ok()) return await r.json();
      if (i >= 4) throw new Error(`seed → ${r.status()}: ${await r.text()}`);
      await new Promise((res) => setTimeout(res, 300 + i * 300));
    }
  } finally {
    await c.dispose();
  }
}

export interface Fresh {
  sid: string;
  schoolName: string;
  classId: string;
  admin: { email: string; id: string };
  teacher: { email: string; id: string };
  students: { id: string; name: string }[];
}

/** Một trường mới: Vận hành, một giáo viên chủ nhiệm lớp 3A, học sinh tùy chọn. Mật khẩu chung PASS. */
export async function freshSchool(students: string[] = []): Promise<Fresh> {
  await seedOnce();
  const tag = Math.random().toString(36).slice(2, 8);
  const sys = await ctx();
  const qt = await ctx();
  const gv = await ctx();
  try {
    await ok(
      await sys.post('/api/v1/auth/login', { data: { email: 'admin@thu.local', password: PASS } }),
    );
    const sch = await ok(
      await sys.post('/api/v1/schools', { data: { name: `Trường E2E ${tag}` } }),
    );
    const i1 = await ok(
      await sys.post(`/api/v1/schools/${sch.id}/invites`, {
        data: { name: `Quản trị ${tag}`, email: `qt-${tag}@e2e.local`, role: 'ops' },
      }),
    );
    const qtMe = await ok(
      await qt.post(`/api/v1/invites/${i1.invites[0].token}/accept`, { data: { password: PASS } }),
    );
    const cls = await ok(
      await qt.post(`/api/v1/schools/${sch.id}/classes`, { data: { name: '3A' } }),
    );
    const i2 = await ok(
      await qt.post(`/api/v1/schools/${sch.id}/invites`, {
        data: { name: `Giáo viên ${tag}`, email: `gv-${tag}@e2e.local`, role: 'teacher' },
      }),
    );
    const gvMe = await ok(
      await gv.post(`/api/v1/invites/${i2.invites[0].token}/accept`, { data: { password: PASS } }),
    );
    // Mốc 12 đợt 4: giáo viên là chủ nhiệm lớp 3A (đúng một người).
    await ok(
      await qt.put(`/api/v1/schools/${sch.id}/classes/${cls.id}/homeroom`, {
        data: { userId: gvMe.user.id },
      }),
    );
    const made = students.length
      ? (
          await ok(
            await qt.post(`/api/v1/schools/${sch.id}/classes/${cls.id}/students`, {
              data: { names: students },
            }),
          )
        ).students
      : [];
    // Học sinh đã học từ lâu (danh sách của buổi theo ngày buổi, bản 3.2 D4): xếp lớp từ mốc 0.
    if (made.length)
      await ok(
        await qt.post('/api/v1/dev/school-sql', {
          data: {
            school: sch.id,
            stmts: [{ sql: 'UPDATE student_classes SET from_at = 0 WHERE to_at IS NULL' }],
          },
        }),
      );
    return {
      sid: sch.id,
      schoolName: sch.name,
      classId: cls.id,
      admin: { email: `qt-${tag}@e2e.local`, id: qtMe.user.id },
      teacher: { email: `gv-${tag}@e2e.local`, id: gvMe.user.id },
      students: made,
    };
  } finally {
    await Promise.all([sys.dispose(), qt.dispose(), gv.dispose()]);
  }
}

/** Gọi API bằng tài khoản `email` (ngữ cảnh riêng, không đụng trang). */
export async function as(email: string) {
  const c = await ctx();
  await ok(await c.post('/api/v1/auth/login', { data: { email, password: PASS } }));
  return {
    get: async (p: string) => ok(await c.get(`/api/v1${p}`)),
    post: async (p: string, data: unknown = {}) => ok(await c.post(`/api/v1${p}`, { data })),
    put: async (p: string, data: unknown = {}) => ok(await c.put(`/api/v1${p}`, { data })),
    patch: async (p: string, data: unknown = {}) => ok(await c.patch(`/api/v1${p}`, { data })),
    del: async (p: string) => ok(await c.delete(`/api/v1${p}`)),
    status: async (method: 'GET' | 'POST' | 'PUT', p: string, data: unknown = {}) =>
      (
        await c.fetch(`/api/v1${p}`, { method, data: method === 'GET' ? undefined : data })
      ).status(),
    dispose: () => c.dispose(),
  };
}

/** Đăng nhập trong trình duyệt của trang (cookie phiên vào ngữ cảnh của trang). */
export async function loginPage(page: Page, email: string, shared = false) {
  const r = await page.request.post('/api/v1/auth/login', {
    data: { email, password: PASS, shared },
  });
  if (!r.ok()) throw new Error(`đăng nhập ${email} → ${r.status()}`);
}

/**
 * Video Y4M (đen trắng) có QR ở giữa, cho Chromium dùng làm webcam giả
 * (`--use-file-for-fake-video-capture`). Tạo đồng bộ để có tệp trước khi trình duyệt chạy.
 */
export function writeQrY4m(path: string, text: string) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const W = 640;
  const H = 480;
  const n = modules.size + 8;
  const k = Math.floor(400 / n);
  const x0 = Math.floor((W - n * k) / 2);
  const y0 = Math.floor((H - n * k) / 2);
  const y = Buffer.alloc(W * H, 255);
  for (let r = 0; r < modules.size; r++)
    for (let c = 0; c < modules.size; c++) {
      if (!modules.get(r, c)) continue;
      for (let dy = 0; dy < k; dy++)
        for (let dx = 0; dx < k; dx++) y[(y0 + (r + 4) * k + dy) * W + x0 + (c + 4) * k + dx] = 0;
    }
  const uv = Buffer.alloc((W / 2) * (H / 2), 128);
  const frame = Buffer.concat([Buffer.from('FRAME\n'), y, uv, uv]);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(
    path,
    Buffer.concat([Buffer.from(`YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420jpeg\n`), frame, frame]),
  );
}
