import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/plus-jakarta-sans/index.css';
import '@fontsource-variable/nunito/index.css';
import '@fontsource-variable/lexend/index.css';
import './ui/tokens.css';
import './ui/base.css';
import { App } from './app/App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
