// Danh sách đường dẫn của API v1 (mốc 11, mốc 12). Chỉ là dữ liệu: Worker dùng để định tuyến và kiểm quyền,
// kiểm cách ly trường (`server/test/m11-cach-ly.test.ts`) dùng để sinh ma trận "mọi vai trò × mọi
// đường dẫn" (T5). Thêm đường mới ở đây thì tự vào ma trận kiểm.
import type { Action, ExtraAction } from '../can';

/**
 * - `public`: không cần đăng nhập.
 * - `user`: người lớn đã đăng nhập.
 * - `sys`: Admin (quản trị hệ thống).
 * - `lib`: người lớn đã đăng nhập, ngoài trường (thư viện chung, "Của tôi", giáo trình; mốc 12); qua
 *   `can(action)` với vai toàn hệ thống (Admin, Học vụ) và vai ở mọi trường của người gọi.
 * - `school`: dữ liệu của trường `:sid`; người gọi phải thuộc trường và qua `can(action)`.
 * - `student`: học sinh đã vào buổi (mã vào buổi ở tiêu đề `x-sc-student`).
 * - `dev`: chỉ có khi chạy trên máy (`DEV_TOOLS=1`).
 * - `token`: không cần cookie; đường chứa mã ngẫu nhiên của tài nguyên (khung chiếu Storyline, đợt 7).
 */
export type Scope = 'public' | 'user' | 'sys' | 'lib' | 'school' | 'student' | 'dev' | 'token';
export type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export interface RouteDef {
  key: string;
  method: Method;
  /** Đường sau `/api/v1`, tham số dạng `:ten`; đoạn cuối `*ten` lấy cả phần đường còn lại. */
  path: string;
  scope: Scope;
  action?: Action | ExtraAction;
  /** Admin cũng được gọi (dù không thuộc trường): chỉ để mời Điều hành. */
  sysToo?: boolean;
  /** Thân yêu cầu là dữ liệu thô (tải tệp lên), không đọc thành JSON. */
  raw?: boolean;
}

const d = (
  key: string,
  method: Method,
  path: string,
  scope: Scope,
  action?: Action | ExtraAction,
  sysToo?: boolean,
  raw?: boolean,
): RouteDef => ({ key, method, path, scope, action, sysToo, raw });

export const ROUTES: RouteDef[] = [
  d('ping', 'GET', '/ping', 'public'),
  d('bootstrap', 'POST', '/bootstrap', 'public'),
  d('login', 'POST', '/auth/login', 'public'),
  d('logout', 'POST', '/auth/logout', 'public'),
  d('inviteInfo', 'GET', '/invites/:token', 'public'),
  d('inviteAccept', 'POST', '/invites/:token/accept', 'public'),
  d('learnClass', 'GET', '/hoc/lop/:code', 'public'),
  d('learnJoin', 'POST', '/hoc/vao', 'public'),
  d('learnSession', 'GET', '/hoc/phien', 'student'),

  d('me', 'GET', '/me', 'user'),
  d('password', 'POST', '/auth/password', 'user'),
  d('schools', 'GET', '/schools', 'user'),
  d('schoolCreate', 'POST', '/schools', 'sys', 'school.create'),
  // Admin gán vai (mốc 12 đợt 1): Học vụ toàn hệ thống, Điều hành theo trường.
  d('sysPeople', 'GET', '/sys/people', 'sys', 'school.create'),
  d('sysUserSet', 'PATCH', '/sys/users/:uid', 'sys', 'school.create'),
  d('sysInvite', 'POST', '/sys/invites', 'sys', 'school.create'),

  d('school', 'GET', '/schools/:sid', 'school', 'school.read'),
  d('inviteCreate', 'POST', '/schools/:sid/invites', 'school', 'people.manage', true),
  d('invites', 'GET', '/schools/:sid/invites', 'school', 'people.manage'),
  d('members', 'GET', '/schools/:sid/members', 'school', 'people.manage'),
  d('memberRemove', 'DELETE', '/schools/:sid/members/:uid', 'school', 'people.manage'),
  d('grades', 'GET', '/schools/:sid/grades', 'school', 'school.read'),
  d('gradeCreate', 'POST', '/schools/:sid/grades', 'school', 'class.manage'),
  d('gradeUpdate', 'PATCH', '/schools/:sid/grades/:gid', 'school', 'class.manage'),
  d('gradeDelete', 'DELETE', '/schools/:sid/grades/:gid', 'school', 'class.manage'),
  d('classes', 'GET', '/schools/:sid/classes', 'school', 'class.viewAll'),
  d('classCreate', 'POST', '/schools/:sid/classes', 'school', 'class.manage'),
  d('classUpdate', 'PATCH', '/schools/:sid/classes/:cid', 'school', 'class.manage'),
  d('classDelete', 'DELETE', '/schools/:sid/classes/:cid', 'school', 'class.manage'),
  d('classTeachers', 'PUT', '/schools/:sid/classes/:cid/teachers', 'school', 'class.manage'),
  d('students', 'GET', '/schools/:sid/classes/:cid/students', 'school', 'students.read'),
  d('studentsAdd', 'POST', '/schools/:sid/classes/:cid/students', 'school', 'people.manage'),
  d('classPins', 'POST', '/schools/:sid/classes/:cid/pins', 'school', 'students.pin'),
  d('studentUpdate', 'PATCH', '/schools/:sid/students/:stid', 'school', 'people.manage'),
  d('studentDelete', 'DELETE', '/schools/:sid/students/:stid', 'school', 'people.manage'),
  d('studentPin', 'POST', '/schools/:sid/students/:stid/pin', 'school', 'students.pin'),
  d('myClasses', 'GET', '/schools/:sid/my-classes', 'school', 'school.read'),
  d('liveGet', 'GET', '/schools/:sid/classes/:cid/live', 'school', 'session.teach'),
  d('liveOpen', 'POST', '/schools/:sid/classes/:cid/live', 'school', 'session.teach'),
  d('liveEnd', 'POST', '/schools/:sid/classes/:cid/live/end', 'school', 'session.teach'),

  // Bài giảng trên máy chủ (đợt 5, 6). Giáo viên chỉ bài của mình (kiểm thêm trong hàm xử lý).
  d('courses', 'GET', '/schools/:sid/courses', 'school', 'course.author'),
  d('courseTrash', 'GET', '/schools/:sid/trash', 'school', 'course.author'),
  d('courseGet', 'GET', '/schools/:sid/courses/:crid', 'school', 'course.author'),
  d('coursePut', 'PUT', '/schools/:sid/courses/:crid', 'school', 'course.author'),
  d('courseDelete', 'DELETE', '/schools/:sid/courses/:crid', 'school', 'course.author'),
  d('courseTrashMove', 'POST', '/schools/:sid/courses/:crid/trash', 'school', 'course.author'),
  d('courseRestore', 'POST', '/schools/:sid/courses/:crid/restore', 'school', 'course.author'),
  d('coursePack', 'POST', '/schools/:sid/courses/:crid/packs', 'school', 'course.author'),
  d('courseLock', 'POST', '/schools/:sid/courses/:crid/lock', 'school', 'course.author'),
  d('courseUnlock', 'POST', '/schools/:sid/courses/:crid/unlock', 'school', 'course.author'),
  d('assetGet', 'GET', '/schools/:sid/assets/:hash', 'school', 'school.read'),
  // Kho bài (đợt 7, SPEC §11.3): Hoàn thành / Mở khóa / Bản mới; bài Hoàn thành của trường dùng chung.
  d('courseStatus', 'POST', '/schools/:sid/courses/:crid/status', 'school', 'course.author'),
  d('courseNewRev', 'POST', '/schools/:sid/courses/:crid/new-rev', 'school', 'course.author'),
  d('kho', 'GET', '/schools/:sid/kho', 'school', 'school.read'),
  // Giáo trình theo trường (§11.5).
  d('curricula', 'GET', '/schools/:sid/curricula', 'school', 'school.read'),
  d('curriculumCreate', 'POST', '/schools/:sid/curricula', 'school', 'curriculum.edit'),
  d('curriculumPut', 'PUT', '/schools/:sid/curricula/:cuid', 'school', 'curriculum.edit'),
  d('curriculumDelete', 'DELETE', '/schools/:sid/curricula/:cuid', 'school', 'curriculum.edit'),
  // Mẫu: của tôi (theo tài khoản) và của trường (người soạn chia sẻ).
  d('templates', 'GET', '/schools/:sid/templates', 'school', 'school.read'),
  d('templatePut', 'PUT', '/schools/:sid/templates/:tid', 'school', 'school.read'),
  d('templateDelete', 'DELETE', '/schools/:sid/templates/:tid', 'school', 'school.read'),
  // Take note theo tài khoản: chỉ chủ note (bảng 7.1).
  d('noteGet', 'GET', '/schools/:sid/notes/:crid', 'school', 'note.own'),
  d('notePut', 'PUT', '/schools/:sid/notes/:crid', 'school', 'note.own'),
  // Bài Storyline (§16c): tệp tải lên theo băm, rồi ghi danh sách tệp.
  d('blobCheck', 'POST', '/schools/:sid/blobs/check', 'school', 'course.author'),
  d('blobPut', 'PUT', '/schools/:sid/blobs/:hash', 'school', 'course.author', false, true),
  d('storylineCreate', 'POST', '/schools/:sid/storylines', 'school', 'course.author'),
  d('storylineGet', 'GET', '/schools/:sid/storylines/:slid', 'school', 'school.read'),
  d('storylineDelete', 'DELETE', '/schools/:sid/storylines/:slid', 'school', 'course.author'),
  d('storylineFile', 'GET', '/sl/:sid/:slid/:tok/*file', 'token'),
  // Đồng ý (đợt 8, §20): quản trị trường ghi; giáo viên lớp xem có / không. Nhật ký truy cập (bảng 7.1).
  d('consents', 'GET', '/schools/:sid/classes/:cid/consents', 'school', 'consent.status'),
  d('consentRecord', 'POST', '/schools/:sid/consents', 'school', 'consent.record'),
  d('accessLog', 'GET', '/schools/:sid/access-log', 'school', 'accesslog.view'),

  // Vận hành (đợt 9, KIEN-TRUC 9.2, 9.3): quản trị hệ thống. Không trả dữ liệu học sinh (K4).
  d('opsBackup', 'POST', '/ops/backup', 'sys'),
  d('opsBackups', 'GET', '/ops/backups', 'sys'),
  d('opsRestore', 'POST', '/ops/schools/:sid/restore', 'sys'),
  d('opsMaintenance', 'POST', '/ops/schools/:sid/maintenance', 'sys'),

  d('devSeed', 'POST', '/dev/seed', 'dev'),
  d('devLockAge', 'POST', '/dev/course-lock-age', 'dev'),
  d('devCourseRaw', 'GET', '/dev/course-raw', 'dev'),
  d('devR2', 'GET', '/dev/r2', 'dev'),
  d('devUser', 'GET', '/dev/user', 'dev'),
  d('devMigrations', 'GET', '/dev/migrations', 'dev'),
  d('devUnlock', 'POST', '/dev/unlock', 'dev'),
];

/**
 * Đường ghi nhật ký truy cập khi làm xong (đợt 8; KIEN-TRUC 7.3: xem kết quả từng học sinh, xuất, xóa).
 * `param`: tham số đường là đối tượng bị tác động. Ghi đồng ý tự ghi nhật ký trong hàm xử lý (cần thêm
 * loại, số học sinh). Xem kết quả từng học sinh: chưa có đường (mốc 13), thêm vào đây khi có.
 */
export const LOGGED: Partial<Record<string, { kind: string; param: string }>> = {
  // Xuất: in thẻ (PIN mới) của lớp / một học sinh.
  classPins: { kind: 'class', param: 'cid' },
  studentPin: { kind: 'student', param: 'stid' },
  // Xóa.
  memberRemove: { kind: 'user', param: 'uid' },
  gradeDelete: { kind: 'grade', param: 'gid' },
  classDelete: { kind: 'class', param: 'cid' },
  studentDelete: { kind: 'student', param: 'stid' },
  courseDelete: { kind: 'course', param: 'crid' },
  curriculumDelete: { kind: 'curriculum', param: 'cuid' },
  templateDelete: { kind: 'template', param: 'tid' },
  storylineDelete: { kind: 'storyline', param: 'slid' },
};

/** So một đường với mẫu; khớp thì trả tham số. */
export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split('/');
  const b = path.split('/');
  const rest = a.at(-1)!.startsWith('*');
  if (rest ? b.length < a.length : a.length !== b.length) return null;
  const out: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    if (rest && i === a.length - 1) {
      const tail = b.slice(i).map((x) => decodeURIComponent(x));
      if (tail.some((x) => !x)) return null;
      out[a[i].slice(1)] = tail.join('/');
      break;
    }
    if (a[i].startsWith(':')) {
      if (!b[i]) return null;
      out[a[i].slice(1)] = decodeURIComponent(b[i]);
    } else if (a[i] !== b[i]) return null;
  }
  return out;
}
