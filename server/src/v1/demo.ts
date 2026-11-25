// Dữ liệu demo theo tình huống (mốc 12, bản 0.12.13): nạp tới bước N để trải nghiệm từng giai đoạn của một
// trường. Mỗi lần nạp xóa sạch demo cũ rồi dựng lại từ bước 1 tới bước N, nên bước nào cũng ra trạng thái
// giống nhau. Mọi ghi dữ liệu đi qua chính API v1 (người dùng demo đăng nhập thật), trừ phần "đã dạy"
// (điểm danh, điểm, kết quả) ghi thẳng vào kho trường vì chưa có đường API cho các bảng đó.
// Chỉ có khi chạy trên máy (`DEV_TOOLS=1`). Tài khoản demo đều có đuôi `@demo.local`; mật khẩu `matkhau123`.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về từ API nội bộ */
import { activeSql } from '../../../src/core/rosterAt';
import sample from '../../../docs/vi-du/course-mau.json';
import { localDate } from '../../../src/core/schedule';
import { schoolDb } from '../schoolDb';
import { hashSecret, PIN_ITER } from '../secret';
import { createSchool, handleV1, SEED_PASSWORD, upsertUser, type V1Env } from './api';

const DAY = 86_400_000;
export const DEMO_DOMAIN = '@demo.local';
export const DEMO_SCHOOL_ID = 'demo-hoasen';
export const DEMO_SCHOOL_NAME = 'Trường Tiểu học Hoa Sen';
/** Giáo trình demo mang tiền tố này để xóa được khi nạp lại (bảng giáo trình không có chủ). */
const CURRICULUM_PREFIX = '[Demo] ';
const PINS = ['1234', '2345', '3456', '4567', '5678', '6789', '7890', '8901'];

export const DEMO_STEPS = [
  { step: 1, title: 'Tổ chức mới lập', note: 'Chỉ có tài khoản Admin. Chưa có trường.' },
  {
    step: 2,
    title: 'Có trường và người',
    note: 'Trường Hoa Sen, Học vụ, Vận hành, 4 giáo viên. Chưa có lớp.',
  },
  {
    step: 3,
    title: 'Có khối, lớp và học sinh',
    note: '2 khối, 3 lớp (3A, 3B, 4A), mỗi lớp 8 học sinh, đã gán chủ nhiệm.',
  },
  {
    step: 4,
    title: 'Có bài giảng, giáo trình và lịch dạy',
    note: 'Bài đã duyệt trong thư viện, 2 giáo trình gán cho lớp, lịch 2 buổi mỗi tuần, có bài chờ duyệt.',
  },
  {
    step: 5,
    title: 'Đã dạy vài buổi, có kết quả',
    note: '3 tuần đã dạy (điểm danh, bài về nhà, điểm, ghi chú); lớp 3A có 1 buổi đã qua chưa ghi sổ; lớp 4A sắp hết bài. Buổi sau còn chưa dạy.',
  },
  {
    step: 6,
    title: 'Diễn tập học kỳ thu nhỏ (trường trống)',
    note: 'Trường Hoa Sen có người (Học vụ, Vận hành, 4 giáo viên) nhưng chưa có lớp, giáo trình, lịch; 8 bài giáo viên đã nộp chờ duyệt. Tự làm từ đầu theo thẻ "Hướng dẫn diễn tập" trong app.',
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
  ops: { email: `dieuhanh${DEMO_DOMAIN}`, name: 'Vũ Đức Anh' },
  lan: { email: `gv.lan${DEMO_DOMAIN}`, name: 'Nguyễn Thị Lan' },
  minh: { email: `gv.minh${DEMO_DOMAIN}`, name: 'Trần Văn Minh' },
  hoa: { email: `gv.hoa${DEMO_DOMAIN}`, name: 'Lê Thị Hoa' },
  nam: { email: `gv.nam${DEMO_DOMAIN}`, name: 'Phạm Quốc Nam' },
} as const;
type Who = keyof typeof PEOPLE;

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

// S0: Starters đủ bài cho cả lịch (3 tuần đã qua + 6 tuần tới, 2 buổi / tuần); Movers chỉ 6 bài để lớp 4A sắp
// hết bài (tình huống cho Vận hành "Báo Học vụ").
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
  await schoolDb(env.SCHOOL_DB, DEMO_SCHOOL_ID).restore({});
}

async function step1(env: V1Env) {
  await upsertUser(env, PEOPLE.admin.email, PEOPLE.admin.name, { sys: true });
}

async function step2(env: V1Env) {
  await createSchool(env, DEMO_SCHOOL_NAME, DEMO_SCHOOL_ID);
  const roles: [Who, 'ops' | 'teacher' | null][] = [
    ['academic', null],
    ['ops', 'ops'],
    ['lan', 'teacher'],
    ['minh', 'teacher'],
    ['hoa', 'teacher'],
    ['nam', 'teacher'],
  ];
  for (const [who, role] of roles) {
    const id = await upsertUser(env, PEOPLE[who].email, PEOPLE[who].name, {
      academic: who === 'academic',
    });
    if (role)
      await env.SYS.prepare(
        'INSERT OR IGNORE INTO memberships (user_id, school_id, role) VALUES (?, ?, ?)',
      )
        .bind(id, DEMO_SCHOOL_ID, role)
        .run();
  }
}

const S = `/schools/${DEMO_SCHOOL_ID}`;

async function step3(env: V1Env) {
  const ops = await login(env, 'ops');
  const grades: string[] = [];
  for (const name of GRADES) grades.push((await ops.post(`${S}/grades`, { name })).id);
  const users = await env.SYS.prepare('SELECT id, email FROM users WHERE email LIKE ?')
    .bind(`%${DEMO_DOMAIN}`)
    .all<{ id: string; email: string }>();
  const idOf = (w: Who) => users.results.find((u) => u.email === PEOPLE[w].email)!.id;
  const store = schoolDb(env.SCHOOL_DB, DEMO_SCHOOL_ID);
  for (const k of CLASSES) {
    const made = await ops.post(`${S}/classes`, {
      name: k.name,
      gradeId: grades[k.grade],
      homeroomId: idOf(k.teacher),
    });
    const r = await ops.post(`${S}/classes/${made.id}/students`, { names: k.students });
    // PIN cố định để vào buổi bằng PIN dễ nhớ (API cấp PIN ngẫu nhiên).
    for (let i = 0; i < r.students.length; i++)
      await store.run('UPDATE students SET pin_hash = ? WHERE id = ?', [
        await hashSecret(PINS[i], PIN_ITER),
        r.students[i].id,
      ]);
  }
}

async function putCourse(a: Agent, id: string, title: string) {
  await a.put(`/lib/courses/${id}`, {
    client: 'demo',
    course: { ...(sample as Record<string, unknown>), id, title, status: 'draft', doneAt: null },
  });
}

async function step4(env: V1Env) {
  const hv = await login(env, 'academic');
  const ops = await login(env, 'ops');
  const authors: [Who, string, string[]][] = [
    ['lan', 'starters', STARTERS],
    ['hoa', 'movers', MOVERS],
  ];
  const lessons: Record<string, string[]> = {};
  for (const [who, key, titles] of authors) {
    const gv = await login(env, who);
    lessons[key] = [];
    for (let i = 0; i < titles.length; i++) {
      const id = `c_demo_${key}${i + 1}`;
      await putCourse(
        gv,
        id,
        `${key === 'starters' ? 'Starters' : 'Movers'} ${i + 1}: ${titles[i]}`,
      );
      await gv.post(`/lib/items/${id}/submit`, { client: 'demo' });
      await hv.post(`/lib/items/${id}/review`, { decision: 'approve' });
      lessons[key].push(id);
    }
  }
  // Thầy Minh: một bài đã nộp chờ Học vụ duyệt, một bài còn đang soạn (xem hàng chờ và "Của tôi").
  const minh = await login(env, 'minh');
  await putCourse(minh, 'c_demo_phonics1', 'Phonics 1: Letter sounds');
  await minh.post('/lib/items/c_demo_phonics1/submit', { client: 'demo' });
  await putCourse(minh, 'c_demo_phonics2', 'Phonics 2: Short vowels (đang soạn)');

  const cur: Record<string, string> = {};
  for (const [key, name] of [
    ['starters', 'Tiếng Anh 3 - Starters'],
    ['movers', 'Tiếng Anh 4 - Movers'],
  ] as const) {
    const made = await hv.post('/curricula', { name: CURRICULUM_PREFIX + name });
    const l = lessons[key];
    await hv.put(`/curricula/${made.id}`, {
      name: CURRICULUM_PREFIX + name,
      units: [
        { id: 'u1', name: 'Unit 1', lessons: l.slice(0, 3) },
        { id: 'u2', name: 'Unit 2', lessons: l.slice(3, 6) },
        ...(l.length > 6
          ? [
              { id: 'u3', name: 'Unit 3', lessons: l.slice(6, 12) },
              { id: 'u4', name: 'Unit 4', lessons: l.slice(12) },
            ]
          : []),
      ],
    });
    cur[key] = made.id;
  }
  const classes = (await ops.get(`${S}/classes`)) as { id: string; name: string }[];
  const from = localDate(Date.now() - 21 * DAY);
  const to = localDate(Date.now() + 42 * DAY);
  const days: Record<string, [number, string][]> = {
    '3A': [
      [1, '07:30'],
      [3, '07:30'],
    ],
    '3B': [
      [2, '09:00'],
      [4, '09:00'],
    ],
    '4A': [
      [1, '13:30'],
      [4, '13:30'],
    ],
  };
  for (const k of classes) {
    const key = k.name === '4A' ? 'movers' : 'starters';
    await ops.put(`${S}/classes/${k.id}/curricula`, {
      curricula: [{ curriculumId: cur[key], isDefault: true }],
    });
    const branch = (await ops.get(`${S}/classes/${k.id}/schedules`)).branches[0].id;
    await ops.put(`${S}/classes/${k.id}/schedules`, {
      schedules: days[k.name].map(([weekday, start]) => ({
        weekday,
        start,
        minutes: 45,
        branchIds: [branch],
        mode: 'onsite',
        fromDate: from,
        toDate: to,
      })),
    });
  }
}

async function step5(env: V1Env) {
  const store = schoolDb(env.SCHOOL_DB, DEMO_SCHOOL_ID);
  const ops = await login(env, 'ops');
  const classes = (await ops.get(`${S}/classes`)) as { id: string; name: string }[];
  // S0: mọi buổi đã qua (3 tuần) đã dạy và có sổ; riêng lớp 3A để buổi gần nhất đã qua chưa ghi sổ (thử ghi bù).
  const skipLast: Record<string, boolean> = { '3A': true };
  const teacherOf = Object.fromEntries(CLASSES.map((k) => [k.name, k.teacher])) as Record<
    string,
    Who
  >;
  const now = Date.now();
  for (const k of classes) {
    const gv = await login(env, teacherOf[k.name]);
    const past = await store.all<{ id: string; scheduled_at: number; minutes: number }>(
      "SELECT id, scheduled_at, minutes FROM sessions WHERE class_id = ? AND status = 'planned' AND scheduled_at + minutes * 60000 < ? ORDER BY scheduled_at",
      [k.id, now],
    );
    if (skipLast[k.name]) past.pop();
    const stu = await store.all<{ id: string }>(
      `SELECT s.id FROM students s JOIN student_classes sc ON sc.student_id = s.id
       WHERE sc.class_id = ? AND ${activeSql('sc')} AND s.status = 'active' ORDER BY s.id`,
      [k.id],
    );
    for (let n = 0; n < past.length; n++) {
      const s = past[n];
      await gv.post(`${S}/classes/${k.id}/sessions/${s.id}/start`);
      await gv.post(`${S}/classes/${k.id}/sessions/${s.id}/end`);
      const end = s.scheduled_at + s.minutes * 60_000;
      await store.run('UPDATE sessions SET started_at = ?, ended_at = ? WHERE id = ?', [
        s.scheduled_at,
        end,
        s.id,
      ]);
      const teacher = await store.first<{ teacher_id: string }>(
        'SELECT teacher_id FROM sessions WHERE id = ?',
        [s.id],
      );
      const rows: { sql: string; params: (string | number | null)[] }[] = [];
      stu.forEach((st, i) => {
        const absent = (i * 3 + n * 5) % 11 === 0;
        rows.push({
          sql: 'INSERT OR REPLACE INTO attendance (session_id, student_id, state, mode, by, at) VALUES (?, ?, ?, ?, ?, ?)',
          params: [
            s.id,
            st.id,
            absent ? 'absent' : 'present',
            'onsite',
            teacher?.teacher_id ?? '',
            s.scheduled_at,
          ],
        });
        if (absent) return;
        // Bài về nhà, điểm kiểm tra buổi thứ 3 (phiên 47: sổ lớp, hồ sơ học tập).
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
    }
    // Ghi chú của chủ nhiệm cho vài em (chỉ thêm, K15).
    const by = (
      await env.SYS.prepare('SELECT id FROM users WHERE email = ?')
        .bind(PEOPLE[teacherOf[k.name]].email)
        .first<{ id: string }>()
    )?.id;
    const texts = [
      'Em tiến bộ rõ ở phần nghe, cần luyện thêm phát âm âm cuối.',
      'Hay quên làm bài về nhà; đã nhắn phụ huynh.',
      'Hăng hái phát biểu, giúp bạn trong nhóm.',
    ];
    if (by)
      await store.batch(
        stu.slice(0, 3).map((st, i) => ({
          sql: 'INSERT INTO student_notes (id, student_id, by, at, text) VALUES (?, ?, ?, ?, ?)',
          params: [`nt_demo_${k.name}_${i}`, st.id, by, now - (i + 1) * 2 * DAY, texts[i]],
        })),
      );
  }
}

/** S5: diễn tập: giáo viên đã soạn và nộp bài, chờ Học vụ duyệt; mọi thứ khác người dùng tự làm. */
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
      await gv.post(`/lib/items/${id}/submit`, { client: 'demo' });
    }
  }
}

/** Danh sách tài khoản của trạng thái sau bước `step` (để hiện cho người dùng đăng nhập). */
function accountsAt(step: number) {
  const roleOf: Record<Who, string> = {
    admin: 'Admin',
    academic: 'Học vụ',
    ops: 'Vận hành',
    lan: 'Giáo viên (chủ nhiệm 3A)',
    minh: 'Giáo viên (chủ nhiệm 3B)',
    hoa: 'Giáo viên (chủ nhiệm 4A)',
    nam: 'Giáo viên (chưa chủ nhiệm, dùng thử dạy thay)',
  };
  const list: Who[] = step === 1 ? ['admin'] : (Object.keys(PEOPLE) as Who[]);
  return list.map((w) => ({ role: roleOf[w], email: PEOPLE[w].email, name: PEOPLE[w].name }));
}

/** Xóa demo cũ rồi nạp tới bước `step` (1 đến 5). */
export async function demoRun(env: V1Env, step: number) {
  if (!Number.isInteger(step) || step < 1 || step > DEMO_STEPS.length)
    throw new Error(`Bước demo phải từ 1 đến ${DEMO_STEPS.length}.`);
  await wipe(env);
  // Bước 1–5 nối tiếp nhau; bước 6 (diễn tập) chỉ có người và bài chờ duyệt.
  const run =
    step === 6 ? [step1, step2, step6] : [step1, step2, step3, step4, step5].slice(0, step);
  for (const f of run) await f(env);
  const store = schoolDb(env.SCHOOL_DB, DEMO_SCHOOL_ID);
  const n = async (sql: string) => (await store.first<{ n: number }>(sql))?.n ?? 0;
  const counts = {
    classes: await n('SELECT count(*) AS n FROM classes'),
    students: await n('SELECT count(*) AS n FROM students'),
    branches: await n('SELECT count(*) AS n FROM class_curricula'),
    schedules: await n('SELECT count(*) AS n FROM class_schedules'),
    sessionsPlanned: await n("SELECT count(*) AS n FROM sessions WHERE status = 'planned'"),
    sessionsDone: await n("SELECT count(*) AS n FROM sessions WHERE status = 'done'"),
    sessionsLive: await n("SELECT count(*) AS n FROM sessions WHERE status = 'live'"),
    attendance: await n('SELECT count(*) AS n FROM attendance'),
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
    classes:
      step >= 3 && step <= 5
        ? CLASSES.map((k) => ({
            name: k.name,
            teacher: PEOPLE[k.teacher].email,
            students: k.students.map((n, i) => ({ name: n, pin: PINS[i] })),
          }))
        : [],
  };
}
