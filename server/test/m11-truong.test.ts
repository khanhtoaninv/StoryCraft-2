// Mốc 11 đợt 1: tạo trường lúc chạy mà không đổi wrangler.toml (K1′), tệp di chuyển chạy đúng một lần,
// khởi động lại máy chủ không mất dữ liệu và không chạy lại tệp di chuyển.
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed, V1 } from './v1Kit';

const PORT = 8802;
/** Tên tệp di chuyển (bỏ đuôi) theo thứ tự số: phải trùng danh sách máy chủ đã chạy. */
const ids = (dir: string) =>
  readdirSync(`server/migrations/${dir}`)
    .filter((f) => /^\d{4}_.+\.sql$/.test(f))
    .sort()
    .map((f) => f.replace(/\.sql$/, ''));
const SCHOOL_MIGRATIONS = ids('sch');
const SYS_MIGRATIONS = ids('sys');
const persist = mkdtempSync(join(tmpdir(), 'sc-m11-truong-'));
let srv: Server | null = null;
afterAll(() => srv?.stop());

describe('trường tạo lúc chạy, tệp di chuyển', () => {
  let schoolId = '';
  let classId = '';

  it('quản trị hệ thống tạo trường thứ 3; quản trị trường nhận lời mời và dựng lớp', async () => {
    srv = await startServer(PORT, persist);
    const d = await seed(srv);
    const sys = await login(srv, d.sysAdmin);
    const made = await sys.post('/schools', { name: 'Trường Thứ Ba' });
    expect(made.status).toBe(200);
    schoolId = made.data.id;
    const mig = await new V1(srv.base).get(`/dev/migrations?school=${schoolId}`);
    expect(mig.data.school.applied).toEqual(SCHOOL_MIGRATIONS);
    expect(mig.data.sys).toEqual(SYS_MIGRATIONS);

    const inv = await sys.post(`/schools/${schoolId}/invites`, {
      name: 'Cô Ba',
      email: 'co-ba@thu.local',
      role: 'ops',
    });
    const token = inv.data.invites[0].token;
    const qt = new V1(srv.base);
    const acc = await qt.post(`/invites/${token}/accept`, { password: 'matkhau-ba-1' });
    expect(acc.status).toBe(200);
    expect(acc.data.schools[0]).toMatchObject({ id: schoolId, roles: ['ops'] });
    const g = await qt.post(`/schools/${schoolId}/grades`, { name: 'Khối 4' });
    const c = await qt.post(`/schools/${schoolId}/classes`, { name: '4B', gradeId: g.data.id });
    expect(c.status).toBe(200);
    // Mốc 12 đợt 6: lớp không còn mã lớp cố định (học sinh vào bằng mã buổi, K13).
    expect(c.data.joinCode).toBeUndefined();
    classId = c.data.id;
    // Trường mới cách ly với trường thử A.
    expect((await qt.get(`/schools/thu-a/classes`)).status).toBe(404);
  });

  it('khởi động lại: dữ liệu còn, tệp di chuyển không chạy lại', async () => {
    await srv!.stop();
    srv = await startServer(PORT, persist);
    const mig = await new V1(srv.base).get(`/dev/migrations?school=${schoolId}`);
    expect(mig.data.school.applied).toEqual(SCHOOL_MIGRATIONS);
    expect(mig.data.school.ranNow).toEqual([]);
    const qt = await login(srv, 'co-ba@thu.local', 'matkhau-ba-1');
    const list = await qt.get(`/schools/${schoolId}/classes`);
    expect(list.data.map((x: { id: string }) => x.id)).toEqual([classId]);
    // Nạp dữ liệu thử lần hai không tạo trùng.
    await seed(srv);
    const a = await login(srv, 'qt-a@thu.local');
    expect((await a.get('/schools/thu-a/classes')).data).toHaveLength(1);
  });
});
