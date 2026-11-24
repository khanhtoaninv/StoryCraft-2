// Thẻ đăng nhập chờ in (mốc 11 đợt 3). PIN chỉ có ở bộ nhớ của trang lúc vừa tạo / đặt lại, không lưu
// đâu cả (máy chủ chỉ giữ băm). Tải lại trang là mất: in lại thì đặt PIN mới.
export interface CardJob {
  /** Mã trường: QR trên thẻ chứa trường + mã học sinh (P6), không chứa PIN, không còn mã lớp. */
  schoolId: string;
  schoolName: string;
  /** Lớp in trên thẻ (trống khi in từ hồ sơ trường). */
  className: string;
  students: { id: string; name: string; pin: string }[];
}
let job: CardJob | null = null;
export const setCardJob = (j: CardJob) => {
  job = j;
};
export const getCardJob = () => job;
