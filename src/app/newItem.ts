// Bài vừa tạo (SPEC §11.8 "Vận hành: tạo mới, thêm vào buổi"): màn sửa chọn sẵn ô tên; tạo từ bộ chọn của buổi
// thì "Thoát" thêm bài vào buổi rồi về buổi. Nhớ trong phiên của thẻ.

/** Buổi đang chờ nhận bài vừa tạo. */
export interface SessionLink {
  /** Đường API của buổi. */
  base: string;
  /** Địa chỉ màn buổi. */
  back: string;
  /** Hai cấp đường dẫn của màn sửa: "Lớp 3A" › giờ của buổi. */
  klass: string;
  session: string;
}

const linkKey = (id: string) => `sc.new.session.${id}`;
const NAME_KEY = 'sc.new.name';

export function keepSessionLink(id: string, v: SessionLink) {
  try {
    sessionStorage.setItem(linkKey(id), JSON.stringify(v));
  } catch {
    /* không nhớ được: bài vẫn ở Của tôi, thêm vào buổi bằng tay */
  }
}

export function readSessionLink(id: string): SessionLink | null {
  try {
    return JSON.parse(sessionStorage.getItem(linkKey(id)) ?? 'null') as SessionLink | null;
  } catch {
    return null;
  }
}

export function dropSessionLink(id: string) {
  try {
    sessionStorage.removeItem(linkKey(id));
  } catch {
    /* không có gì để bỏ */
  }
}

/** Lần mở màn sửa kế tiếp của mục này chọn sẵn ô tên. */
export function selectNameNext(id: string) {
  try {
    sessionStorage.setItem(NAME_KEY, id);
  } catch {
    /* người dùng tự bấm vào ô tên */
  }
}

export function takeSelectName(id: string) {
  try {
    if (sessionStorage.getItem(NAME_KEY) !== id) return false;
    sessionStorage.removeItem(NAME_KEY);
    return true;
  } catch {
    return false;
  }
}
