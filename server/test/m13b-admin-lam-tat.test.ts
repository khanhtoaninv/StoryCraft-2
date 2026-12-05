// Mốc 13a (0.13.14, bản 3.21): Admin làm được mọi việc của Vận hành ở mọi trường, kể cả trường khóa; thao tác ghi vào nhật ký hệ thống.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed } from './v1Kit';

const PORT = 8872;
const persist = mkdtempSync(join(tmpdir(), 'sc-m13b-ad-'));
let srv: Server | null = null;
afterAll(() => srv?.stop());

describe('Admin làm tất', () => {
  it('lập lớp, xem học sinh và giáo viên ở trường không thuộc; ghi nhật ký; Học vụ vẫn bị chặn', async () => {
    srv = await startServer(PORT, persist);
    const d = await seed(srv);
    const sys = await login(srv, d.sysAdmin);
    const A = d.schools[0];

    // Đọc: lớp, học sinh, giáo viên.
    for (const p of ['/classes', '/students', '/members', `/classes/${A.classId}/students`])
      expect((await sys.get(`/schools/${A.id}${p}`)).status, p).toBe(200);

    // Màn trường coi Admin có vai Vận hành; tạo giáo viên của trường qua form Tạo tài khoản.
    expect((await sys.get(`/schools/${A.id}`)).data.roles).toEqual(['ops']);
    const gv = await sys.post('/sys/users', {
      name: 'Cô Giáo Mới',
      email: 'gv-moi@e2e.local',
      teacherSchools: [A.id],
    });
    expect(gv.status, gv.text).toBe(200);
    const members = (await sys.get(`/schools/${A.id}/members`)).data as {
      id: string;
      roles: string[];
    }[];
    expect(members.find((m) => m.id === gv.data.id)?.roles).toEqual(['teacher']);

    // Ghi: lập lớp mới (việc của Vận hành); Học vụ không làm được.
    const made = await sys.post(`/schools/${A.id}/classes`, { name: 'Lớp do Admin lập' });
    expect(made.status, made.text).toBe(200);
    const ac = await login(srv, d.academic);
    expect((await ac.post(`/schools/${A.id}/classes`, { name: 'X' })).status).toBe(404);

    // Nhật ký hệ thống ghi thao tác của Admin trong trường (không ghi khi chỉ đọc).
    const log = (await sys.get('/sys/log')).data as {
      action: string;
      target: { id: string };
      note: { route: string };
    }[];
    const acts = log.filter((r) => r.action === 'admin.act' && r.target.id === A.id);
    expect(acts.length).toBeGreaterThanOrEqual(1);
    expect(acts[0].note.route).toBe('classCreate');
    expect(acts.every((r) => r.note.route !== 'schoolClasses')).toBe(true);

    // Vận hành của trường làm cùng việc thì không vào nhật ký Admin.
    const before = acts.length;
    const qt = await login(srv, A.users.ops);
    expect((await qt.post(`/schools/${A.id}/classes`, { name: 'Lớp do Vận hành' })).status).toBe(
      200,
    );
    const after = ((await sys.get('/sys/log')).data as { action: string }[]).filter(
      (r) => r.action === 'admin.act',
    ).length;
    expect(after).toBe(before + (log.filter((r) => r.action === 'admin.act').length - before));

    // Trường bị khóa: Admin vẫn vào được.
    expect((await sys.call('PATCH', `/sys/schools/${A.id}`, { status: 'locked' })).status).toBe(
      200,
    );
    expect((await sys.get(`/schools/${A.id}/classes`)).status).toBe(200);
  }, 120_000);
});
