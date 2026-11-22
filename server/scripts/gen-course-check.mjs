// Sinh bộ kiểm schema course cho Worker (mốc 11 đợt 5). Worker (workerd) không cho tạo mã lúc chạy nên
// Ajv không biên dịch schema ở máy chủ được; tệp này biên dịch sẵn thành `server/src/gen/courseCheck.js`.
// Chạy lại khi đổi `docs/schema/course.schema.json`: `npm run gen:server`. Kiểm `src/courseCheck.test.ts`
// báo đỏ nếu tệp sinh ra cũ hơn schema.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import standaloneMod from 'ajv/dist/standalone/index.js';

const root = new URL('../../', import.meta.url);
export const OUT = fileURLToPath(new URL('server/src/gen/courseCheck.js', root));

export function genCourseCheck() {
  const schema = JSON.parse(
    readFileSync(fileURLToPath(new URL('docs/schema/course.schema.json', root)), 'utf8'),
  );
  const ajv = new Ajv2020({ allErrors: true, strict: false, code: { source: true, esm: true } });
  const standalone = standaloneMod.default ?? standaloneMod;
  // Ajv vẫn chèn `require()` cho hàm phụ trợ dù đã chọn ESM: đổi thành `import` để Worker gói được.
  const helpers = [];
  const code = standalone(ajv, ajv.compile(schema)).replace(
    /require\("([^"]+)"\)\.default/g,
    (_, mod) => {
      const name = `helper${helpers.length}`;
      // Chép thẳng mã hàm phụ trợ (CommonJS nhỏ) vào tệp: không phụ thuộc cách gói CommonJS.
      const src = readFileSync(createRequire(import.meta.url).resolve(mod), 'utf8');
      helpers.push(
        `const ${name} = (() => { const exports = {}; const module = { exports };\n${src}\nreturn module.exports.default ?? exports.default; })();`,
      );
      return name;
    },
  );
  const body = code.replace(/^"use strict";/, '');
  return `// Tệp sinh tự động bởi server/scripts/gen-course-check.mjs. Không sửa tay.\n${helpers.join('\n')}\n${body}\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(OUT, genCourseCheck());
  console.log(`Đã ghi ${OUT}`);
}
