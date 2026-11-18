// Lối vào màn thử ẩn (mốc 8 đợt 4; gỡ ở mốc 12 khi có `/day`, `/hoc`): #/thu/gv và #/thu/hs.
// Tải riêng (import động ở main.tsx): không kéo theo mã trình soạn (KIEN-TRUC mục 3).
import { useEffect, useState } from 'react';
import { ThuGv } from './ThuGv';
import { ThuHs } from './ThuHs';
import './thu.css';

const which = () => (/^#\/thu\/(gv|hs)/.exec(location.hash)?.[1] ?? null) as 'gv' | 'hs' | null;

export function ThuApp() {
  const [page, setPage] = useState(which);
  useEffect(() => {
    const on = () => setPage(which());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  if (page === 'gv') return <ThuGv />;
  if (page === 'hs') return <ThuHs />;
  return (
    <main className="thu">
      <h1 className="thu-title">Bản chạy thử máy chủ</h1>
      <div className="thu-card">
        <a href="#/thu/gv">Màn giáo viên</a>
        <a href="#/thu/hs">Màn học sinh</a>
      </div>
    </main>
  );
}
