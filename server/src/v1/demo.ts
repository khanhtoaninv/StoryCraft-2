// Dữ liệu demo theo tình huống (mốc 12; dựng lại theo bản 3.2 ở đợt 9, `0.12.30`): nạp tới bước N để trải
// nghiệm từng giai đoạn của một trường. Mỗi lần nạp xóa sạch demo cũ rồi dựng lại từ bước 1 tới bước N, nên
// bước nào cũng ra trạng thái giống nhau. Mọi ghi dữ liệu đi qua chính API v1 (người dùng demo đăng nhập
// thật), trừ phần "đã dạy" (điểm danh, điểm, kết quả, cờ xong lesson) ghi thẳng vào kho trường cho nhanh.
// Chỉ có khi chạy trên máy (`DEV_TOOLS=1`). Tài khoản demo đều có đuôi `@demo.local`; mật khẩu `matkhau123`.
// Tình huống 3.2 có sẵn (bảng đợt 9 của `DE-XUAT-KE-HOACH-MOC-12-BAN-3-2.md`): nhãn Vận hành, một người hai vai
// (Học vụ + Vận hành + giáo viên), giáo viên chờ nhận lời mời; học sinh không PIN, học hai lớp, chuyển lớp hẹn
// ngày, chuyển lớp chờ duyệt, bảo lưu, ngừng học; giáo trình Level › Unit › Lesson có mã, định mức, set con trỏ
// (một tài nguyên ở hai set), link riêng của giáo trình; thư viện ba chế độ, tag, set cha con, mục riêng tư; lịch hai
// giai đoạn, tuần nghỉ; lesson dạy dở; điểm danh ba trạng thái; buổi Live Course / Live Quiz; nhiều sản phẩm
// một em; mục thêm nhanh khi dạy; ghi chú chuẩn bị; báo cáo buổi nháp / đã chốt.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về từ API nội bộ */
import sample from '../../../docs/vi-du/course-mau.json';
import { localDate } from '../../../src/core/schedule';
import { schoolDb } from '../schoolDb';
import { hex } from '../secret';
import { createSchool, handleV1, SEED_PASSWORD, upsertUser, type V1Env } from './api';

const DAY = 86_400_000;
export const DEMO_DOMAIN = '@demo.local';
export const DEMO_SCHOOL_ID = 'demo-hoasen';
export const DEMO_SCHOOL_NAME = 'Trường Tiểu học Hoa Sen';
/** Giáo trình demo mang tiền tố này để xóa được khi nạp lại (bảng giáo trình không có chủ). */
const CURRICULUM_PREFIX = '[Demo] ';

export const DEMO_STEPS = [
  { step: 1, title: 'Tổ chức mới lập', note: 'Chỉ có tài khoản Admin. Chưa có trường.' },
  {
    step: 2,
    title: 'Có trường và người',
    note: 'Trường Hoa Sen: Học vụ, Vận hành, Quản lý (Học vụ + Vận hành, cũng là giáo viên), 4 giáo viên, 1 giáo viên chờ nhận lời mời. Chưa có lớp.',
  },
  {
    step: 3,
    title: 'Có khối, lớp và học sinh',
    note: '2 khối, lớp 3A, 3B, 4A (8 em mỗi lớp, không PIN) và lớp phụ CLB Nói. Có em học hai lớp, em chuyển lớp hẹn ngày, em chờ duyệt chuyển lớp, em bảo lưu, em ngừng học.',
  },
  {
    step: 4,
    title: 'Có bài giảng, giáo trình và lịch dạy',
    note: 'Kho giáo trình Starters (2 Level) và Movers: mã lesson, định mức Unit, set con trỏ, link riêng. Thư viện đủ ba chế độ: mục đã chia sẻ, mục riêng tư; có tag và set (ảnh, PDF, audio, HTML, link). Lịch theo giai đoạn (3A đổi thứ, 4A có tuần nghỉ).',
  },
  {
    step: 5,
    title: 'Đã dạy vài buổi, có kết quả',
    note: '3 tuần đã dạy: điểm danh ba trạng thái, bài về nhà, điểm, sản phẩm học sinh, báo cáo buổi. 3A có lesson dạy dở và 1 buổi đã qua chưa ghi sổ; 4A có buổi Live Course, Live Quiz và sắp hết bài.',
  },
  {
    step: 6,
    title: 'Diễn tập học kỳ thu nhỏ (trường trống)',
    note: 'Trường Hoa Sen có người nhưng chưa có lớp, giáo trình, lịch; 8 bài giáo viên đã chia sẻ trong thư viện. Tự làm từ đầu theo thẻ "Hướng dẫn diễn tập" trong app.',
  },
];

export const demoInfo = () => ({
  steps: DEMO_STEPS,
  password: SEED_PASSWORD,
  accounts: accountsAt(DEMO_STEPS.length),
});

const PEOPLE = {
  admin: { email: `admin${DEMO_DOMAIN}`, name: 'Quản trị hệ thống' },
  academic: { email: `hocvu${DEMO_DOMAIN}`, name: 'Hoàng Thu Hà' },
  ops: { email: `vanhanh${DEMO_DOMAIN}`, name: 'Vũ Đức Anh' },
  boss: { email: `quanly${DEMO_DOMAIN}`, name: 'Đỗ Thị Quỳnh' },
  lan: { email: `gv.lan${DEMO_DOMAIN}`, name: 'Nguyễn Thị Lan' },
  minh: { email: `gv.minh${DEMO_DOMAIN}`, name: 'Trần Văn Minh' },
  hoa: { email: `gv.hoa${DEMO_DOMAIN}`, name: 'Lê Thị Hoa' },
  nam: { email: `gv.nam${DEMO_DOMAIN}`, name: 'Phạm Quốc Nam' },
} as const;
type Who = keyof typeof PEOPLE;
/** Giáo viên được mời, chưa nhận lời (không đăng nhập được). */
const INVITED = { email: `gv.tu${DEMO_DOMAIN}`, name: 'Hà Minh Tú' };

/** Username và số điện thoại demo (0.13.16): Admin đặt qua `PATCH /profile/:uid`, để thử đăng nhập bằng username. */
const HANDLES: Record<Who, { username: string; phone: string }> = {
  admin: { username: 'admin.demo', phone: '' },
  academic: { username: 'hocvu.thuha', phone: '0903 111 001' },
  ops: { username: 'vanhanh.ducanh', phone: '0903 111 002' },
  boss: { username: 'quanly.quynh', phone: '0903 111 003' },
  lan: { username: 'co.lan', phone: '0903 111 004' },
  minh: { username: 'thay.minh', phone: '0903 111 005' },
  hoa: { username: 'co.hoa', phone: '0903 111 006' },
  nam: { username: 'thay.nam', phone: '' },
};
const PARENTS = ['Chị Hạnh', 'Anh Dũng', 'Chị Thủy', 'Anh Tuấn', 'Chị Lụa', 'Anh Hải', 'Chị Mai', 'Chị Oanh'];

const GRADES = ['Khối 3', 'Khối 4'];
const CLASSES: { name: string; grade: number; teacher: Who; students: string[] }[] = [
  {
    name: '3A',
    grade: 0,
    teacher: 'lan',
    students: [
      'Nguyễn Minh Khang',
      'Trần Gia Hân',
      'Lê Bảo Châu',
      'Phạm Đức Anh',
      'Hoàng Thảo Nguyên',
      'Vũ Quốc Bảo',
      'Đặng Ngọc Mai',
      'Bùi Tuấn Kiệt',
    ],
  },
  {
    name: '3B',
    grade: 0,
    teacher: 'minh',
    students: [
      'Đỗ Khánh Linh',
      'Ngô Hải Đăng',
      'Dương Mỹ Anh',
      'Lý Gia Bảo',
      'Phan Thùy Dương',
      'Võ Anh Khoa',
      'Trịnh Diệp Chi',
      'Mai Thanh Tùng',
    ],
  },
  {
    name: '4A',
    grade: 1,
    teacher: 'hoa',
    students: [
      'Huỳnh Bảo Ngọc',
      'Lương Minh Quân',
      'Tạ Hà My',
      'Cao Đình Phúc',
      'Đinh Phương Thảo',
      'Hồ Nhật Nam',
      'Kiều Thu Trang',
      'Lâm Việt Hùng',
    ],
  },
];
/** Lớp phụ (không thuộc khối, không giáo trình, không lịch): học sinh học thêm, cô Hoa phụ trách. */
const CLUB = { name: 'CLB Nói', teacher: 'hoa' as Who };
/** Tình huống xếp lớp (bước 3). */
const CASE = {
  twoClasses: 'Nguyễn Minh Khang', // 3A + CLB Nói
  clubAlso: 'Tạ Hà My', // 4A + CLB Nói
  futureMove: 'Mai Thanh Tùng', // 3B → 3A, hiệu lực sau 7 ngày (Vận hành đăng ký: duyệt ngay)
  pendingMove: 'Trịnh Diệp Chi', // 3B → 3A, thầy Minh đăng ký, chờ Vận hành duyệt
  paused: 'Lương Minh Quân', // bảo lưu ở 4A
  stopped: 'Lâm Việt Hùng', // ngừng học (còn hồ sơ)
};

// Starters đủ bài cho cả lịch; Movers chỉ 6 bài để lớp 4A sắp hết bài (tình huống "Báo Học vụ").
const STARTERS = [
  'Hello!',
  'My family',
  'My school',
  'Colours and toys',
  'Animals',
  'Food and drinks',
  'My body',
  'Clothes',
  'My house',
  'In the park',
  'Numbers 1-20',
  'Days of the week',
  'Jobs',
  'Transport',
  'Sports',
  'Fruit',
  'Pets',
  'Review: Starters',
];
const MOVERS = ['My day', 'At the zoo', 'Weather', 'Hobbies', 'Shopping', 'Holidays'];

/** Người dùng nội bộ: gọi thẳng `handleV1` như một trình duyệt, giữ cookie phiên. */
class Agent {
  cookie = '';
  constructor(private env: V1Env) {}
  async call(method: string, path: string, body?: unknown): Promise<any> {
    const res = await handleV1(
      new Request(`http://demo.local/api/v1${path}`, {
        method,
        headers: {
          'content-type': 'application/json',
          ...(this.cookie ? { cookie: this.cookie } : {}),
        },
        body: body === undefined || method === 'GET' ? undefined : JSON.stringify(body),
      }),
      this.env,
    );
    if (!res) throw new Error(`Nạp demo: không có đường ${path}`);
    for (const c of res.headers.getSetCookie()) {
      const [k, v] = c.split(';')[0].split('=');
      if (k === 'sc_sid') this.cookie = v && !/Max-Age=0/.test(c) ? `sc_sid=${v}` : '';
    }
    const text = await res.text();
    if (!res.ok)
      throw new Error(`Nạp demo lỗi ${method} ${path}: ${res.status} ${text.slice(0, 200)}`);
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  }
  get = (p: string) => this.call('GET', p);
  post = (p: string, b: unknown = {}) => this.call('POST', p, b);
  put = (p: string, b: unknown = {}) => this.call('PUT', p, b);
  patch = (p: string, b: unknown = {}) => this.call('PATCH', p, b);
}

async function login(env: V1Env, who: Who): Promise<Agent> {
  const a = new Agent(env);
  await a.post('/auth/login', { email: PEOPLE[who].email, password: SEED_PASSWORD, shared: false });
  return a;
}

/** Xóa mọi dữ liệu demo cũ (người dùng `@demo.local`, trường demo, bài, giáo trình demo). Không đụng dữ liệu khác. */
async function wipe(env: V1Env) {
  const users = await env.SYS.prepare('SELECT id FROM users WHERE email LIKE ?')
    .bind(`%${DEMO_DOMAIN}`)
    .all<{ id: string }>();
  for (const { id } of users.results) {
    const items = await env.SYS.prepare('SELECT id, r2_key FROM library_items WHERE owner_id = ?')
      .bind(id)
      .all<{ id: string; r2_key: string | null }>();
    for (const it of items.results) {
      if (it.r2_key) await env.R2.delete(it.r2_key);
      await env.SYS.batch([
        env.SYS.prepare('DELETE FROM course_packs WHERE course_id = ?').bind(it.id),
        env.SYS.prepare('DELETE FROM library_assets WHERE item_id = ?').bind(it.id),
        env.SYS.prepare('DELETE FROM library_items WHERE id = ?').bind(it.id),
      ]);
    }
    await env.SYS.batch([
      env.SYS.prepare('DELETE FROM user_notes WHERE user_id = ?').bind(id),
      env.SYS.prepare('DELETE FROM user_templates WHERE owner_id = ?').bind(id),
      env.SYS.prepare('DELETE FROM auth_sessions WHERE user_id = ?').bind(id),
      env.SYS.prepare('DELETE FROM memberships WHERE user_id = ?').bind(id),
      env.SYS.prepare('DELETE FROM users WHERE id = ?').bind(id),
    ]);
  }
  await env.SYS.batch([
    env.SYS.prepare('DELETE FROM memberships WHERE school_id = ?').bind(DEMO_SCHOOL_ID),
    env.SYS.prepare('DELETE FROM invites WHERE school_id = ?').bind(DEMO_SCHOOL_ID),
    env.SYS.prepare('DELETE FROM join_codes WHERE school_id = ?').bind(DEMO_SCHOOL_ID),
    env.SYS.prepare('DELETE FROM schools WHERE id = ?').bind(DEMO_SCHOOL_ID),
    env.SYS.prepare('DELETE FROM curricula WHERE name LIKE ?').bind(`${CURRICULUM_PREFIX}%`),
  ]);
  // Bảng rỗng: bản xuất rỗng nạp lại là xóa mọi dòng của mọi bảng trường (cấu trúc giữ nguyên).
  await env.SYS.batch([
    env.SYS.prepare(
      'DELETE FROM library_tags WHERE origin_id NOT IN (SELECT origin_id FROM library_items)',
    ),
    env.SYS.prepare(
      'DELETE FROM library_flags WHERE origin_id NOT IN (SELECT origin_id FROM library_items)',
    ),
    env.SYS.prepare(
      `DELETE FROM library_sets WHERE child NOT IN (SELECT origin_id FROM library_items)
       OR parent NOT IN (SELECT origin_id FROM library_items)`,
    ),
  ]);
  await schoolDb(env, DEMO_SCHOOL_ID).restore({});
}

/** Admin đặt username, số điện thoại cho các tài khoản demo đã có (ghi nhật ký `user.profile`). */
async function setHandles(env: V1Env, list: Who[]) {
  const admin = await login(env, 'admin');
  const idOf = await userIds(env);
  for (const w of list) {
    const h = HANDLES[w];
    await admin.patch(`/profile/${idOf(w)}`, { username: h.username, ...(h.phone ? { phone: h.phone } : {}) });
  }
}

async function step1(env: V1Env) {
  await upsertUser(env, PEOPLE.admin.email, PEOPLE.admin.name, { sys: true });
  await setHandles(env, ['admin']);
}

async function step2(env: V1Env) {
  await createSchool(env, DEMO_SCHOOL_NAME, DEMO_SCHOOL_ID);
  // Quản lý: Học vụ + Vận hành, bật "Cũng là giáo viên" (dòng thành viên `teacher`, KIEN-TRUC 12.8 D10).
  const roles: [Who, ('ops' | 'teacher')[]][] = [
    ['academic', []],
    ['ops', ['ops']],
    ['boss', ['ops', 'teacher']],
    ['lan', ['teacher']],
    ['minh', ['teacher']],
    ['hoa', ['teacher']],
    ['nam', ['teacher']],
  ];
  for (const [who, list] of roles) {
    const id = await upsertUser(env, PEOPLE[who].email, PEOPLE[who].name, {
      academic: who === 'academic' || who === 'boss',
    });
    for (const role of list)
      await env.SYS.prepare(
        'INSERT OR IGNORE INTO memberships (user_id, school_id, role) VALUES (?, ?, ?)',
      )
        .bind(id, DEMO_SCHOOL_ID, role)
        .run();
  }
  // Một giáo viên Vận hành đã mời, chưa nhận lời (hàng "Chờ nhận lời mời").
  const ops = await login(env, 'ops');
  await ops.post(`${S}/invites`, { name: INVITED.name, email: INVITED.email, role: 'teacher' });
  await setHandles(env, ['academic', 'ops', 'boss', 'lan', 'minh', 'hoa', 'nam']);
}

const S = `/schools/${DEMO_SCHOOL_ID}`;
const dateAt = (days: number) => localDate(Date.now() + days * DAY);

async function userIds(env: V1Env) {
  const users = await env.SYS.prepare('SELECT id, email FROM users WHERE email LIKE ?')
    .bind(`%${DEMO_DOMAIN}`)
    .all<{ id: string; email: string }>();
  return (w: Who) => users.results.find((u) => u.email === PEOPLE[w].email)!.id;
}

async function step3(env: V1Env) {
  const ops = await login(env, 'ops');
  const idOf = await userIds(env);
  const grades: string[] = [];
  for (const name of GRADES) grades.push((await ops.post(`${S}/grades`, { name })).id);
  const classId: Record<string, string> = {};
  for (const k of CLASSES) {
    const made = await ops.post(`${S}/classes`, {
      name: k.name,
      gradeId: grades[k.grade],
      homeroomId: idOf(k.teacher),
    });
    classId[k.name] = made.id;
    // Bản 3.2 D11: học sinh không có PIN.
    await ops.post(`${S}/classes/${made.id}/students`, { names: k.students });
  }
  // Học sinh vào lớp từ 3 tuần trước (trước buổi đã dạy đầu tiên): danh sách của buổi theo ngày buổi (D4).
  await schoolDb(env, DEMO_SCHOOL_ID).run(
    'UPDATE student_classes SET from_at = ? WHERE to_at IS NULL',
    [Date.parse(`${dateAt(-22)}T00:00:00`)],
  );
  classId[CLUB.name] = (
    await ops.post(`${S}/classes`, { name: CLUB.name, homeroomId: idOf(CLUB.teacher) })
  ).id;
  const students = (await ops.get(`${S}/students`)) as any[];
  const sid = (name: string) => {
    const list = Array.isArray(students) ? students : ((students as any).students ?? []);
    return list.find((s: any) => s.name === name).id as string;
  };
  // Học hai lớp: 3A + CLB Nói, 4A + CLB Nói (gán từ 3 tuần trước).
  await ops.post(`${S}/enroll`, {
    studentIds: [sid(CASE.twoClasses), sid(CASE.clubAlso)],
    classId: classId[CLUB.name],
    date: dateAt(-21),
  });
  // Chuyển lớp hẹn ngày (Vận hành đăng ký: hiệu lực theo ngày, không cần duyệt).
  await ops.post(`${S}/classes/${classId['3B']}/transfers`, {
    studentId: sid(CASE.futureMove),
    toClass: classId['3A'],
    date: dateAt(7),
    note: 'Phụ huynh xin chuyển sang buổi sáng.',
  });
  // Chuyển lớp chờ duyệt: chủ nhiệm 3B đăng ký, Vận hành duyệt.
  const minh = await login(env, 'minh');
  await minh.post(`${S}/classes/${classId['3B']}/transfers`, {
    studentId: sid(CASE.pendingMove),
    toClass: classId['3A'],
    date: dateAt(3),
    note: 'Em theo kịp nhanh, đề nghị lên lớp 3A.',
  });
  // Bảo lưu ở 4A (từ 1 tuần trước), ngừng học (từ 10 ngày trước; còn hồ sơ, không xóa).
  await ops.post(`${S}/enroll/status`, {
    studentIds: [sid(CASE.paused)],
    classId: classId['4A'],
    status: 'paused',
    date: dateAt(-7),
    reason: 'Đi cùng gia đình 2 tuần.',
  });
  await ops.post(`${S}/enroll/status`, {
    studentIds: [sid(CASE.stopped)],
    classId: 'all',
    status: 'stopped',
    date: dateAt(-10),
    reason: 'Chuyển trường.',
  });
  await step3Extra(env, classId['3A']);
}

/**
 * 0.13.16: hồ sơ học sinh (ngày sinh, phụ huynh, điện thoại; vài em để trống), và mục trong Thùng rác (lớp,
 * học sinh, giáo viên đã xóa). Admin làm các việc này nên nhật ký hệ thống có dòng `admin.act`.
 */
async function step3Extra(env: V1Env, classA: string) {
  const admin = await login(env, 'admin');
  const list = (await admin.get(`${S}/students`)) as { id: string; name: string }[];
  for (let i = 0; i < list.length; i++) {
    if (i % 6 === 5) continue; // vài em chưa có thông tin liên hệ
    const day = 1 + (i % 27);
    const month = 1 + ((i * 5) % 12);
    await admin.patch(`${S}/students/${list[i].id}`, {
      profile: { birth: `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${2016 - (i % 2)}` },
      parentContact: {
        name: `${PARENTS[i % PARENTS.length]} (phụ huynh)`,
        phone: `09${String(10000000 + i * 7919).slice(0, 8)}`,
      },
    });
  }
  // Thùng rác: một lớp, một học sinh, một giáo viên đã xóa (khôi phục được trong 30 ngày).
  const ops = await login(env, 'ops');
  const made = await ops.post(`${S}/classes`, { name: '3C (lớp thử, đã xóa)' });
  await admin.call('DELETE', `${S}/classes/${made.id}`);
  await ops.post(`${S}/classes/${classA}/students`, { names: ['Em Thử Xóa'] });
  const gone = ((await admin.get(`${S}/students`)) as { id: string; name: string }[]).find(
    (x) => x.name === 'Em Thử Xóa',
  )!;
  await admin.call('DELETE', `${S}/students/${gone.id}`);
  const tid = await upsertUser(env, `gv.cu${DEMO_DOMAIN}`, 'Đoàn Văn Cũ');
  await env.SYS.prepare('INSERT OR IGNORE INTO memberships (user_id, school_id, role) VALUES (?, ?, ?)')
    .bind(tid, DEMO_SCHOOL_ID, 'teacher')
    .run();
  await admin.call('DELETE', `${S}/teachers/${tid}`);
}

async function putCourse(a: Agent, id: string, title: string) {
  await a.put(`/lib/courses/${id}`, {
    client: 'demo',
    course: { ...(sample as Record<string, unknown>), id, title, status: 'draft', doneAt: null },
  });
}

/** Tệp mẫu nhỏ cho thư viện (mở xem được). */
function sampleFiles() {
  const text = (s: string) => new TextEncoder().encode(s);
  const png = Uint8Array.from(
    atob(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    ),
    (c) => c.charCodeAt(0),
  );
  // WAV 8 kHz, một giây im lặng.
  const wav = new Uint8Array(44 + 8000).fill(128);
  const head = new DataView(wav.buffer);
  wav.set(text('RIFF'), 0);
  head.setUint32(4, 36 + 8000, true);
  wav.set(text('WAVEfmt '), 8);
  head.setUint32(16, 16, true);
  head.setUint16(20, 1, true);
  head.setUint16(22, 1, true);
  head.setUint32(24, 8000, true);
  head.setUint32(28, 8000, true);
  head.setUint16(32, 1, true);
  head.setUint16(34, 8, true);
  wav.set(text('data'), 36);
  head.setUint32(40, 8000, true);
  return {
    image: { name: 'flashcard.png', mime: 'image/png', bytes: png },
    audio: { name: 'bai-nghe.wav', mime: 'audio/wav', bytes: wav },
    pdf: {
      name: 'phieu.pdf',
      mime: 'application/pdf',
      bytes: text(
        '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF',
      ),
    },
    html: {
      name: 'tro-choi.html',
      mime: 'text/html',
      bytes: text(
        '<!doctype html><meta charset="utf-8"><title>Trò chơi</title><h1>Trò chơi mẫu</h1>',
      ),
    },
  };
}

/** Thêm một tệp mẫu thành mục thư viện của `a`, đặt tag; `share`: mở khóa. */
async function sampleItem(
  env: V1Env,
  a: Agent,
  kind: keyof ReturnType<typeof sampleFiles>,
  title: string,
  tags: string[],
  share = true,
) {
  const f = sampleFiles()[kind];
  const hash = hex(await crypto.subtle.digest('SHA-256', f.bytes));
  await env.R2.put(`assets/${hash}`, f.bytes);
  // Tệp HTML lẻ là một gói HTML có một tệp (loại HTML gộp, SPEC §16c).
  const it = await a.post(
    '/lib/items',
    kind === 'html'
      ? { kind: 'storyline', title, files: [{ path: f.name, hash, size: f.bytes.length }] }
      : { kind, title, file: { hash, size: f.bytes.length, name: f.name, mime: f.mime } },
  );
  await a.put(`/lib/items/${it.id}/tags`, { tags });
  if (share) await a.post(`/lib/items/${it.id}/share`, { shared: true });
  return it as { id: string; originId: string };
}

async function step4(env: V1Env) {
  const hv = await login(env, 'academic');
  const ops = await login(env, 'ops');
  // Bài giáo viên soạn và tự chia sẻ; Học vụ chấp nhận rồi đưa vào giáo trình thì thành tài nguyên Hệ thống.
  const authors: [Who, string, string[], boolean][] = [
    ['lan', 'starters', STARTERS, true],
    ['hoa', 'movers', MOVERS, true],
  ];
  const lessons: Record<string, string[]> = {};
  for (const [who, key, titles, share] of authors) {
    const gv = await login(env, who);
    lessons[key] = [];
    for (let i = 0; i < titles.length; i++) {
      const id = `c_demo_${key}${i + 1}`;
      await putCourse(
        gv,
        id,
        `${key === 'starters' ? 'Starters' : 'Movers'} ${i + 1}: ${titles[i]}`,
      );
      if (share) await gv.post(`/lib/items/${id}/share`, { shared: true, client: 'demo' });
      lessons[key].push(id);
    }
  }
  // Tag và set cha con của cô Hoa (làm trước khi mục vào giáo trình).
  const hoa = await login(env, 'hoa');
  const sheet = await sampleItem(env, hoa, 'pdf', 'Phiếu bài tập: My day', [
    'daily routines',
    'worksheet',
  ]);
  const listen = await sampleItem(env, hoa, 'audio', 'Bài nghe: My morning', [
    'daily routines',
    'listening',
  ]);
  const cards = await sampleItem(env, hoa, 'image', 'Flashcard con vật', ['animals', 'flashcard']);
  await sampleItem(env, hoa, 'image', 'Tranh thời tiết', ['weather', 'flashcard']);
  const wheel = await sampleItem(env, hoa, 'html', 'Vòng quay chọn học sinh', ['game', 'warm-up']);
  const draft = await sampleItem(env, hoa, 'audio', 'Chant: Animals', ['animals'], false);
  for (const [i, tags] of [
    ['daily routines', 'movers'],
    ['animals', 'movers'],
    ['weather', 'movers'],
  ].entries())
    await hoa.put(`/lib/items/${lessons.movers[i]}/tags`, { tags });
  await hoa.put(`/lib/items/${lessons.movers[0]}/set`, {
    children: [listen.originId, sheet.originId],
    client: 'demo',
  });
  await hoa.put(`/lib/items/${lessons.movers[1]}/set`, {
    children: [cards.originId, draft.originId],
    client: 'demo',
  });
  await hoa.put(`/lib/items/${wheel.id}/tags`, { tags: ['game', 'warm-up'] });
  // Học vụ lướt "Tài nguyên mới" và chấp nhận, trừ mục của thầy Minh tạo sau đó (để còn việc ở Kiểm duyệt).
  const fresh = (await hv.get('/lib/queue')).fresh as { originId: string; mark: string }[];
  await hv.post('/lib/review/accept', {
    list: fresh.map((x) => ({ originId: x.originId, mark: x.mark })),
  });
  // Thầy Minh: mục để riêng, một bài làm mục cha của một link.
  const minh = await login(env, 'minh');
  const game = await minh.post('/lib/items', {
    kind: 'link',
    title: 'Trò chơi từ vựng của thầy Minh',
    url: 'https://wordwall.net/vi/community/animals',
  });
  await minh.put(`/lib/items/${game.id}/tags`, { tags: ['animals', 'game'] });
  await putCourse(minh, 'c_demo_phonics1', 'Phonics 1: Letter sounds');
  await minh.put('/lib/items/c_demo_phonics1/tags', { tags: ['phonics'] });
  await minh.put('/lib/items/c_demo_phonics1/set', { children: [game.originId] });
  await putCourse(minh, 'c_demo_phonics2', 'Phonics 2: Short vowels');
  await minh.put('/lib/items/c_demo_phonics2/tags', { tags: ['phonics'] });
  // Học vụ tải: một tài nguyên Công khai dùng chung ở nhiều lesson; một link đưa vào Hệ thống (đang khóa).
  const shared = await hv.post('/lib/items', {
    kind: 'link',
    title: 'Bài hát Hello (video)',
    url: 'https://www.youtube.com/watch?v=tVlcKp3bWH8',
  });
  await hv.post(`/lib/items/${shared.id}/share`, { shared: true });
  const own = await hv.post('/lib/items', {
    kind: 'link',
    title: 'Phiếu bài tập Unit 1 (Starters)',
    url: 'https://example.com/starters-unit1.pdf',
    system: true,
  });
  /** `[tên Unit, định mức, vị trí bài đầu, số bài, mục thêm theo bài]`. */
  type Spec = [string, number, number, number, Record<number, string[]>?];
  const curricula: [string, string, string, Who, string[], Spec[]][] = [
    [
      'starters',
      'Tiếng Anh 3 - Starters',
      'ST',
      'lan',
      STARTERS.map((t, i) => `Starters ${i + 1}: ${t}`),
      [
        ['Unit 1: Hello', 4, 0, 4, { 0: [shared.originId, own.originId], 1: [shared.originId] }],
        ['Unit 2: Around me', 5, 4, 5],
        ['Unit 3: My world', 6, 9, 5],
        // Lesson đứng riêng (ôn tập cuối).
        ['Unit 4: Review', 8, 14, STARTERS.length - 14],
      ],
    ],
    [
      'movers',
      'Tiếng Anh 4 - Movers',
      'MV',
      'hoa',
      MOVERS.map((t, i) => `Movers ${i + 1}: ${t}`),
      [
        ['Unit 1: Daily life', 4, 0, 3, { 0: [shared.originId] }],
        ['Unit 2: Out and about', 4, 3, MOVERS.length - 3],
      ],
    ],
  ];
  const cur: Record<string, string> = {};
  for (const [key, name, code, , titles, specs] of curricula) {
    const made = await hv.post('/curricula', { name: CURRICULUM_PREFIX + name, code });
    const units = specs.map(([title, quota, from, n, extra = {}], ui) => ({
      id: `u${ui + 1}`,
      code: `${code}-${ui + 1}`,
      name: title,
      quota,
      // Mã nội bộ lesson = mã bài đầu, để dữ liệu buổi đã dạy khớp.
      lessons: lessons[key].slice(from, from + n).map((ref, i) => ({
        id: ref,
        code: `${code}-${ui + 1}-${i + 1}`,
        name: titles[from + i],
        items: [ref, ...(extra[i] ?? [])],
      })),
    }));
    await hv.put(`/curricula/${made.id}`, {
      name: CURRICULUM_PREFIX + name,
      code,
      units,
      milestones: [{ kind: 'mid', after: 'u2' }],
    });
    cur[key] = made.id;
  }
  // Lịch theo giai đoạn: 3A đổi thứ từ tuần trước; 3B một giai đoạn; 4A nghỉ một tuần (tuần trước).
  const plan: Record<
    string,
    { phase: number; days: [number, string][]; from: number; to: number }[]
  > = {
    '3A': [
      {
        phase: 1,
        days: [
          [1, '07:30'],
          [3, '07:30'],
        ],
        from: -21,
        to: -8,
      },
      {
        phase: 2,
        days: [
          [2, '07:30'],
          [5, '07:30'],
        ],
        from: -7,
        to: 42,
      },
    ],
    '3B': [
      {
        phase: 1,
        days: [
          [2, '09:00'],
          [4, '09:00'],
        ],
        from: -21,
        to: 42,
      },
    ],
    '4A': [
      {
        phase: 1,
        days: [
          [1, '13:30'],
          [4, '13:30'],
        ],
        from: -21,
        to: -8,
      },
      {
        phase: 2,
        days: [
          [1, '13:30'],
          [4, '13:30'],
        ],
        from: 0,
        to: 42,
      },
    ],
  };
  const classes = (await ops.get(`${S}/classes`)) as { id: string; name: string }[];
  for (const k of classes) {
    if (!plan[k.name]) continue; // CLB Nói: lớp phụ, không giáo trình, không lịch
    const key = k.name === '4A' ? 'movers' : 'starters';
    await ops.put(`${S}/classes/${k.id}/curricula`, {
      curricula: [{ curriculumId: cur[key], isDefault: true }],
    });
    const branch = (await ops.get(`${S}/classes/${k.id}/schedules`)).branches[0].id;
    await ops.put(`${S}/classes/${k.id}/schedules`, {
      schedules: plan[k.name].flatMap((p) =>
        p.days.map(([weekday, start]) => ({
          phase: p.phase,
          weekday,
          start,
          minutes: 45,
          branchIds: [branch],
          mode: 'onsite',
          fromDate: dateAt(p.from),
          toDate: dateAt(p.to),
        })),
      ),
    });
  }
}

async function step5(env: V1Env) {
  const store = schoolDb(env, DEMO_SCHOOL_ID);
  const ops = await login(env, 'ops');
  const classes = (await ops.get(`${S}/classes`)) as { id: string; name: string }[];
  const teacherOf = Object.fromEntries(CLASSES.map((k) => [k.name, k.teacher])) as Record<
    string,
    Who
  >;
  const now = Date.now();
  const notes = ['Nghỉ ốm, phụ huynh báo.', 'Không phép.', 'Đi khám răng.'];
  for (const k of classes) {
    if (!teacherOf[k.name]) continue;
    const gv = await login(env, teacherOf[k.name]);
    const base = `${S}/classes/${k.id}/sessions`;
    const past = await store.all<{ id: string; scheduled_at: number; minutes: number }>(
      "SELECT id, scheduled_at, minutes FROM sessions WHERE class_id = ? AND status = 'planned' AND scheduled_at + minutes * 60000 < ? ORDER BY scheduled_at",
      [k.id, now],
    );
    // Lớp 3A để buổi gần nhất đã qua chưa ghi sổ (thử ghi bù).
    if (k.name === '3A') past.pop();
    for (let n = 0; n < past.length; n++) {
      const s = past[n];
      const last = n === past.length - 1;
      // 4A: buổi đầu Live Course, buổi thứ hai Live Quiz, còn lại trình chiếu (bản 3.2 D8).
      if (k.name === '4A' && n < 2)
        await gv.patch(`${base}/${s.id}`, { liveMode: n === 0 ? 'live_course' : 'live_quiz' });
      await gv.post(`${base}/${s.id}/start`);
      // 3A buổi gần nhất đã dạy: một mục thêm nhanh khi đang dạy.
      if (k.name === '3A' && last)
        await gv.post(`${base}/${s.id}/items`, {
          kind: 'link',
          ref: 'https://www.youtube.com/watch?v=0TgLtF3PMOc',
          title: 'Thêm nhanh: bài hát chào buổi sáng',
          group: 'library',
        });
      await gv.post(`${base}/${s.id}/end`);
      const end = s.scheduled_at + s.minutes * 60_000;
      await store.run('UPDATE sessions SET started_at = ?, ended_at = ? WHERE id = ?', [
        s.scheduled_at,
        end,
        s.id,
      ]);
      // Đã dạy xong lesson chính, trừ buổi gần nhất của 3A (dạy dở: buổi sau gợi ý tiếp tục).
      if (!(k.name === '3A' && last))
        await store.run('UPDATE session_lessons SET done = 1 WHERE session_id = ?', [s.id]);
      const teacher = await store.first<{ teacher_id: string }>(
        'SELECT teacher_id FROM sessions WHERE id = ?',
        [s.id],
      );
      // Danh sách của buổi theo ngày buổi (bản 3.2 D4): em bảo lưu / ngừng học sau ngày đó vẫn có tên.
      const stu = await store.all<{ id: string }>(
        `SELECT s.id FROM students s JOIN student_classes sc ON sc.student_id = s.id
         WHERE sc.class_id = ? AND sc.status = 'active' AND sc.from_at <= ?
           AND (sc.to_at IS NULL OR sc.to_at > ?) ORDER BY s.id`,
        [k.id, s.scheduled_at, s.scheduled_at],
      );
      const rows: { sql: string; params: (string | number | null)[] }[] = [];
      stu.forEach((st, i) => {
        const absent = (i * 3 + n * 5) % 11 === 0;
        // 3B: đủ ba trạng thái (có mặt, muộn, vắng); lớp khác có mặt / vắng.
        const late = !absent && k.name === '3B' && (i + n) % 5 === 1;
        rows.push({
          sql: 'INSERT OR REPLACE INTO attendance (session_id, student_id, state, mode, by, at, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
          params: [
            s.id,
            st.id,
            absent ? 'absent' : late ? 'late' : 'present',
            'onsite',
            teacher?.teacher_id ?? '',
            s.scheduled_at,
            absent ? notes[(i + n) % notes.length] : null,
          ],
        });
        if (absent) return;
        // Bài về nhà, điểm kiểm tra buổi thứ 3 (sổ lớp, hồ sơ học tập).
        const hw = (i * 7 + n * 3) % 9;
        rows.push({
          sql: 'INSERT OR REPLACE INTO homework_results (session_id, student_id, state, score, note) VALUES (?, ?, ?, ?, ?)',
          params: [s.id, st.id, hw === 0 ? 'missing' : hw < 3 ? 'partial' : 'done', null, null],
        });
        if (n === 2)
          rows.push({
            sql: 'INSERT OR REPLACE INTO exam_scores (session_id, student_id, score, max) VALUES (?, ?, ?, ?)',
            params: [s.id, st.id, 4 + ((i * 13 + 5) % 7), 10],
          });
        rows.push(
          {
            sql: 'INSERT OR IGNORE INTO session_students (session_id, student_id) VALUES (?, ?)',
            params: [s.id, st.id],
          },
          {
            sql: 'INSERT OR REPLACE INTO session_points (session_id, student_id, points, updated_at) VALUES (?, ?, ?, ?)',
            params: [s.id, st.id, 3 + ((i * 7 + n * 3) % 10), end],
          },
        );
        for (let q = 1; q <= 4; q++) {
          const ok = (i * 5 + q * 3 + n) % 4 !== 0;
          rows.push({
            sql: `INSERT OR REPLACE INTO session_results (session_id, student_id, obj, q, attempts, ok, score, max, ms, last_resp)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            params: [
              s.id,
              st.id,
              `quiz${q}`,
              'q1',
              ok ? 1 : 2,
              ok ? 1 : 0,
              ok ? 1 : 0,
              1,
              4000 + ((i * 900 + q * 700) % 9000),
              '',
            ],
          });
        }
      });
      if (n === 2) await store.run('UPDATE sessions SET is_exam = 1 WHERE id = ?', [s.id]);
      await store.batch(rows);
      // Sản phẩm học sinh: buổi gần nhất của 3A, hai em có hai sản phẩm.
      if (k.name === '3A' && last && stu.length >= 3)
        await gv.post(`${base}/${s.id}/works`, {
          rows: [
            {
              studentId: stu[0].id,
              url: 'https://padlet.com/demo/khang-1',
              title: 'Tranh gia đình',
            },
            {
              studentId: stu[0].id,
              url: 'https://padlet.com/demo/khang-2',
              title: 'Ghi âm giới thiệu',
            },
            { studentId: stu[1].id, url: 'https://padlet.com/demo/han-1', title: 'Tranh gia đình' },
            { studentId: stu[1].id, url: 'https://padlet.com/demo/han-2', title: 'Bài viết 3 câu' },
            {
              studentId: stu[2].id,
              url: 'https://padlet.com/demo/chau-1',
              title: 'Tranh gia đình',
            },
          ],
        });
      // Báo cáo buổi: đã chốt, trừ buổi gần nhất của 3A (còn nháp).
      await gv.put(`${base}/${s.id}/summary`, {
        text: `Lớp ${k.name} học tốt, cần ôn thêm từ vựng buổi trước.`,
        close: !(k.name === '3A' && last),
      });
    }
    // Buổi tới (chưa dạy) của 3A: ghi chú chuẩn bị và tài nguyên thêm (nhóm Thư viện).
    if (k.name === '3A') {
      const next = await store.first<{ id: string }>(
        "SELECT id FROM sessions WHERE class_id = ? AND status = 'planned' AND scheduled_at > ? ORDER BY scheduled_at LIMIT 1",
        [k.id, now],
      );
      if (next) {
        await gv.put(`${base}/${next.id}/prep`, {
          text: 'Ôn lại lesson dạy dở; chuẩn bị thẻ từ con vật; nhắc 2 em chưa nộp bài.',
        });
        await gv.post(`${base}/${next.id}/items`, {
          kind: 'link',
          ref: 'https://wordwall.net/vi/community/family',
          title: 'Trò chơi ôn từ vựng gia đình',
          group: 'library',
        });
      }
    }
    // Ghi chú của chủ nhiệm cho vài em (chỉ thêm, K15).
    const by = (await userIds(env))(teacherOf[k.name]);
    const texts = [
      'Em tiến bộ rõ ở phần nghe, cần luyện thêm phát âm âm cuối.',
      'Hay quên làm bài về nhà; đã nhắn phụ huynh.',
      'Hăng hái phát biểu, giúp bạn trong nhóm.',
    ];
    const first3 = await store.all<{ id: string }>(
      'SELECT student_id AS id FROM student_classes WHERE class_id = ? ORDER BY student_id LIMIT 3',
      [k.id],
    );
    await store.batch(
      first3.map((st, i) => ({
        sql: 'INSERT INTO student_notes (id, student_id, by, at, text) VALUES (?, ?, ?, ?, ?)',
        params: [`nt_demo_${k.name}_${i}`, st.id, by, now - (i + 1) * 2 * DAY, texts[i]],
      })),
    );
  }
}

/** Diễn tập: giáo viên đã soạn và chia sẻ bài; mọi thứ khác người dùng tự làm. */
async function step6(env: V1Env) {
  const authors: [Who, string, string[]][] = [
    ['lan', 'starters', STARTERS.slice(0, 4)],
    ['hoa', 'movers', MOVERS.slice(0, 4)],
  ];
  for (const [who, key, titles] of authors) {
    const gv = await login(env, who);
    for (let i = 0; i < titles.length; i++) {
      const id = `c_demo_${key}${i + 1}`;
      await putCourse(
        gv,
        id,
        `${key === 'starters' ? 'Starters' : 'Movers'} ${i + 1}: ${titles[i]}`,
      );
      await gv.post(`/lib/items/${id}/share`, { shared: true, client: 'demo' });
    }
  }
}

/** Danh sách tài khoản của trạng thái sau bước `step` (để hiện cho người dùng đăng nhập). */
function accountsAt(step: number) {
  const roleOf: Record<Who, string> = {
    admin: 'Admin',
    academic: 'Học vụ',
    ops: 'Vận hành',
    boss: 'Quản lý: Học vụ + Vận hành, cũng là giáo viên',
    lan: 'Giáo viên (chủ nhiệm 3A)',
    minh: 'Giáo viên (chủ nhiệm 3B)',
    hoa: 'Giáo viên (chủ nhiệm 4A, CLB Nói)',
    nam: 'Giáo viên (chưa chủ nhiệm, dùng thử dạy thay)',
  };
  const list: Who[] = step === 1 ? ['admin'] : (Object.keys(PEOPLE) as Who[]);
  return list.map((w) => ({ role: roleOf[w], email: PEOPLE[w].email, name: PEOPLE[w].name }));
}

/** Xóa demo cũ rồi nạp tới bước `step` (1 đến 6). */
export async function demoRun(env: V1Env, step: number) {
  if (!Number.isInteger(step) || step < 1 || step > DEMO_STEPS.length)
    throw new Error(`Bước demo phải từ 1 đến ${DEMO_STEPS.length}.`);
  await wipe(env);
  // Bước 1–5 nối tiếp nhau; bước 6 (diễn tập) chỉ có người và bài đã chia sẻ.
  const run =
    step === 6 ? [step1, step2, step6] : [step1, step2, step3, step4, step5].slice(0, step);
  for (const f of run) await f(env);
  const store = schoolDb(env, DEMO_SCHOOL_ID);
  const n = async (sql: string) => (await store.first<{ n: number }>(sql))?.n ?? 0;
  const counts = {
    classes: await n('SELECT count(*) AS n FROM classes'),
    students: await n('SELECT count(*) AS n FROM students'),
    studentsStopped: await n("SELECT count(*) AS n FROM students WHERE status = 'stopped'"),
    paused: await n(
      "SELECT count(*) AS n FROM student_classes WHERE status = 'paused' AND to_at IS NULL",
    ),
    twoClasses: await n(
      "SELECT count(*) AS n FROM (SELECT student_id FROM student_classes WHERE status = 'active' AND to_at IS NULL GROUP BY student_id HAVING count(*) > 1)",
    ),
    transfersPending: await n("SELECT count(*) AS n FROM class_transfers WHERE status = 'pending'"),
    transfersApproved: await n(
      "SELECT count(*) AS n FROM class_transfers WHERE status = 'approved'",
    ),
    branches: await n('SELECT count(*) AS n FROM class_curricula'),
    schedules: await n('SELECT count(*) AS n FROM class_schedules'),
    phases: await n('SELECT count(DISTINCT class_id || phase) AS n FROM class_schedules'),
    sessionsPlanned: await n("SELECT count(*) AS n FROM sessions WHERE status = 'planned'"),
    sessionsDone: await n("SELECT count(*) AS n FROM sessions WHERE status = 'done'"),
    sessionsLive: await n("SELECT count(*) AS n FROM sessions WHERE status = 'live'"),
    liveCourse: await n("SELECT count(*) AS n FROM sessions WHERE live_mode = 'live_course'"),
    liveQuiz: await n("SELECT count(*) AS n FROM sessions WHERE live_mode = 'live_quiz'"),
    lessonsOpen: await n(
      "SELECT count(*) AS n FROM session_lessons l JOIN sessions s ON s.id = l.session_id WHERE s.status = 'done' AND l.done = 0",
    ),
    attendance: await n('SELECT count(*) AS n FROM attendance'),
    attLate: await n("SELECT count(*) AS n FROM attendance WHERE state = 'late'"),
    attAbsent: await n("SELECT count(*) AS n FROM attendance WHERE state = 'absent'"),
    works: await n('SELECT count(*) AS n FROM student_works'),
    items: await n('SELECT count(*) AS n FROM session_items'),
    summariesOpen: await n(
      "SELECT count(*) AS n FROM sessions WHERE status = 'done' AND closed_at IS NULL",
    ),
    points: await n('SELECT count(*) AS n FROM session_points'),
    results: await n('SELECT count(*) AS n FROM session_results'),
  };
  return {
    step,
    title: DEMO_STEPS[step - 1].title,
    password: SEED_PASSWORD,
    school: step >= 2 ? { id: DEMO_SCHOOL_ID, name: DEMO_SCHOOL_NAME } : null,
    counts,
    accounts: accountsAt(step),
    invited: step >= 2 ? [INVITED] : [],
    classes:
      step >= 3 && step <= 5
        ? CLASSES.map((k) => ({
            name: k.name,
            teacher: PEOPLE[k.teacher].email,
            students: k.students.map((name) => ({ name })),
          }))
        : [],
  };
}
