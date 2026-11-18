import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/plus-jakarta-sans/index.css';
import '@fontsource-variable/nunito/index.css';
import '@fontsource-variable/lexend/index.css';
import './ui/tokens.css';
import './ui/base.css';
import { App } from './app/App';

const root = createRoot(document.getElementById('root')!);
// Màn thử máy chủ (#/thu/…, mốc 8 đợt 4, gỡ ở mốc 12) tải mã riêng bằng import động.
if (location.hash.startsWith('#/thu')) {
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
