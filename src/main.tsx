import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter/index.css';
import '@fontsource-variable/nunito/index.css';
import '@fontsource-variable/lexend/index.css';
import './ui/tokens.css';
import './ui/base.css';
import { App } from './app/App';
import { initNav } from './app/navBack';

// Khóa dịch vụ từng lưu trong trình duyệt (trước SPEC 3.4) được xóa.
try {
  localStorage.removeItem('sc.stt');
} catch {
  /* trình duyệt chặn lưu */
}

initNav();

const root = createRoot(document.getElementById('root')!);
// Màn học sinh (#/hoc, mốc 11 đợt 4) và màn thử máy chủ (#/thu/…, mốc 8 đợt 4, gỡ ở mốc 12) tải mã
// riêng bằng import động: không kéo theo trình soạn (KIEN-TRUC 3).
if (/^#\/hoc(\?|$)/.test(location.hash)) {
  void import('./learn/LearnApp').then(({ LearnApp }) =>
    root.render(
      <StrictMode>
        <LearnApp />
      </StrictMode>,
    ),
  );
  // Chỉ `#/thu` và `#/thu/…`: `#/thu-vien/<id>` (Chi tiết tài nguyên) thuộc app chính (0.12.48).
} else if (/^#\/thu(\/|\?|$)/.test(location.hash)) {
  void import('./thu/ThuApp').then(({ ThuApp }) =>
    root.render(
      <StrictMode>
        <ThuApp />
      </StrictMode>,
    ),
  );
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
