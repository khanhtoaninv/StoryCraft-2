// Địa chỉ của Trang buổi (ngăn buổi ở trang lớp) và các tab của nó (0.13.9: năm tab Thông tin, Bài giảng, BTVN,
// Hoạt động, Live). `bao-cao` chỉ còn là địa chỉ: mở tab Hoạt động, cuộn tới phần Báo cáo.
export const SESSION_TABS = [
  'thong-tin',
  'bai-giang',
  'btvn',
  'hoat-dong',
  'bao-cao',
  'live',
] as const;
export type SessionTab = (typeof SESSION_TABS)[number];

export const sessionHash = (sid: string, cid: string, seid: string, tab?: SessionTab) =>
  `#/truong/${sid}/lop/${cid}?buoi=${seid}${tab ? `&tab=${tab}` : ''}`;
