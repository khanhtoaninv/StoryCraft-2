// Hằng số dùng chung giữa máy chủ thử và màn thử (mốc 8 đợt 4). Không chứa tên hay PIN học sinh:
// màn thử của trình duyệt import tệp này, còn danh sách lớp giả chỉ nằm ở máy chủ (`roster.ts`).

export const THU_SCHOOL = 'truong_thu';
/** Bài dạy của buổi thử (dựng sẵn ở `src/thu/thuCourse.ts`). */
export const THU_COURSE = { id: 'thu_chon_mot', rev: 1 } as const;
/** Id giáo viên của bản thử. */
export const THU_TEACHER = 'gv_thu';
