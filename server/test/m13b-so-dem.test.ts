// Mốc 13a (0.13.20): số đếm từng trường của Admin lấy ở sổ `school_stats` (không hỏi mọi kho trường); ghi vào lớp,
// học sinh, Thùng rác thì số bị bỏ và đọc lại đúng; Thùng rác gộp chỉ hỏi trường có mục.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed } from './v1Kit';

const PORT = 8874;
const persist = mkdtempSync(join(tmpdir(), 'sc-m13b-sd-'));
let srv: Server | null = null;
afterAll(() => srv?.stop());

interface Row {
  id: string;
  classes: number;
  students: number;
  teachers: number;
  ops: string[];
  invites: number;
}

describe('Số đếm trường của Admin', () => {
  it('đúng số, đổi theo thao tác, Thùng rác chỉ hỏi trường có mục', async () => {
    srv = await startServer(PORT, persist);
    const d = await seed(srv);
    const A = d.schools[0];
    const S = `/schools/${A.id}`;
    const sys = await login(srv, d.sysAdmin);
    const qt = await login(srv, A.users.ops);
    const row = async () =>
      ((await sys.get('/sys/schools')).data as Row[]).find((r) => r.id === A.id)!;

    // Lần đầu: số khớp với danh sách thật của trường; lần hai (đọc từ sổ) cho cùng số.
    const real = {
      classes: ((await qt.get(`${S}/classes`)).data as { status: string }[]).filter(
        (c) => c.status === 'open',
      ).length,
      students: ((await qt.get(`${S}/students`)).data as { status: string }[]).filter(
        (s) => s.status === 'active',
      ).length,
    };
    const r1 = await row();
    expect({ classes: r1.classes, students: r1.students }).toEqual(real);
    expect(await row()).toEqual(r1);
    expect(r1.ops.length).toBeGreaterThan(0);

    // Lập lớp: số lớp tăng ngay (sổ bị bỏ khi ghi vào bảng lớp).
    const made = await qt.post(`${S}/classes`, { name: 'Lớp đếm' });
    expect((await row()).classes).toBe(real.classes + 1);

    // Xóa lớp vào Thùng rác: số lớp giảm, Thùng rác gộp của Admin có mục đó.
    expect((await qt.call('DELETE', `${S}/classes/${made.data.id as string}`)).status).toBe(200);
    expect((await row()).classes).toBe(real.classes);
    const all = (await sys.get('/sys/trash')).data as { schoolId: string; name: string }[];
    expect(all.some((t) => t.schoolId === A.id && t.name === 'Lớp đếm')).toBe(true);

    // Xóa hẳn: Thùng rác gộp không còn mục của trường đó.
    const t = ((await qt.get(`${S}/trash`)).data as { id: string; name: string }[]).find(
      (x) => x.name === 'Lớp đếm',
    )!;
    expect((await qt.call('DELETE', `${S}/trash/${t.id}`)).status).toBe(200);
    const after = (await sys.get('/sys/trash')).data as { schoolId: string; name: string }[];
    expect(after.some((x) => x.schoolId === A.id && x.name === 'Lớp đếm')).toBe(false);
  }, 120_000);
});
