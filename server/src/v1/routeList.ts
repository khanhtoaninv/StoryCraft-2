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
  /** Admin cũng được gọi (dù không thuộc trường): chỉ để mời Vận hành. */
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
  // S4: đặt lại mật khẩu bằng liên kết Admin tạo.
  d('resetInfo', 'GET', '/reset/:token', 'public'),
  d('resetDo', 'POST', '/reset/:token', 'public'),
  // Học sinh vào buổi bằng mã buổi (mốc 12 đợt 6, K13); mã lớp cố định thôi dùng.
  d('learnRoster', 'GET', '/hoc/buoi/:code', 'public'),
  d('learnJoin', 'POST', '/hoc/vao', 'public'),
  d('learnSession', 'GET', '/hoc/phien', 'student'),
  // S3: học sinh tự gửi link sản phẩm vào đúng buổi, đúng em (SPEC §16.0).
  d('learnWork', 'POST', '/hoc/san-pham', 'student'),

  d('me', 'GET', '/me', 'user'),
  // Theme chung của hệ thống (SPEC §7.6): mọi tài khoản đăng nhập đọc, chỉ Admin ghi.
  d('themeGet', 'GET', '/theme', 'user'),
  // Nguồn bản đồ của icon Map (SPEC §11.7): mọi tài khoản đăng nhập đọc, chỉ Admin ghi.
  d('mapGet', 'GET', '/map', 'user'),
  d('password', 'POST', '/auth/password', 'user'),
  // Hôm nay, lịch tuần của giáo viên (mốc 12 đợt 7): buổi mọi trường, chỉ lớp chủ nhiệm và buổi dạy thay.
  d('meWeek', 'GET', '/me/week', 'user'),
  d('schools', 'GET', '/schools', 'user'),
  d('schoolCreate', 'POST', '/schools', 'sys', 'school.create'),
  // Admin gán vai (mốc 12 đợt 1): Học vụ toàn hệ thống, Vận hành theo trường.
  d('sysPeople', 'GET', '/sys/people', 'sys', 'school.create'),
  d('sysUserSet', 'PATCH', '/sys/users/:uid', 'sys', 'school.create'),
  d('sysInvite', 'POST', '/sys/invites', 'sys', 'school.create'),
  // Admin chi tiết (S4): trường có số đếm, tìm tài khoản, đặt lại mật khẩu, khóa, nhật ký hệ thống.
  d('sysSchools', 'GET', '/sys/schools', 'sys', 'school.create'),
  d('sysSchoolNew', 'POST', '/sys/schools', 'sys', 'school.create'),
  d('sysSchoolPatch', 'PATCH', '/sys/schools/:sid', 'sys', 'school.create'),
  // Hộp chi tiết trường: người Vận hành (có sẵn), giao / gỡ, hủy lời mời chờ.
  d('sysSchoolOps', 'GET', '/sys/schools/:sid/ops', 'sys', 'school.create'),
  d('sysSchoolOpsAdd', 'POST', '/sys/schools/:sid/ops', 'sys', 'school.create'),
  d('sysSchoolOpsRemove', 'DELETE', '/sys/schools/:sid/ops/:uid', 'sys', 'school.create'),
  d('sysSchoolInviteCancel', 'DELETE', '/sys/schools/:sid/invites/:iid', 'sys', 'school.create'),
  d('sysUsers', 'GET', '/sys/users', 'sys', 'school.create'),
  d('sysUserCreate', 'POST', '/sys/users', 'sys', 'school.create'),
  d('sysUserTemp', 'POST', '/sys/users/:uid/temp-password', 'sys', 'school.create'),
  // Hồ sơ tài khoản (0.12.171): `:uid` là mã tài khoản hoặc `me`; mình xem / sửa hồ sơ mình, Admin xem / sửa mọi người.
  d('avatarsGet', 'GET', '/avatars', 'user'),
  d('profileGet', 'GET', '/profile/:uid', 'user'),
  d('profileSet', 'PATCH', '/profile/:uid', 'user'),
  d('sysUserLock', 'POST', '/sys/users/:uid/lock', 'sys', 'school.create'),
  d('sysUserReset', 'POST', '/sys/users/:uid/reset', 'sys', 'school.create'),
  d('sysLogList', 'GET', '/sys/log', 'sys', 'school.create'),
  d('sysTrash', 'GET', '/sys/trash', 'sys', 'school.create'),
  d('sysAcross', 'GET', '/sys/across/:kind', 'sys', 'school.create'),
  // Cài đặt của hệ thống (SPEC §15): khóa dịch vụ.
  d('sysApiGet', 'GET', '/sys/settings/api', 'sys', 'school.create'),
  d('sysApiPut', 'PUT', '/sys/settings/api', 'sys', 'school.create'),
  d('sysApiDelete', 'DELETE', '/sys/settings/api', 'sys', 'school.create'),
  d('sysApiTest', 'POST', '/sys/settings/api/test', 'sys', 'school.create'),
  d('sysThemePut', 'PUT', '/sys/settings/theme', 'sys', 'school.create'),
  d('sysMapPut', 'PUT', '/sys/settings/map', 'sys', 'school.create'),
  // Tiêu chí soạn bài đọc (SPEC §11.7): chỉ Admin.
  d('sysReadingGet', 'GET', '/sys/settings/reading', 'sys', 'school.create'),
  d('sysReadingPut', 'PUT', '/sys/settings/reading', 'sys', 'school.create'),
  d('sysReadingTry', 'POST', '/sys/settings/reading/try', 'sys', 'school.create'),

  d('school', 'GET', '/schools/:sid', 'school', 'school.read'),
  d('inviteCreate', 'POST', '/schools/:sid/invites', 'school', 'people.manage', true),
  d('invites', 'GET', '/schools/:sid/invites', 'school', 'people.manage'),
  d('members', 'GET', '/schools/:sid/members', 'school', 'people.manage'),
  d('memberRemove', 'DELETE', '/schools/:sid/members/:uid', 'school', 'people.manage'),
  // Bản 3.2 đợt 1 (D10): Vận hành tạo, sửa, ngừng, xóa giáo viên (xóa bị từ chối khi đã có buổi dạy).
  d('teacherCreate', 'POST', '/schools/:sid/teachers', 'school', 'people.manage'),
  d('teacherUpdate', 'PATCH', '/schools/:sid/teachers/:uid', 'school', 'people.manage'),
  d('teacherStop', 'POST', '/schools/:sid/teachers/:uid/stop', 'school', 'people.manage'),
  d('teacherDelete', 'DELETE', '/schools/:sid/teachers/:uid', 'school', 'people.manage'),
  d('grades', 'GET', '/schools/:sid/grades', 'school', 'school.read'),
  d('gradeCreate', 'POST', '/schools/:sid/grades', 'school', 'class.manage'),
  d('gradeUpdate', 'PATCH', '/schools/:sid/grades/:gid', 'school', 'class.manage'),
  d('gradeDelete', 'DELETE', '/schools/:sid/grades/:gid', 'school', 'class.manage'),
  d('classes', 'GET', '/schools/:sid/classes', 'school', 'class.viewAll'),
  d('classCreate', 'POST', '/schools/:sid/classes', 'school', 'class.manage'),
  d('classUpdate', 'PATCH', '/schools/:sid/classes/:cid', 'school', 'class.manage'),
  d('classDelete', 'DELETE', '/schools/:sid/classes/:cid', 'school', 'class.manage'),
  // Mốc 12 đợt 4: chủ nhiệm (đúng 1 người), nhánh giáo trình, lưu trữ lớp.
  d('classHomeroom', 'PUT', '/schools/:sid/classes/:cid/homeroom', 'school', 'class.manage'),
  d('classCurricula', 'PUT', '/schools/:sid/classes/:cid/curricula', 'school', 'class.manage'),
  d('classArchive', 'POST', '/schools/:sid/classes/:cid/archive', 'school', 'class.manage'),
  d('students', 'GET', '/schools/:sid/classes/:cid/students', 'school', 'students.read'),
  d('studentsAdd', 'POST', '/schools/:sid/classes/:cid/students', 'school', 'people.manage'),
  // Hồ sơ học sinh theo trường (mốc 12 đợt 4): một hồ sơ, nhiều lớp (`student_classes`).
  d('schoolStudents', 'GET', '/schools/:sid/students', 'school', 'people.manage'),
  d('studentImport', 'POST', '/schools/:sid/students/import', 'school', 'people.manage'),
  d('studentGet', 'GET', '/schools/:sid/students/:stid', 'school', 'students.read'),
  // 0.13.15: xóa là chuyển vào Thùng rác của trường (khôi phục trong 30 ngày).
  d('studentDelete', 'DELETE', '/schools/:sid/students/:stid', 'school', 'people.manage'),
  d('trashList', 'GET', '/schools/:sid/trash', 'school', 'people.manage'),
  d('trashRestore', 'POST', '/schools/:sid/trash/:tid/restore', 'school', 'people.manage'),
  d('trashPurge', 'DELETE', '/schools/:sid/trash/:tid', 'school', 'people.manage'),
  d('studentMove', 'POST', '/schools/:sid/students/:stid/move', 'school', 'class.manage'),
  d('studentEnroll', 'POST', '/schools/:sid/students/:stid/classes', 'school', 'class.manage'),
  d('studentUpdate', 'PATCH', '/schools/:sid/students/:stid', 'school', 'people.manage'),
  // Bản 3.2 đợt 4 (D3): xếp lớp có ngày hiệu lực ở mục Học sinh; không có đường xóa học sinh.
  d('enrollMany', 'POST', '/schools/:sid/enroll', 'school', 'class.manage'),
  d('enrollStatus', 'POST', '/schools/:sid/enroll/status', 'school', 'class.manage'),
  d('transferCreate', 'POST', '/schools/:sid/classes/:cid/transfers', 'school', 'students.read'),
  d('transfers', 'GET', '/schools/:sid/transfers', 'school', 'class.viewAll'),
  d('transferDecide', 'POST', '/schools/:sid/transfers/:tid', 'school', 'class.manage'),
  d('studentHistory', 'GET', '/schools/:sid/students/:stid/history', 'school', 'students.read'),
  // Lịch lớp, buổi theo kế hoạch, dạy thay (mốc 12 đợt 5). Buổi nằm dưới lớp để kiểm quyền theo lớp; giáo
  // viên dạy thay chỉ với buổi mình được phân (kiểm thêm trong `sessions.ts`).
  d('classSchedules', 'GET', '/schools/:sid/classes/:cid/schedules', 'school', 'class.log'),
  d('classSchedulesPut', 'PUT', '/schools/:sid/classes/:cid/schedules', 'school', 'class.manage'),
  d('scheduleImport', 'POST', '/schools/:sid/schedules/import', 'school', 'class.manage'),
  d('schoolWeek', 'GET', '/schools/:sid/week', 'school', 'class.viewAll'),
  d('classSessions', 'GET', '/schools/:sid/classes/:cid/sessions', 'school', 'class.log'),
  d(
    'sessionPatch',
    'PATCH',
    '/schools/:sid/classes/:cid/sessions/:seid',
    'school',
    'session.teach',
  ),
  d(
    'sessionStart',
    'POST',
    '/schools/:sid/classes/:cid/sessions/:seid/start',
    'school',
    'session.teach',
  ),
  d(
    'sessionEnd',
    'POST',
    '/schools/:sid/classes/:cid/sessions/:seid/end',
    'school',
    'session.teach',
  ),
  // S0 (SPEC 3.1): ghi sổ bù buổi đã qua giờ mà chưa bắt đầu: `planned` → `done`, cờ ghi bù.
  d(
    'sessionLate',
    'POST',
    '/schools/:sid/classes/:cid/sessions/:seid/late',
    'school',
    'session.teach',
  ),
  d(
    'sessionCancel',
    'POST',
    '/schools/:sid/classes/:cid/sessions/:seid/cancel',
    'school',
    'class.manage',
  ),
  d(
    'sessionSubstitute',
    'PUT',
    '/schools/:sid/classes/:cid/sessions/:seid/substitute',
    'school',
    'class.manage',
  ),
  // Hành trình lớp, mục của buổi, ghi chú chuẩn bị, thanh buổi, sản phẩm học sinh (sửa UX S1a, S1c, S3).
  d('classJourney', 'GET', '/schools/:sid/classes/:cid/journey', 'school', 'class.log'),
  // "Cần biết trước khi dạy" của lớp (0.13.9: bỏ tiến độ / tick lesson).
  d('classBrief', 'GET', '/schools/:sid/classes/:cid/brief', 'school', 'class.log'),
  // Bản 3.2 đợt 7: nhận xét chung của buổi, Lưu nháp / Chốt buổi.
  d(
    'sessionSummary',
    'PUT',
    '/schools/:sid/classes/:cid/sessions/:seid/summary',
    'school',
    'session.teach',
  ),
  d(
    'sessionSummaryGet',
    'GET',
    '/schools/:sid/classes/:cid/sessions/:seid/summary',
    'school',
    'class.log',
  ),
  d(
    'sessionItemAdd',
    'POST',
    '/schools/:sid/classes/:cid/sessions/:seid/items',
    'school',
    'session.teach',
  ),
  d(
    'sessionItemsOrder',
    'PUT',
    '/schools/:sid/classes/:cid/sessions/:seid/items',
    'school',
    'session.teach',
  ),
  d(
    'sessionItemDelete',
    'DELETE',
    '/schools/:sid/classes/:cid/sessions/:seid/items/:itid',
    'school',
    'session.teach',
  ),
  d(
    'sessionLessonAdd',
    'POST',
    '/schools/:sid/classes/:cid/sessions/:seid/lesson-links',
    'school',
    'session.teach',
  ),
  d(
    'sessionLessonRemove',
    'DELETE',
    '/schools/:sid/classes/:cid/sessions/:seid/lesson-links/:cuid/:lid',
    'school',
    'session.teach',
  ),
  d(
    'sessionInfoRefs',
    'GET',
    '/schools/:sid/classes/:cid/sessions/:seid/info-refs',
    'school',
    'class.log',
  ),
  d(
    'sessionInfoRefsPut',
    'PUT',
    '/schools/:sid/classes/:cid/sessions/:seid/info-refs',
    'school',
    'session.teach',
  ),
  d(
    'sessionPrepGet',
    'GET',
    '/schools/:sid/classes/:cid/sessions/:seid/prep',
    'school',
    'class.log',
  ),
  d(
    'sessionPrepPut',
    'PUT',
    '/schools/:sid/classes/:cid/sessions/:seid/prep',
    'school',
    'session.teach',
  ),
  d(
    'sessionCurrent',
    'PUT',
    '/schools/:sid/classes/:cid/sessions/:seid/current',
    'school',
    'session.teach',
  ),
  d(
    'sessionJoined',
    'GET',
    '/schools/:sid/classes/:cid/sessions/:seid/joined',
    'school',
    'session.teach',
  ),
  d(
    'sessionWorks',
    'GET',
    '/schools/:sid/classes/:cid/sessions/:seid/works',
    'school',
    'class.log',
  ),
  d(
    'sessionWorksAdd',
    'POST',
    '/schools/:sid/classes/:cid/sessions/:seid/works',
    'school',
    'session.teach',
  ),
  d(
    'sessionWorkDelete',
    'DELETE',
    '/schools/:sid/classes/:cid/sessions/:seid/works/:wid',
    'school',
    'session.teach',
  ),
  // Vận hành theo người, theo ngày (S2a, S2b).
  d('schoolToday', 'GET', '/schools/:sid/today', 'school', 'class.viewAll'),
  d('noticeCreate', 'POST', '/schools/:sid/notices', 'school', 'class.manage'),
  d('noticeDone', 'POST', '/schools/:sid/notices/:nid/done', 'school', 'school.read'),
  d('teacherPage', 'GET', '/schools/:sid/teachers/:uid', 'school', 'class.viewAll'),
  d('subRange', 'POST', '/schools/:sid/substitutions/range', 'school', 'class.manage'),
  d('classReviewFill', 'POST', '/schools/:sid/classes/:cid/review-fill', 'school', 'class.manage'),
  d('studentsBulkMove', 'POST', '/schools/:sid/students/move', 'school', 'class.manage'),
  // Sổ lớp, hồ sơ học tập, tổng quan trường (phiên 47; dữ liệu mốc 14–15).
  d('classBook', 'GET', '/schools/:sid/classes/:cid/book', 'school', 'class.log'),
  d(
    'sessionRecords',
    'PUT',
    '/schools/:sid/classes/:cid/sessions/:seid/records',
    'school',
    'session.teach',
  ),
  d('studentRecord', 'GET', '/schools/:sid/students/:stid/record', 'school', 'students.data'),
  d('studentNoteAdd', 'POST', '/schools/:sid/students/:stid/notes', 'school', 'student.note'),
  d('schoolOverview', 'GET', '/schools/:sid/overview', 'school', 'class.viewAll'),
  d('myClasses', 'GET', '/schools/:sid/my-classes', 'school', 'school.read'),
  d('liveGet', 'GET', '/schools/:sid/classes/:cid/live', 'school', 'session.teach'),
  d('liveOpen', 'POST', '/schools/:sid/classes/:cid/live', 'school', 'session.teach'),
  d('liveEnd', 'POST', '/schools/:sid/classes/:cid/live/end', 'school', 'session.teach'),

  // Thư viện chung và "Của tôi" (mốc 12 đợt 2, KIEN-TRUC 12.1): ở `sys`, đi theo tài khoản. Chủ mục, Học vụ
  // kiểm thêm trong hàm xử lý (`library.ts`).
  d('libMine', 'GET', '/lib/mine', 'lib', 'library.read'),
  d('libTrash', 'GET', '/lib/trash', 'lib', 'library.read'),
  d('libCourseGet', 'GET', '/lib/courses/:crid', 'lib', 'library.read'),
  d('libCoursePut', 'PUT', '/lib/courses/:crid', 'lib', 'course.author'),
  d('libCourseDelete', 'DELETE', '/lib/courses/:crid', 'lib', 'course.author'),
  d('libTrashMove', 'POST', '/lib/courses/:crid/trash', 'lib', 'course.author'),
  d('libRestore', 'POST', '/lib/courses/:crid/restore', 'lib', 'course.author'),
  d('libPack', 'POST', '/lib/courses/:crid/packs', 'lib', 'course.author'),
  d('libLock', 'POST', '/lib/courses/:crid/lock', 'lib', 'course.author'),
  d('libUnlock', 'POST', '/lib/courses/:crid/unlock', 'lib', 'course.author'),
  d('libNewRev', 'POST', '/lib/courses/:crid/new-rev', 'lib', 'course.author'),
  d('libSubmit', 'POST', '/lib/items/:iid/submit', 'lib', 'course.author'),
  d('libWithdraw', 'POST', '/lib/items/:iid/withdraw', 'lib', 'course.author'),
  d('libReview', 'POST', '/lib/items/:iid/review', 'lib', 'library.manage'),
  d('libQueue', 'GET', '/lib/queue', 'lib', 'library.manage'),
  // Kiểm duyệt và tài nguyên Hệ thống (`libReview.ts`).
  d('libAccept', 'POST', '/lib/review/accept', 'lib', 'library.manage'),
  d('libReject', 'POST', '/lib/items/:iid/reject', 'lib', 'library.manage'),
  d('libUnreject', 'DELETE', '/lib/items/:iid/reject', 'lib', 'library.manage'),
  d('libSystemMark', 'POST', '/lib/items/:iid/system', 'lib', 'library.manage'),
  d('libSystemCopy', 'POST', '/lib/items/:iid/system-copy', 'lib', 'library.manage'),
  d('libRelease', 'POST', '/lib/items/:iid/release', 'lib', 'library.manage'),
  d('libSystemApply', 'POST', '/lib/items/:iid/apply', 'lib', 'library.manage'),
  d('libLibrary', 'GET', '/lib/library', 'lib', 'library.read'),
  // S1b: thông tin mô tả (Học vụ), nơi đang dùng mục (trước khi gỡ).
  // Chủ mục kiểm trong hàm xử lý; Học vụ / Admin sửa mọi mục.
  d('libItemInfo', 'PATCH', '/lib/items/:iid/info', 'lib', 'library.read'),
  // Bản 3.2 D1: Học vụ đổi chế độ hiển thị (Riêng tư / Theo giáo trình / Công khai).
  d('libVisibility', 'PATCH', '/lib/items/:iid/visibility', 'lib', 'library.manage'),
  d('libUsage', 'GET', '/lib/items/:iid/usage', 'lib', 'library.read'),
  d('libAsset', 'GET', '/lib/assets/:hash', 'lib', 'library.read'),
  d('libBlobCheck', 'POST', '/lib/blobs/check', 'lib', 'course.author'),
  d('libBlobPut', 'PUT', '/lib/blobs/:hash', 'lib', 'course.author', false, true),
  d('libItemCreate', 'POST', '/lib/items', 'lib', 'course.author'),
  d('libItemGet', 'GET', '/lib/items/:iid', 'lib', 'library.read'),
  // Chủ mục kiểm trong hàm xử lý (giáo viên; Học vụ / Admin với mục mình tải lên).
  d('libItemPatch', 'PATCH', '/lib/items/:iid', 'lib', 'library.read'),
  d('libItemDelete', 'DELETE', '/lib/items/:iid', 'lib', 'library.read'),
  d('libItemRestore', 'POST', '/lib/items/:iid/restore', 'lib', 'library.read'),
  d('libItemPurge', 'DELETE', '/lib/items/:iid/purge', 'lib', 'library.read'),
  d('libItemCopy', 'POST', '/lib/items/:iid/copy', 'lib', 'library.read'),
  // Khóa (chia sẻ), tag, set cha con (`libShare.ts`).
  d('libShare', 'POST', '/lib/items/:iid/share', 'lib', 'library.read'),
  d('libTagList', 'GET', '/lib/tags', 'lib', 'library.read'),
  d('libTags', 'PUT', '/lib/items/:iid/tags', 'lib', 'library.read'),
  d('libSetGet', 'GET', '/lib/items/:iid/set', 'lib', 'library.read'),
  d('libSetPut', 'PUT', '/lib/items/:iid/set', 'lib', 'library.read'),
  d('libParentPut', 'PUT', '/lib/items/:iid/parent', 'lib', 'library.read'),
  // Thư mục (`libFolders.ts`; chủ thư mục kiểm trong hàm xử lý).
  d('libFolderList', 'GET', '/lib/folders', 'lib', 'library.read'),
  d('libFolderCreate', 'POST', '/lib/folders', 'lib', 'library.read'),
  d('libFolderMove', 'POST', '/lib/folders/move-items', 'lib', 'library.read'),
  d('libFolderPatch', 'PATCH', '/lib/folders/:fid', 'lib', 'library.read'),
  d('libFolderDelete', 'DELETE', '/lib/folders/:fid', 'lib', 'library.read'),
  d('libItemFile', 'GET', '/lib/items/:iid/file', 'lib', 'library.read'),
  // Audio tương tác (SPEC §11.7; `audio.ts`). Quyền sửa kiểm trong hàm xử lý như sửa tệp của mục.
  d('libAudioGet', 'GET', '/lib/items/:iid/interactive', 'lib', 'library.read'),
  d('libAudioPut', 'PUT', '/lib/items/:iid/interactive', 'lib', 'library.read'),
  d('libAudioImage', 'GET', '/lib/items/:iid/image', 'lib', 'library.read'),
  // Bản đang sửa (SPEC §11.8; `libDraft.ts`). Chỉ người sửa được mục.
  d('libDraftGet', 'GET', '/lib/items/:iid/draft', 'lib', 'library.read'),
  d('libDraftPut', 'PUT', '/lib/items/:iid/draft', 'lib', 'library.read'),
  d('libDraftApply', 'POST', '/lib/items/:iid/draft/apply', 'lib', 'library.read'),
  d('libDraftDrop', 'DELETE', '/lib/items/:iid/draft', 'lib', 'library.read'),
  d('libAudioScript', 'POST', '/lib/items/:iid/script', 'lib', 'library.read'),
  d('libTranscribe', 'POST', '/lib/items/:iid/transcribe', 'lib', 'library.read', false, true),
  d('libAudioSuggest', 'POST', '/lib/items/:iid/quiz-suggest', 'lib', 'library.read'),
  // Tạo âm cho mục PDF, Hình ảnh, Map tour; gợi ý câu hỏi của icon Quiz, của điểm tham quan.
  d('libItemSpeech', 'POST', '/lib/items/:iid/speech', 'lib', 'library.read'),
  d('libImageSuggest', 'POST', '/lib/items/:iid/image-quiz', 'lib', 'library.read'),
  d('libMapSuggest', 'POST', '/lib/items/:iid/map-quiz', 'lib', 'library.read'),
  // Reading tương tác (SPEC §11.7; `reading.ts`). Phần tương tác đọc, lưu ở `/interactive` như Audio.
  d('libReadingFile', 'GET', '/lib/items/:iid/part/:hash', 'lib', 'library.read'),
  d('libReadingSpeech', 'POST', '/lib/items/:iid/reading/speech', 'lib', 'library.read'),
  d('libReadingTimes', 'POST', '/lib/items/:iid/reading/times', 'lib', 'library.read'),
  d('libReadingLevel', 'POST', '/lib/items/:iid/reading/level', 'lib', 'library.read'),
  d('libReadingFetch', 'POST', '/lib/items/:iid/reading/fetch', 'lib', 'library.read'),
  d('libReadingMedia', 'POST', '/lib/items/:iid/reading/media', 'lib', 'library.read'),
  d('libReadingPdf', 'POST', '/lib/items/:iid/reading/pdf', 'lib', 'library.read', false, true),
  d('libReadingPunctuate', 'POST', '/lib/items/:iid/reading/punctuate', 'lib', 'library.read'),
  d('libReadingCompose', 'POST', '/lib/items/:iid/reading/compose', 'lib', 'library.read'),
  d('libReadingCheck', 'POST', '/lib/items/:iid/reading/check', 'lib', 'library.read'),
  d('libReadingGrades', 'GET', '/lib/items/:iid/reading/grade', 'lib', 'library.read'),
  d('libReadingGrade', 'POST', '/lib/items/:iid/reading/grade', 'lib', 'library.read'),
  d('libReadingRewrite', 'POST', '/lib/items/:iid/reading/rewrite', 'lib', 'library.read'),
  // Tên thể loại và bảng độ dài đang dùng (giáo viên xem, không sửa).
  d('readingCriteria', 'GET', '/lib/reading/criteria', 'lib', 'library.read'),
  d('libReadingVocab', 'POST', '/lib/items/:iid/reading/vocab', 'lib', 'library.read'),
  d('libReadingImage', 'POST', '/lib/items/:iid/reading/image', 'lib', 'library.read'),
  d('libReadingQuiz', 'POST', '/lib/items/:iid/reading/quiz', 'lib', 'library.read'),
  // Trình soạn bài app: tạo script, Tạo âm qua máy chủ (SPEC §12.4; `aiService.ts`).
  d('aiTranscribe', 'POST', '/ai/transcribe', 'lib', 'course.author', false, true),
  d('aiSpeech', 'POST', '/ai/speech', 'lib', 'course.author'),
  d('storylineFile', 'GET', '/sl/:slid/:tok/*file', 'token'),
  // Mẫu của tôi, Take note theo tài khoản (B1).
  d('myTemplates', 'GET', '/me/templates', 'lib', 'note.own'),
  d('myTemplatePut', 'PUT', '/me/templates/:tid', 'lib', 'note.own'),
  d('myTemplateDelete', 'DELETE', '/me/templates/:tid', 'lib', 'note.own'),
  d('myNoteGet', 'GET', '/me/notes/:crid', 'lib', 'note.own'),
  d('myNotePut', 'PUT', '/me/notes/:crid', 'lib', 'note.own'),
  // Cây giáo trình chung (đợt 3): Học vụ sửa; mọi người lớn đã đăng nhập xem.
  // S2b: giáo trình đang chạy, lời báo của Vận hành (trang đầu Học vụ).
  d('libRunning', 'GET', '/lib/running', 'lib', 'library.manage'),
  d('libNoticeDone', 'POST', '/lib/notices/:sid/:nid/done', 'lib', 'library.manage'),
  d('curricula', 'GET', '/curricula', 'lib', 'library.read'),
  d('curriculumCreate', 'POST', '/curricula', 'lib', 'curriculum.edit'),
  d('curriculumPut', 'PUT', '/curricula/:cuid', 'lib', 'curriculum.edit'),
  d('curriculumDelete', 'DELETE', '/curricula/:cuid', 'lib', 'curriculum.edit'),
  // Bản 3.2 đợt 3: lớp đang dùng giáo trình (mọi trường; chỉ tên lớp, số buổi).
  d('curriculumClasses', 'GET', '/curricula/:cuid/classes', 'lib', 'library.manage'),
  d('curriculumUse', 'GET', '/curricula/:cuid/use', 'lib', 'curriculum.edit'),
  // "Của lớp" (SPEC §11.6): tệp, link riêng của lớp; giáo viên lớp (L, B) và Vận hành.
  d('classFiles', 'GET', '/schools/:sid/classes/:cid/files', 'school', 'class.log'),
  d('classFileAdd', 'POST', '/schools/:sid/classes/:cid/files', 'school', 'class.log'),
  d('classFileDelete', 'DELETE', '/schools/:sid/classes/:cid/files/:fid', 'school', 'class.log'),
  d('classFileRaw', 'GET', '/schools/:sid/classes/:cid/files/:fid/raw', 'school', 'class.log'),
  // Đồng ý (đợt 8, §20): quản trị trường ghi; giáo viên lớp xem có / không. Nhật ký truy cập (bảng 7.1).
  d('consents', 'GET', '/schools/:sid/classes/:cid/consents', 'school', 'consent.status'),
  d('consentRecord', 'POST', '/schools/:sid/consents', 'school', 'consent.record'),
  d('accessLog', 'GET', '/schools/:sid/access-log', 'school', 'accesslog.view'),

  // Vận hành (đợt 9, KIEN-TRUC 9.2, 9.3): quản trị hệ thống. Không trả dữ liệu học sinh (K4).
  d('opsBackup', 'POST', '/ops/backup', 'sys'),
  d('opsBackups', 'GET', '/ops/backups', 'sys'),
  d('opsRestore', 'POST', '/ops/schools/:sid/restore', 'sys'),
  d('opsMaintenance', 'POST', '/ops/schools/:sid/maintenance', 'sys'),
  // Chuyển dữ liệu mốc 11 (mốc 12 đợt 8, KIEN-TRUC 12.6): sao lưu rồi chép bài, giáo trình, mẫu, note lên
  // `sys`. Chạy lại không chép lần hai. Báo cáo chỉ có số dòng (K4).
  d('sysConvert', 'POST', '/sys/convert', 'sys'),
  d('sysConvertReport', 'GET', '/sys/convert', 'sys'),
  // Chuyển dữ liệu `0.12.21` lên bản 3.2 (mốc 12 bản 3.2 đợt 8, KIEN-TRUC 12.8): sao lưu lần đầu, giáo trình
  // dạng 3.2, kiểm cột mới; báo cáo số dòng trước / sau (K4).
  d('sysConvert32', 'POST', '/sys/convert32', 'sys'),
  d('sysConvert32Report', 'GET', '/sys/convert32', 'sys'),

  d('devSeed', 'POST', '/dev/seed', 'dev'),
  // Dữ liệu demo theo tình huống: GET = danh sách bước; POST { step } = xóa demo cũ rồi nạp tới bước đó.
  d('devDemoInfo', 'GET', '/dev/demo', 'dev'),
  d('devDemoRun', 'POST', '/dev/demo', 'dev'),
  d('devLockAge', 'POST', '/dev/course-lock-age', 'dev'),
  d('devCourseRaw', 'GET', '/dev/course-raw', 'dev'),
  d('devR2', 'GET', '/dev/r2', 'dev'),
  d('devR2Delete', 'POST', '/dev/r2-delete', 'dev'),
  d('devUser', 'GET', '/dev/user', 'dev'),
  d('devMigrations', 'GET', '/dev/migrations', 'dev'),
  d('devUnlock', 'POST', '/dev/unlock', 'dev'),
  d('devSessionShift', 'POST', '/dev/session-shift', 'dev'),
  d('devSchoolTables', 'GET', '/dev/school-tables', 'dev'),
  d('devAttendance', 'GET', '/dev/attendance', 'dev'),
  d('devSysTables', 'GET', '/dev/sys-tables', 'dev'),
  d('devSchoolSql', 'POST', '/dev/school-sql', 'dev'),
  d('devSysSql', 'POST', '/dev/sys-sql', 'dev'),
  d('devR2Put', 'POST', '/dev/r2-put', 'dev'),
];

/**
 * Đường ghi nhật ký truy cập khi làm xong (đợt 8; KIEN-TRUC 7.3: xem kết quả từng học sinh, xuất, xóa).
 * `param`: tham số đường là đối tượng bị tác động. Ghi đồng ý tự ghi nhật ký trong hàm xử lý (cần thêm
 * loại, số học sinh). Xem kết quả từng học sinh: chưa có đường (mốc 13), thêm vào đây khi có.
 */
export const LOGGED: Partial<Record<string, { kind: string; param: string }>> = {
  // Xem hồ sơ một học sinh (Vận hành: cả trường, ghi nhật ký; bảng 12.4 "Xem dữ liệu học sinh").
  studentGet: { kind: 'student', param: 'stid' },
  studentRecord: { kind: 'student', param: 'stid' },
  // Xóa.
  memberRemove: { kind: 'user', param: 'uid' },
  teacherDelete: { kind: 'user', param: 'uid' },
  gradeDelete: { kind: 'grade', param: 'gid' },
  classDelete: { kind: 'class', param: 'cid' },
  classFileDelete: { kind: 'classFile', param: 'fid' },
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
