// Chữ che của script (SPEC §12.4): `[chữ]` hoặc `[cụm nhiều từ]` được che khi hiển thị. Ngoặc rỗng hoặc thiếu
// một nửa là chữ thường. Dùng chung cho app và máy chủ (không gửi dấu ngoặc sang dịch vụ AI, giọng đọc).

/** Một cặp ngoặc có chữ bên trong, không lồng nhau. */
export const MARK = /\[([^[\]]*[^[\]\s][^[\]]*)\]/g;

export const hasMarks = (text: string) => text.search(MARK) >= 0;

/** Bỏ dấu ngoặc, giữ chữ bên trong. */
export const stripMarks = (text: string) => text.replace(MARK, '$1');
