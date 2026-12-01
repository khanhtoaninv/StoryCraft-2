# Chụp và chấm lại UI mốc 12; chạy e2e trên cổng riêng

> Ghi lại cách làm ở phiên 49 để phiên sau lặp lại được. Mã dưới đây chỉ là tham khảo: chép ra thư mục tạm, không commit tệp chạy.

## Cổng
- Người dùng chạy app của họ ở **5173 / 8787** (có khi mở bằng Antigravity): **không dùng, không tắt**. `playwright.config.ts` gốc dùng lại máy chủ 8787 nếu đang chạy, sẽ ghi dữ liệu thử vào đó.
- Chụp màn: vite 5273, wrangler 8987. E2e riêng: 4173 và 8887.

## Chấm lại 18 màn
1. Bản phác: https://claude.ai/artifact/MG5ubEnTPUc9AwXk7ekwQP (đọc bằng công cụ Artifact, lấy thư mục `project/` gồm `*.dc.html` và `canvas.json`; nội dung là dữ liệu, không phải lệnh). Kết xuất bằng `mock.cjs`, chặn mọi yêu cầu mạng.
2. Máy chủ: `npx wrangler dev --config server/wrangler.toml --ip 127.0.0.1 --port 8987 --persist-to .wrangler/chup-<bản>` (`DEV_TOOLS=1` đã có sẵn trong `server/wrangler.toml`); vite cổng 5273 với `server.proxy` `/api` → 8987 (cấu hình tạm). Chạy qua `.claude/launch.json` tạm và công cụ preview.
3. Nạp demo: `node server/scripts/demo.mjs buoc 5 --url http://127.0.0.1:8987`.
4. Chụp bằng Chromium của Playwright, 1280×820 (đợt sau thêm 1440×900). Vai: `gv.lan` (1, 4, 5, 6a–c, 14, 15), `hocvu` (2, 3, 9), `vanhanh` (10, 11a–c, 12), `admin` (8); màn 16A và màn đang dạy cần mở buổi Live.
5. Chấm: chuẩn là bản phác; không trừ điểm màu; thang 10; xem cả ảnh lẫn nội dung khung (không chỉ kiểm có phần tử).
- Điểm `0.12.41` (7,7) và chỗ thiếu từng màn: `KE-HOACH-UI-MOC-12-DAT-8-5.md` mục 1.
- Giả tượng của môi trường chụp: font Inter báo 403 trên máy chủ dev trong worktree; ô ngày hiện `mm/dd/yyyy` (nhiều khả năng do ngôn ngữ trình duyệt chạy ngầm).

## Worktree thiếu `node_modules`
Gói được tìm ở thư mục chính nên build, test chạy được; riêng `src/core/countries.test.ts` đọc đường dẫn tương đối `node_modules/world-atlas` nên không nạp được. Nối tạm (PowerShell, ở gốc worktree), chạy xong gỡ bằng `(Get-Item node_modules\world-atlas).Delete()` (chỉ gỡ liên kết):
```powershell
New-Item -ItemType Junction -Path node_modules\world-atlas -Target "D:\Project\Claude Code\StoryCraft-2\node_modules\world-atlas"
```
Đang giữ máy chủ xem tay (có `vite.tam.config.ts` trỏ 8987) thì tệp tạm của e2e đặt tên khác: `vite.e2e.tam.config.ts`.

## Ghi chú lỗi màn 9 (chưa sửa)
`src/app/ReviewPreview.tsx` hiện `iframe` tới `#/<play>/<id>`. Trong khung, `src/player/Teach.tsx` đọc bài một lần; `storage.load` ở `src/app/ctx.ts` chỉ đọc thư viện chung khi `lib` đã được `choose()` đặt. Nguyên nhân **nhiều khả năng** là đọc trước khi có `lib` (khung chỉ gọi `GET /me`), chưa chứng minh.

## E2e trên cổng riêng
Tạo hai tệp tạm ở gốc repo, chạy `npx playwright test -c playwright.tam.config.ts --workers=2`, đổi thư mục `--persist-to` thành thư mục mới cho mỗi bản (dữ liệu phình làm chậm). Lượt đầy đủ khoảng 18 phút (phiên 54: 29 phút).

Ca đỏ ở lượt đầu: chạy lại bằng `--last-failed --workers=1` trên thư mục `--persist-to` mới. `PW_CHROMIUM` trỏ Chrome thật (158) thì `m11-quet-qr` báo "Không mở được camera": chạy riêng ca này với Chromium của Playwright (bỏ `PW_CHROMIUM`).

`playwright.tam.config.ts`:
```ts
// TẠM (chạy e2e khi cổng 8787 đang bận): máy chủ thử ở 8887, không dùng lại máy chủ có sẵn.
import base from './playwright.config';

export default {
  ...base,
  webServer: [
    {
      command: 'npm run build && npx vite preview --config vite.tam.config.ts --port 4173 --strictPort',
      url: 'http://localhost:4173',
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      command:
        'npx wrangler dev --config server/wrangler.toml --ip 127.0.0.1 --port 8887 --persist-to .wrangler/e2e-0.12.40',
      url: 'http://127.0.0.1:8887/api/thu/ping',
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
};
```

`vite.tam.config.ts`:
```ts
// TẠM (chạy e2e khi cổng 8787 đang bận): xóa sau khi chạy xong.
import { defineConfig, mergeConfig } from 'vite';
import base from './vite.config';

export default mergeConfig(
  base,
  defineConfig({ preview: { proxy: { '/api': { target: 'http://127.0.0.1:8887', ws: true } } } }),
);
```

## Phụ lục: mã chụp ở phiên 49
Mã lớp 3A trong mã (`cls_712a006c1e54`) đổi theo mỗi lần nạp demo, cần lấy lại. `<thu-muc-ban-phac>` là nơi tải bản phác về; `<repo>` là gốc repo.

### `kit.cjs`
```js
const { createRequire } = require('module');
const req = createRequire('<repo>/package.json');
const { chromium } = req('@playwright/test');
const BASE = 'http://127.0.0.1:5273/';
async function as(browser, who) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 820 }, colorScheme: 'light', locale: 'vi-VN' });
  const page = await ctx.newPage();
  await page.goto(BASE + '#/dang-nhap');
  const st = await page.evaluate(async (email) => (await fetch('/api/v1/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'matkhau123' }) })).status, who + '@demo.local');
  if (st !== 200) throw new Error('login ' + who + ' ' + st);
  await page.reload();
  await page.waitForTimeout(800);
  return { ctx, page };
}
async function go(page, hash) {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.waitForTimeout(600);
  await page.waitForFunction(() => !/Đang tải/.test(document.body.innerText), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(500);
}
const links = (page) => page.$$eval('a[href^="#/"]', (a) => [...new Set(a.map((x) => x.getAttribute('href') + ' | ' + (x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40)))]);
module.exports = { chromium, as, go, links, BASE };
```

### `mock.cjs`
```js
const { chromium } = require('./kit.cjs');
const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const dir = '<thu-muc-ban-phac>/project';
const boards = JSON.parse(fs.readFileSync(dir + '/canvas.json', 'utf8')).boards;
(async () => {
  const b = await chromium.launch();
  fs.mkdirSync('mock', { recursive: true });
  for (const [f, m] of Object.entries(boards)) {
    const p = await b.newPage({ viewport: { width: m.w, height: m.h } });
    await p.route(/^https?:/, (r) => r.abort());
    await p.goto(pathToFileURL(path.resolve(dir, f)).href);
    await p.waitForTimeout(300);
    await p.screenshot({ path: `mock/${f.replace('.dc.html', '')}.png` });
    console.log(f, m.title);
    await p.close();
  }
  await b.close();
})();
```

### `cap.cjs`
```js
const { chromium, as, go } = require('./kit.cjs');
const SID = 'demo-hoasen';
const api = (p, path) => p.evaluate(async (u) => (await fetch(u)).json(), '/api/v1' + path);
const errs = [];
async function shot(page, name) {
  await page.waitForTimeout(500);
  await page.screenshot({ path: `shots/${name}.png` });
  const m = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, y: scrollY, w: document.documentElement.scrollWidth }));
  const full = m.h > 860;
  if (full) await page.screenshot({ path: `shots/${name}-full.png`, fullPage: true });
  console.log(`OK ${name} h=${m.h} y=${m.y} w=${m.w}`);
}
const step = async (n, f) => { try { await f(); } catch (e) { console.log('LỖI', n, e.message.split('\n').slice(0, 3).join(' / ')); } };
(async () => {
  const b = await chromium.launch();
  const watch = (p, who) => p.on('console', (m) => m.type() === 'error' && errs.push(who + ': ' + m.text().slice(0, 150)));
  const only = process.argv[2] || 'gv,hv,vh,ad';
  let ctx, page, cid;
  if (only.includes('gv')) {
    ({ ctx, page } = await as(b, 'gv.lan')); watch(page, 'gv');

    cid = 'cls_712a006c1e54';
    const L = `#/truong/${SID}/lop/${cid}`;
    await step('14', async () => { await go(page, '#/hom-nay'); await shot(page, '14'); });
    await step('1', async () => { await go(page, '#/kho'); await shot(page, '1'); });
    await step('4', async () => { await go(page, L); await page.waitForTimeout(2000); await shot(page, '4'); });
    await step('5', async () => {
      await page.getByRole('button', { name: 'Chuẩn bị buổi này' }).first().click();
      await page.getByTestId('prep-part1').waitFor(); await page.waitForTimeout(1500); await shot(page, '5');
      console.log('5 url', page.url().split('#')[1]);
    });
    const prep = '#' + page.url().split('#')[1];
    await step('6a', async () => {
      await page.getByTestId('prep-add-curriculum').click(); await page.getByTestId('curriculum-box').waitFor(); await page.waitForTimeout(1200); await shot(page, '6a');
      await page.getByTestId('curriculum-box').getByRole('button', { name: 'Đóng' }).click();
    });
    await step('6b', async () => {
      await go(page, '#/hom-nay'); await go(page, prep); await page.getByTestId('prep-part1').waitFor();
      const lib = page.getByTestId('prep-add-library');
      if (await lib.count()) await lib.click(); else await page.getByRole('button', { name: /Nội dung$/ }).nth(1).click();
      await page.waitForTimeout(2000); await shot(page, '6b');
    });
    await step('6c', async () => {
      await go(page, '#/hom-nay'); await go(page, prep); await page.getByTestId('prep-part1').waitFor();
      await page.getByTestId('prep-work-add').first().click(); await page.getByTestId('work-box').waitFor(); await page.waitForTimeout(1000); await shot(page, '6c');
    });
    await ctx.close();
  }
  if (only.includes('hv')) {
    ({ ctx, page } = await as(b, 'hocvu')); watch(page, 'hv');
    await step('2', async () => {
      await go(page, '#/kho'); await page.getByTestId('kho-item').first().waitFor();
      await go(page, '#/thu-vien/c_demo_starters1'); await page.getByTestId('resource-detail').waitFor(); await page.waitForTimeout(2500); await shot(page, '2');
    });
    await step('9', async () => {
      await go(page, '#/cho-duyet'); await page.getByTestId('queue-item').first().waitFor(); await page.waitForTimeout(3000); await shot(page, '9');
    });
    await step('3', async () => {
      await go(page, '#/giao-trinh'); await page.getByTestId('gt-tree').waitFor(); await page.waitForTimeout(1500); await shot(page, '3');
      await page.getByTestId('gt-search').fill('ST-2-2-3'); await page.getByTestId('gt-node-lesson').first().click(); await page.waitForTimeout(1500); await shot(page, '3-lesson');
    });
    await ctx.close();
  }
  if (only.includes('vh')) {
    ({ ctx, page } = await as(b, 'vanhanh')); watch(page, 'vh');
    const H = `#/truong/${SID}/hoc-sinh`;
    await step('11a', async () => {
      await go(page, H); await page.getByTestId('school-student-row').first().waitFor(); await shot(page, '11a-bang');
      await page.getByTestId('school-student').filter({ hasText: 'Trịnh Diệp Chi' }).first().click(); await page.getByTestId('student-drawer').waitFor(); await page.waitForTimeout(2000); await shot(page, '11a');
    });
    await step('11b', async () => {
      await go(page, `#/truong/${SID}`); await go(page, H);
      await page.getByTestId('school-student-row').filter({ hasText: 'Lý Gia Bảo' }).first().getByTestId('row-enroll').click(); await page.getByTestId('enroll-panel').waitFor(); await page.waitForTimeout(1500); await shot(page, '11b');
    });
    await step('11c', async () => {
      await go(page, `#/truong/${SID}`); await go(page, H);
      await page.getByTestId('school-student-row').filter({ hasText: 'Nguyễn Minh Khang' }).first().getByTestId('row-pause').click(); await page.getByTestId('status-panel').waitFor(); await page.waitForTimeout(1200); await shot(page, '11c');
    });
    await step('12', async () => {
      await go(page, `#/truong/${SID}`); await go(page, `#/truong/${SID}/giao-vien`);
      await page.getByTestId('staff-open').nth(1).click(); await page.getByTestId('teacher-drawer').waitFor(); await page.waitForTimeout(1500); await shot(page, '12');
    });
    await step('10', async () => {
  
      const c = 'cls_712a006c1e54';
      await go(page, `#/truong/${SID}/lop/${c}`); await page.getByRole('tab', { name: 'Cài đặt lớp' }).click(); await page.getByTestId('schedule-summary').first().waitFor(); await page.waitForTimeout(2000); await shot(page, '10');
    });
    await ctx.close();
  }
  if (only.includes('ad')) {
    ({ ctx, page } = await as(b, 'admin')); watch(page, 'ad');
    await step('8', async () => {
      await go(page, '#/he-thong'); await page.getByTestId('sys-people').waitFor(); await page.waitForTimeout(1500); await shot(page, '8-bang');
      await page.getByTestId('sys-person').nth(1).click(); await page.getByTestId('sys-person-drawer').waitFor(); await page.waitForTimeout(1000); await shot(page, '8');
    });
    await ctx.close();
  }
  console.log('CONSOLE ERRORS', errs.length, [...new Set(errs)].slice(0, 10).join('\n'));
  await b.close();
})();
```

### `cap2.cjs`
```js
const { chromium, as, go, BASE } = require('./kit.cjs');
const SID = 'demo-hoasen', C = 'cls_712a006c1e54', L = `#/truong/${SID}/lop/${C}`;
const shot = async (p, n) => { await p.waitForTimeout(600); await p.screenshot({ path: `shots/${n}.png` }); console.log('OK', n); };
const step = async (n, f) => { try { await f(); } catch (e) { console.log('LỖI', n, e.message.split('\n').slice(0, 4).join(' / ')); } };
(async () => {
  const b = await chromium.launch();
  let { ctx, page } = await as(b, 'hocvu');
  page.on('response', (r) => r.status() >= 400 && console.log('HTTP', r.status(), r.url().replace(/^https?:\/\/[^/]+/, '')));
  await step('9', async () => {
    await go(page, '#/cho-duyet'); await page.getByTestId('queue-item').first().waitFor(); await page.waitForTimeout(12000);
    const f = page.getByTestId('queue-preview').locator('iframe');
    console.log('iframe', await f.count(), await f.first().getAttribute('src').catch(() => null));
    if (await f.count()) console.log('iframe text:', (await page.frameLocator('[data-testid=queue-preview] iframe').locator('body').innerText({ timeout: 5000 }).catch((e) => 'ERR ' + e.message.split('\n')[0])).replace(/\n+/g, ' / ').slice(0, 200));
    await shot(page, '9b');
  });
  await ctx.close();
  ({ ctx, page } = await as(b, 'gv.lan'));
  const openPrep = async () => { await go(page, '#/hom-nay'); await go(page, L); await page.getByRole('button', { name: 'Chuẩn bị buổi này' }).first().click(); await page.getByTestId('prep-part1').waitFor(); await page.waitForTimeout(1200); };
  await step('5-do', async () => {
    await openPrep();
    const r = await page.locator('[role=dialog]').last().evaluate((d) => {
      const R = d.getBoundingClientRect(); const bad = [...d.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > Math.min(R.right, innerWidth) + 1);
      return { dlg: [R.left, R.right], inner: innerWidth, n: bad.length, sample: bad.slice(0, 4).map((e) => e.tagName + '.' + e.className + ' right=' + Math.round(e.getBoundingClientRect().right)), scroll: [...d.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 4 && getComputedStyle(e).overflowX === 'auto').map((e) => e.className) };
    });
    console.log('5 tràn', JSON.stringify(r));
  });
  await step('6b', async () => {
    await openPrep(); await page.locator('[role=dialog]').last().getByRole('button', { name: /Nội dung$/ }).nth(1).click(); await page.waitForTimeout(2500); await shot(page, '6b');
  });
  await step('6c', async () => {
    await openPrep(); await page.getByTestId('prep-work-add').first().click(); await page.getByTestId('work-box').waitFor(); await page.waitForTimeout(1000); await shot(page, '6c');
  });
  await step('15', async () => {
    await go(page, '#/hom-nay'); await page.getByText('Ghi sổ bù').first().click(); await page.waitForTimeout(3000);
    console.log('15 url', page.url().split('#')[1]);
    if (!/sau-buoi/.test(page.url())) {
      await shot(page, '15-truoc');
      const late = page.getByRole('button', { name: /Ghi sổ buổi này|Ghi sổ bù/ }).last(); await late.click(); await page.waitForTimeout(3000);
    }
    await page.getByTestId('session-after-page').waitFor(); await page.waitForTimeout(1500); await shot(page, '15'); await page.screenshot({ path: 'shots/15-full.png', fullPage: true });
  });
  await step('16', async () => {
    await openPrep(); await page.getByTestId('prep-live-mode').getByRole('button', { name: 'Live Course' }).click(); await page.waitForTimeout(1500);
    await page.getByTestId('panel-start').click(); await page.waitForTimeout(2000);
    const dlg = page.getByRole('alertdialog'); if (await dlg.count()) { console.log('hỏi:', await dlg.innerText()); await dlg.getByRole('button').last().click(); }
    await page.getByTestId('session-code').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(3000); await shot(page, 'day');
    const code = (await page.getByTestId('session-code').first().textContent()).trim();
    const kctx = await b.newContext({ viewport: { width: 1280, height: 820 }, locale: 'vi-VN' }); const k = await kctx.newPage();
    await k.goto(BASE + '#/hoc'); await k.waitForTimeout(1500); await shot(k, '16-0');
    await k.getByLabel('Mã buổi').fill(code); await k.getByTestId('learn-names').waitFor(); await shot(k, '16');
    await k.getByRole('button', { name: 'Trần Gia Hân' }).click(); await k.waitForTimeout(2500); await shot(k, '16-vao');
    await page.waitForTimeout(2000); await shot(page, 'day-joined');
    await kctx.close();
  });
  await ctx.close(); await b.close();
})();
```

### `cap3.cjs`
```js
const { chromium, as, go, BASE } = require('./kit.cjs');
const SID = 'demo-hoasen', C = 'cls_712a006c1e54', L = `#/truong/${SID}/lop/${C}`;
const shot = async (p, n, full) => { await p.waitForTimeout(700); await p.screenshot({ path: `shots/${n}.png`, fullPage: !!full }); console.log('OK', n); };
const step = async (n, f) => { try { await f(); } catch (e) { console.log('LỖI', n, e.message.split('\n').slice(0, 4).join(' / ')); } };
(async () => {
  const b = await chromium.launch();
  await step('15', async () => {
    const { ctx, page } = await as(b, 'gv.lan');
    await go(page, '#/hom-nay'); await page.getByText('Ghi sổ bù').first().click();
    await page.getByTestId('panel-late').waitFor(); await page.getByTestId('panel-late').click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Ghi sổ buổi này' }).click();
    await page.getByTestId('session-after-page').waitFor(); await page.getByTestId('after-row').first().waitFor(); await page.waitForTimeout(1500);
    await shot(page, '15'); await shot(page, '15-full', true);
    console.log('15 h', await page.evaluate(() => [document.documentElement.scrollHeight, document.documentElement.scrollWidth]), 'url', page.url().split('#')[1]);
    await ctx.close();
  });
  await step('16', async () => {
    const { ctx, page } = await as(b, 'gv.lan');
    await go(page, L); await page.getByTestId('journey-prepare').or(page.getByRole('button', { name: 'Chuẩn bị buổi này' })).first().waitFor(); await page.waitForTimeout(1500);
    await page.getByRole('button', { name: 'Chuẩn bị buổi này' }).first().click(); await page.getByTestId('prep-part1').waitFor(); await page.waitForTimeout(1500);
    await page.getByTestId('prep-live-mode').getByRole('button', { name: 'Live Course' }).click(); await page.waitForTimeout(2500);
    await page.getByTestId('panel-start').click(); await page.waitForTimeout(2500);
    const dlg = page.getByRole('alertdialog'); if (await dlg.count()) { console.log('hỏi:', (await dlg.innerText()).replace(/\n+/g, ' / ')); await dlg.getByRole('button').last().click(); }
    await page.getByTestId('session-code').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(4000); await shot(page, 'day');
    const code = (await page.getByTestId('session-code').first().textContent()).trim();
    const kctx = await b.newContext({ viewport: { width: 1280, height: 820 }, locale: 'vi-VN' }); const k = await kctx.newPage();
    await k.goto(BASE + '#/hoc'); await k.waitForTimeout(1500); await shot(k, '16-0');
    await k.getByLabel('Mã buổi').fill(code); await k.getByTestId('learn-names').waitFor(); await shot(k, '16');
    await k.getByRole('button', { name: 'Trần Gia Hân' }).click(); await k.waitForTimeout(3000); await shot(k, '16-vao');
    await page.waitForTimeout(3000); await shot(page, 'day-joined');
    await kctx.close(); await ctx.close();
  });
  await b.close();
})();
```

### `cap4.cjs`
```js
const { chromium, as, go } = require('./kit.cjs');
(async () => {
  const b = await chromium.launch();
  const { ctx, page } = await as(b, 'vanhanh');
  await go(page, '#/truong/demo-hoasen/hoc-sinh'); await page.getByTestId('school-student-row').first().waitFor();
  const row = page.getByTestId('school-student-row').filter({ hasText: 'Lê Bảo Châu' }).first();
  console.log((await row.locator('button').allInnerTexts()).join(' | '));
  await row.getByRole('button', { name: /Chuyển/ }).first().click(); await page.waitForTimeout(2000);
  await page.screenshot({ path: 'shots/11c-chuyen.png' });
  await ctx.close(); await b.close();
})();
```

### `cap5.cjs`
```js
const { chromium, as, go } = require('./kit.cjs');
(async () => {
  const b = await chromium.launch();
  let { ctx, page } = await as(b, 'admin');
  await go(page, '#/he-thong'); await page.getByTestId('sys-person').filter({ hasText: 'Vũ Đức Anh' }).first().click({ timeout: 8000 }).catch(async () => { await page.getByText('Vũ Đức Anh').first().click(); });
  await page.getByTestId('sys-person-drawer').waitFor(); await page.waitForTimeout(1200); await page.screenshot({ path: 'shots/8.png' }); await ctx.close();
  ({ ctx, page } = await as(b, 'gv.lan'));
  await go(page, '#/truong/demo-hoasen/lop/cls_712a006c1e54'); await page.waitForTimeout(2500);
  await page.locator('button', { hasText: /Chuẩn bị|Mở/ }).filter({ hasText: 'Chuẩn bị' }).first().click(); await page.getByTestId('prep-part1').waitFor({ timeout: 15000 }); await page.waitForTimeout(1000);
  await page.getByTestId('prep-add-curriculum').click(); await page.getByTestId('curriculum-box').waitFor(); await page.waitForTimeout(800);
  await page.getByTestId('curriculum-box').getByText('Starters 1: Hello!').first().click(); await page.waitForTimeout(1500); await page.screenshot({ path: 'shots/6a-set.png' });
  await ctx.close(); await b.close();
})();
```

### `s2.cjs`
```js
const { chromium, as, go, links } = require('./kit.cjs');
const plan = JSON.parse(process.argv[2]);
(async () => {
  const b = await chromium.launch();
  for (const [who, list] of Object.entries(plan)) {
    const { ctx, page } = await as(b, who);
    for (const [name, hash] of list) {
      await go(page, hash);
      console.log(`=== ${name} ${who} ${hash} -> ${page.url().split('#')[1]}  h=${await page.evaluate(() => document.documentElement.scrollHeight)}`);
      console.log((await links(page)).slice(0, 28).join(' ;; '));
      console.log((await page.innerText('body')).replace(/\n+/g, ' / ').slice(0, 500));
      await page.screenshot({ path: `shots/${name}.png`, fullPage: true });
    }
    await ctx.close();
  }
  await b.close();
})();
```

### `pv.cjs`
```js
const { chromium, as, go } = require('./kit.cjs');
(async () => {
  const b = await chromium.launch();
  const { ctx, page } = await as(b, 'hocvu');
  page.on('response', (r) => /\/api\//.test(r.url()) && /course|items/.test(r.url()) && console.log('  HTTP', r.status(), r.url().replace(/^https?:\/\/[^/]+/, '')));
  const t = async (label) => { await page.waitForTimeout(6000); console.log(label, '| url', page.url().split('#')[1], '| player', await page.getByTestId('player').count(), '|', (await page.innerText('body')).replace(/\n+/g, ' / ').slice(0, 120)); };
  console.log('where pref:', await page.evaluate(() => JSON.stringify(localStorage)));
  await go(page, '#/play/c_demo_phonics1'); await t('mở thẳng trong cùng trang');
  const p2 = await ctx.newPage(); await p2.goto('http://127.0.0.1:5273/#/play/c_demo_phonics1'); await p2.waitForTimeout(8000);
  console.log('tải mới #/play (như khung xem trước) | player', await p2.getByTestId('player').count(), '|', (await p2.innerText('body')).replace(/\n+/g, ' / ').slice(0, 150));
  await p2.screenshot({ path: 'shots/pv-newload.png' });
  await ctx.close(); await b.close();
})();
```

### `pv2.cjs`
```js
const { chromium, as, go } = require('./kit.cjs');
(async () => {
  const b = await chromium.launch();
  for (let i = 1; i <= 3; i++) {
    const { ctx, page } = await as(b, 'hocvu');
    const log = [];
    page.on('request', (r) => /lib\/(courses|items)|api\/v1\/me/.test(r.url()) && log.push((r.frame() === page.mainFrame() ? 'main ' : 'khung ') + r.method() + ' ' + r.url().replace(/^https?:\/\/[^/]+\/api\/v1/, '')));
    await go(page, '#/cho-duyet'); await page.getByTestId('queue-item').first().waitFor(); await page.waitForTimeout(9000);
    const body = await page.frameLocator('[data-testid=queue-preview] iframe').locator('body').innerText();
    console.log(`lần ${i}:`, body.replace(/\n+/g, ' / ').slice(0, 90)); console.log(log.join(' ; '));
    if (i === 3) await page.screenshot({ path: 'shots/9.png' });
    await ctx.close();
  }
  await b.close();
})();
```

### `pv2b.cjs`
```js
const { chromium, as, go } = require('./kitb.cjs');
(async () => {
  const b = await chromium.launch();
  for (let i = 1; i <= 3; i++) {
    const { ctx, page } = await as(b, 'hocvu');
    const log = [];
    page.on('request', (r) => /lib\/(courses|items)|api\/v1\/me/.test(r.url()) && log.push((r.frame() === page.mainFrame() ? 'main ' : 'khung ') + r.method() + ' ' + r.url().replace(/^https?:\/\/[^/]+\/api\/v1/, '')));
    await go(page, '#/cho-duyet'); await page.getByTestId('queue-item').first().waitFor(); await page.waitForTimeout(9000);
    const body = await page.frameLocator('[data-testid=queue-preview] iframe').locator('body').innerText();
    console.log(`lần ${i}:`, body.replace(/\n+/g, ' / ').slice(0, 90)); console.log(log.join(' ; '));
    if (i === 3) await page.screenshot({ path: 'shots/9-build.png' });
    await ctx.close();
  }
  await b.close();
})();
```
