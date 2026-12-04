// Địa chỉ của Trang buổi (ngăn buổi ở trang lớp) và năm tab của nó.
export const SESSION_TABS = ['thong-tin', 'bai-giang', 'btvn', 'hoat-dong', 'bao-cao'] as const;
export type SessionTab = (typeof SESSION_TABS)[number];

export const sessionHash = (sid: string, cid: string, seid: string, tab?: SessionTab) =>
  `#/truong/${sid}/lop/${cid}?buoi=${seid}${tab ? `&tab=${tab}` : ''}`;
