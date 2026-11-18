// Lớp giả của bản chạy thử (mốc 8 đợt 4): 30 tên giả, mỗi em một PIN 4 số. Không có tên thật.
// Chỉ máy chủ thử dùng tên; sự kiện chỉ mang id học sinh (SU-KIEN-HOC-TAP mục 1.4).

export { THU_COURSE, THU_SCHOOL, THU_TEACHER } from './thuConst';
export const THU_CLASS = { id: 'lop_thu', name: 'Lớp thử 3A', code: '246810' } as const;

const pad = (n: number) => String(n).padStart(2, '0');

export interface ThuStudent {
  id: string;
  name: string;
  pin: string;
}

/** 30 học sinh giả: `hs01` … `hs30`, tên "Học sinh 01" …; PIN cố định để kiểm tự động. */
export const THU_STUDENTS: ThuStudent[] = Array.from({ length: 30 }, (_, i) => ({
  id: `hs${pad(i + 1)}`,
  name: `Học sinh ${pad(i + 1)}`,
  pin: String(1000 + (((i + 1) * 7919) % 9000)),
}));

/** Sai PIN quá số lần này thì khóa (KIEN-TRUC mục 6.2, tự quyết K3). */
export const PIN_MAX_FAIL = 5;
export const PIN_LOCK_MS = 60_000;

/**
 * `seq` của sự kiện phòng ghi thay học sinh (`net.disconnect`, `by: "server"`) bắt đầu sau số này: dải
 * riêng của phòng, không bao giờ trùng `seq` máy học sinh đã hoặc sẽ dùng, nên phòng ghi được bất cứ
 * lúc nào mà không nuốt sự kiện thật của máy (bỏ trùng theo `actor + seq`).
 */
export const ROOM_SEQ = 1_000_000_000;
