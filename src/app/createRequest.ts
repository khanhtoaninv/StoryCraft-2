// Nút "+ Tạo" ở đầu thanh bên (SPEC §11.6, bản phác `chuan-ux/thanh-ben-tao-lich-thang.html`): bấm ở màn nào cũng
// mở hộp tạo của Thư viện. Màn khác thì chuyển sang Thư viện › Của tôi rồi mở; hộp tạo vẫn do màn Thư viện giữ.
const subs = new Set<() => void>();
let pending = false;

/** Xin mở hộp tạo; màn Thư viện đang mở thì mở ngay, chưa mở thì mở khi vào. */
export function requestCreate(): void {
  pending = true;
  subs.forEach((f) => f());
}
/** Lấy (và xóa) lời xin; true nếu có. */
export function takeCreate(): boolean {
  const p = pending;
  pending = false;
  return p;
}
export function onCreateRequest(f: () => void): () => void {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
}
