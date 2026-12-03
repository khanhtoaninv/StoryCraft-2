import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist',
      'node_modules',
      'test-results',
      'playwright-report',
      '.wrangler',
      'server/src/gen',
    ],
  },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: { ...reactHooks.configs.recommended.rules },
  },
  {
    // Màn dạy (mốc 13a): trạng thái nằm ở `TeachModel`, một kho ngoài React được sửa trực tiếp rồi `emit()` (như bản phác);
    // thành phần chỉ đọc nó qua `useTeach` (useSyncExternalStore). Hai luật dưới coi đó là sửa props nên tắt riêng ở đây.
    files: ['src/teach/**/*.{ts,tsx}'],
    rules: { 'react-hooks/immutability': 'off', 'react-hooks/refs': 'off' },
  },
);
