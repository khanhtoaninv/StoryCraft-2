// Mốc 13a (0.13.15): xóa lớp, học sinh, giáo viên vào Thùng rác của trường; khôi phục; xóa hẳn; Admin xem Thùng rác mọi trường.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed } from './v1Kit';

const PORT = 8873;
const persist = mkdtempSync(join(tmpdir(), 'sc-m13b-tr-'));
let srv: Server | null = null;
afterAll(() => srv?.stop());

describe('Thùng rác', () => {
  it('lớp, học sinh, giáo viên: xóa vào thùng, khôi phục, xóa hẳn; chỉ Vận hành và Admin', async () => {
    srv = await startServer(PORT, persist);
    const d = await seed(srv);
    const A = d.schools[0];
    const S = `/schools/${A.id}`;
    const qt = await login(srv, A.users.ops);
    const sys = await login(srv, d.sysAdmin);
    const gv = await login(srv, A.users.teacher2);

    // Giáo viên không dùng được Thùng rác.
    expect((await gv.get(`${S}/trash`)).status).toBe(403);
    expect((await gv.call('DELETE', `${S}/students/${A.students[0].id}`)).status).toBe(403);

    // Học sinh: xóa vào thùng, biến khỏi danh sách; khôi phục thì có lại cùng lớp.
    const stu = A.students[0];
    const before = (
      (await qt.get(`${S}/students`)).data as { id: string; classes: string[] }[]
    ).find((s) => s.id === stu.id)!;
    expect(before.classes.length).toBeGreaterThan(0);
    expect((await qt.call('DELETE', `${S}/students/${stu.id}`)).status).toBe(200);
    expect(
      ((await qt.get(`${S}/students`)).data as { id: string }[]).some((s) => s.id === stu.id),
    ).toBe(false);
    let trash = (await qt.get(`${S}/trash`)).data as { id: string; kind: string; name: string }[];
    const t1 = trash.find((t) => t.kind === 'student' && t.name === stu.name)!;
    expect(t1).toBeTruthy();
    expect((await qt.post(`${S}/trash/${t1.id}/restore`)).status).toBe(200);
    const back = ((await qt.get(`${S}/students`)).data as { id: string; classes: string[] }[]).find(
      (s) => s.id === stu.id,
    )!;
    expect(back.classes.sort()).toEqual(before.classes.sort());
    expect((await qt.post(`${S}/trash/${t1.id}/restore`)).status).toBe(404);

    // Lớp: xóa vào thùng, khôi phục thì có lại lớp và học sinh trong lớp.
    const made = await qt.post(`${S}/classes`, { name: 'Lớp tạm xóa' });
    const cid = made.data.id as string;
    await qt.post(`${S}/classes/${cid}/students`, { studentIds: [stu.id] });
    expect((await qt.call('DELETE', `${S}/classes/${cid}`)).status).toBe(200);
    expect(
      ((await qt.get(`${S}/classes`)).data as { id: string }[]).some((c) => c.id === cid),
    ).toBe(false);
    trash = (await qt.get(`${S}/trash`)).data;
    const t2 = trash.find((t) => t.kind === 'class' && t.name === 'Lớp tạm xóa')!;
    const rs = await qt.post(`${S}/trash/${t2.id}/restore`);
    expect(rs.status).toBe(200);
    expect(
      ((await qt.get(`${S}/classes`)).data as { id: string }[]).some((c) => c.id === cid),
    ).toBe(true);
    expect(
      ((await qt.get(`${S}/classes/${cid}/students`)).data.students as { id: string }[]).some(
        (s) => s.id === stu.id,
      ),
    ).toBe(true);

    // Giáo viên: xóa vào thùng (mất vai), khôi phục thì có lại vai và lớp chủ nhiệm.
    const uid = A.userIds.teacher2;
    const homeroom = (
      (await qt.get(`${S}/classes`)).data as { id: string; homeroomId: string | null }[]
    )
      .filter((c) => c.homeroomId === uid)
      .map((c) => c.id);
    expect((await qt.call('DELETE', `${S}/teachers/${uid}`)).status).toBe(200);
    expect((await gv.get(`${S}`)).status).toBe(404);
    trash = (await qt.get(`${S}/trash`)).data;
    const t3 = trash.find((t) => t.kind === 'teacher')!;
    expect((await qt.post(`${S}/trash/${t3.id}/restore`)).status).toBe(200);
    expect((await gv.get(`${S}`)).status).toBe(200);
    for (const id of homeroom)
      expect(
        ((await qt.get(`${S}/classes`)).data as { id: string; homeroomId: string | null }[]).find(
          (c) => c.id === id,
        )!.homeroomId,
      ).toBe(uid);

    // Xóa hẳn: khỏi thùng, không khôi phục được; Admin thấy Thùng rác mọi trường và nhật ký.
    expect((await qt.call('DELETE', `${S}/students/${stu.id}`)).status).toBe(200);
    const t4 = (
      (await sys.get('/sys/trash')).data as { id: string; schoolId: string; name: string }[]
    ).find((t) => t.schoolId === A.id && t.name === stu.name)!;
    expect(t4).toBeTruthy();
    expect((await sys.call('DELETE', `${S}/trash/${t4.id}`)).status).toBe(200);
    expect((await sys.post(`${S}/trash/${t4.id}/restore`)).status).toBe(404);
    const log = (await sys.get('/sys/log')).data as { action: string }[];
    for (const a of ['trash.put', 'trash.restore', 'trash.purge'])
      expect(
        log.some((r) => r.action === a),
        a,
      ).toBe(true);
  }, 180_000);
});
