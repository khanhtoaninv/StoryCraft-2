// Tạo script tự động và Tạo âm cần đăng nhập (khóa do Admin nhập, gọi qua máy chủ; SPEC §12.4). "Dùng trên máy"
// không có hai chức năng này, chỉ hiện lời nhắc.
import { useAccount } from './accountState';

export const useAiAvailable = () => useAccount().status === 'in';

export function AiLoginNote({ what }: { what: string }) {
  return (
    <p className="pn-note" data-testid="ai-login">
      <a href="#/dang-nhap">Đăng nhập</a> để {what}.
    </p>
  );
}
