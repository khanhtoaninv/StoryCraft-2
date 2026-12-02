// Reading tương tác (SPEC §11.7; mốc 12): tạo từ "+ Tạo mới", dùng bài gốc, đánh từ ẩn và từ mới, một nút Lưu;
// khung dạy: từ ẩn, khung từ mới, dẫn chứng sau Submit, "Xem trong bài". Chưa gọi dịch vụ nào.
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { freshSchool, loginPage } from './m11Kit';

// Một điểm ảnh PNG.
const DOT = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGPQqDjxHwAEnAJobhvlygAAAABJRU5ErkJggg==',
  'base64',
);

test('hai nguồn tư liệu, ảnh minh họa, phóng to khi dạy', async ({ page }) => {
  test.setTimeout(90_000);
  const s = await freshSchool();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/kho/cua-toi');
  await page.getByTestId('lib-create').click();
  await page.getByTestId('lib-create-reading').click();
  await page.getByTestId('reading-original').fill('Students plant herbs.');
  await page.getByTestId('reading-mode-video').click();
  await page.getByTestId('reading-video-url').fill('https://youtu.be/abc');
  await page.getByTestId('reading-video-text').fill('0:01\nthey water them');
  await page.getByTestId('reading-video-take').click();
  await expect(page.getByTestId('reading-material')).toHaveCount(2);
  await expect(page.getByTestId('reading-material-text').last()).toHaveValue('they water them');
  await page.getByTestId('reading-use-original').first().click();
  await page.getByTestId('reading-screen-pres').click();
  await page.getByTestId('reading-editor-text').click();
  // Menu nhanh chỉ hiện khi đang bôi chọn chữ.
  await page.getByTestId('reading-editor-text').press('Control+a');
  await page.getByTestId('reading-fmt-picture').click();
  await page
    .getByTestId('reading-picture-file')
    .setInputFiles({ name: 'cham.png', mimeType: 'image/png', buffer: DOT });
  await expect(page.getByTestId('reading-picture')).toHaveCount(1);
  await page.getByTestId('reading-picture-caption').fill('A herb');
  // Tự lưu: không còn nút Lưu.
  await expect(page.getByTestId('edit-state')).toHaveText('Đã tự lưu');
  await page.getByTestId('edit-teach').click();
  await expect(page.getByTestId('reading-figure')).toContainText('A herb');
  // Icon nhỏ ở góc ảnh mở toàn màn hình; thu phóng, kéo tâm; Space không chuyển slide.
  await page.getByTestId('reading-figure-full').click();
  await expect(page.getByTestId('reading-zoomed')).toBeVisible();
  const img = page.getByTestId('reading-zoomed-img');
  await expect(img).toHaveAttribute('data-k', '1.00');
  await page.getByTestId('reading-zoomed-in').click();
  await expect(img).toHaveAttribute('data-k', '1.50');
  await page.getByTestId('reading-zoomed-reset').click();
  await expect(img).toHaveAttribute('data-k', '1.00');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('reading-zoomed')).toHaveCount(0);
});

test('soạn Reading rồi dạy', async ({ page }) => {
  test.setTimeout(90_000);
  const s = await freshSchool();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/kho/cua-toi');
  await page.getByTestId('lib-create').click();
  await page.getByTestId('lib-create-reading').click();
  await expect(page.getByTestId('reading-editor')).toBeVisible();
  await expect(page.getByTestId('reading-screen-pres')).toBeDisabled();

  await page
    .getByTestId('reading-original')
    .fill('Students plant herbs. They water the plants daily.');
  await page.getByTestId('reading-use-original').click();
  await page.getByTestId('reading-screen-pres').click();
  // Chọn một từ trong ô soạn rồi bấm nút đánh dấu.
  const pick = (word: string) =>
    page.getByTestId('reading-editor-text').evaluate((root, w) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const at = n.textContent!.indexOf(w);
        if (at < 0) continue;
        const r = document.createRange();
        r.setStart(n, at);
        r.setEnd(n, at + w.length);
        getSelection()!.removeAllRanges();
        getSelection()!.addRange(r);
        return;
      }
    }, word);
  await pick('herbs');
  await page.getByTestId('reading-fmt-vocab').click();
  await expect(page.getByTestId('reading-vocab-row')).toHaveCount(1);
  await page.getByTestId('reading-explain').fill('Plants used in food.');
  await pick('water');
  await page.getByTestId('reading-fmt-hidden').click();
  await expect(page.getByTestId('reading-editor-text')).toContainText('[water]');

  await page.getByRole('tab', { name: 'Quiz' }).click();
  await page.getByTestId('reading-add-question').click();
  await page.getByTestId('reading-q').fill('What do students plant?');
  for (let i = 0; i < 4; i++) await page.getByTestId('reading-opt').nth(i).fill(`Answer ${i}`);
  await page.getByTestId('reading-pick-evidence').click();
  await page
    .getByTestId('reading-evidence-text')
    .getByRole('button', { name: 'Students plant herbs.' })
    .click();

  await expect(page.getByTestId('edit-state')).toHaveText('Đã tự lưu');

  await page.getByTestId('edit-teach').click();
  await expect(page.getByTestId('reading-box')).toBeVisible();
  // Không có âm thì không có thanh phát.
  await expect(page.getByTestId('track-bar')).toHaveCount(0);
  await page.getByTestId('reading-mask').click();
  await expect(page.getByTestId('reading-mask')).toHaveCount(0);
  await page.getByTestId('reading-word').click();
  await expect(page.getByTestId('reading-card')).toContainText('Plants used in food.');
  // Ảnh từ mới (nếu có) cũng có icon toàn màn hình; Esc đóng ảnh trước khung.
  if (await page.getByTestId('reading-card-full').count()) {
    await page.getByTestId('reading-card-full').click();
    await expect(page.getByTestId('reading-zoomed')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('reading-zoomed')).toHaveCount(0);
    await expect(page.getByTestId('reading-card')).toBeVisible();
  }
  // Khung từ mới có nền tối phủ khung, bấm nền thì đóng; có loa trước từ và trước giải thích.
  await expect(page.getByTestId('reading-say-word')).toBeVisible();
  await expect(page.getByTestId('reading-say-explain')).toBeVisible();
  await expect(page.getByText('Nghe từ', { exact: true })).toHaveCount(0);
  await page.getByTestId('reading-backdrop').click({ position: { x: 5, y: 5 } });
  await expect(page.getByTestId('reading-card')).toHaveCount(0);
  await page.getByTestId('reading-word').click();
  await expect(page.getByTestId('reading-card')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('reading-card')).toHaveCount(0);
  await expect(page.locator('[data-proof]')).toHaveCount(0);
  // Mặc định là Chung màn; về Lần lượt để chuyển sang trang quiz.
  await page.getByTestId('play-frame').getByTestId('frame-seq').click();
  await page.getByTestId('play-frame').getByTestId('frame-page-next').click();
  await page.getByRole('radio', { name: /Answer 0/ }).click();
  await page.getByRole('button', { name: 'Submit' }).click();
  // Submit chưa tô dẫn chứng; bấm Evidence mới tô, bấm lại thì bỏ tô.
  await page.getByTestId('quiz-see').click();
  await expect(page.locator('[data-proof]')).toHaveText('Students plant herbs.');
  await page.getByTestId('play-frame').getByTestId('frame-page-next').click();
  await expect(page.getByTestId('quiz-see')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('quiz-see').click();
  await expect(page.locator('[data-proof]')).toHaveCount(0);
  await page.getByTestId('play-frame').getByTestId('frame-split').click();
  await expect(page.getByTestId('reading-box')).toBeVisible();
  await expect(page.getByTestId('play-frame').locator('.lq')).toBeVisible();
});

/** Một mục Reading mới đã có bài đọc, đang ở bước 3. */
async function atStep3(page: Page, text: string) {
  const s = await freshSchool();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/kho/cua-toi');
  await page.getByTestId('lib-create').click();
  await page.getByTestId('lib-create-reading').click();
  await page.getByTestId('reading-original').fill(text);
  await page.getByTestId('reading-use-original').click();
  await page.getByTestId('reading-screen-pres').click();
}
/** Đặt con trỏ cuối đoạn thứ `n` (từ 0) của ô soạn. */
const caretAtEnd = (page: Page, n: number) =>
  page.getByTestId('reading-editor-text').evaluate((root, i) => {
    const p = [...root.children].filter((x) => !x.hasAttribute('data-pic'))[i];
    (root as HTMLElement).focus();
    getSelection()!.selectAllChildren(p);
    getSelection()!.collapseToEnd();
  }, n);
const addPicture = async (page: Page) => {
  // Menu nhanh chỉ hiện khi đang bôi chọn chữ: bôi dòng đang đứng.
  await page.keyboard.press('Shift+Home');
  await page.getByTestId('reading-fmt-picture').click();
  await page
    .getByTestId('reading-picture-file')
    .setInputFiles({ name: 'cham.png', mimeType: 'image/png', buffer: DOT });
};
/** Bề rộng khung ảnh so với cột chữ (%). */
const widthOfPicture = (page: Page) =>
  page.getByTestId('reading-picture').evaluate((el) => {
    const box = el.querySelector<HTMLElement>('.rd-fig__box')!;
    // Khung dạy thu bằng transform: đo cả hai bằng getBoundingClientRect để cùng tỷ lệ.
    return Math.round((box.getBoundingClientRect().width / el.getBoundingClientRect().width) * 100);
  });
const drag = async (page: Page, from: Locator, dx: number, dy: number) => {
  const b = (await from.boundingBox())!;
  const x = b.x + b.width / 2;
  const y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 6 });
  await page.mouse.up();
};

test('ảnh ngay trong ô soạn: quick menu, co kéo, dời tâm, chuyển chỗ, gỡ', async ({ page }) => {
  test.setTimeout(120_000);
  await atStep3(page, 'First paragraph.\nSecond paragraph.\nThird paragraph.');
  await caretAtEnd(page, 0);
  await addPicture(page);
  const figure = page.getByTestId('reading-picture');
  const text = page.getByTestId('reading-editor-text');
  const order = () =>
    text.evaluate((root) =>
      [...root.children].map((x) => (x.hasAttribute('data-pic') ? 'ảnh' : x.textContent)),
    );
  await expect(page.getByTestId('reading-picture-menu')).toBeVisible();
  // Menu nhanh không hiện số ảnh; chỉ còn đếm ảnh trong ô soạn.
  await expect(figure).toHaveCount(1);
  expect(await widthOfPicture(page)).toBe(60);
  expect(await order()).toEqual([
    'First paragraph.',
    'ảnh',
    'Second paragraph.',
    'Third paragraph.',
  ]);

  // Gõ, tách, gộp đoạn quanh ảnh: ảnh còn nguyên.
  await caretAtEnd(page, 0);
  await page.keyboard.type(' More');
  await page.keyboard.press('Delete');
  await expect(figure).toHaveCount(1);
  await expect(text).toContainText('MoreSecond paragraph.');
  await page.getByTestId('edit-undo').click();
  await expect(text).toContainText('Second paragraph.');
  // Esc ngoài ô gõ là "Thoát" của thanh đầu, nên không bấm Esc ở đây: bấm vào ô soạn là bỏ chọn ảnh.
  await text.click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('Control+a');
  await page.keyboard.type('Only line.');
  await expect(figure).toHaveCount(1);
  // Hai bước: ký tự đầu thay cả bài (đổi cấu trúc), rồi phần gõ tiếp.
  await page.getByTestId('edit-undo').click();
  await expect(text).toHaveText('O');
  await page.getByTestId('edit-undo').click();
  await expect(text).toContainText('Third paragraph.');
  await expect(figure).toHaveCount(1);

  const frame = page.getByTestId('reading-picture-frame');
  await frame.click();
  await page.getByTestId('reading-picture-size-S').click();
  await page.getByTestId('reading-picture-fit').click();
  expect(await widthOfPicture(page)).toBe(100);
  await page.getByTestId('reading-picture-size-S').click();
  expect(await widthOfPicture(page)).toBe(40);
  await page.getByTestId('reading-picture-ratio').click();
  await page.getByRole('menuitemradio', { name: '16:9' }).click();
  await expect(page.getByTestId('reading-picture-ratio')).toContainText('16:9');
  await drag(page, page.getByTestId('reading-handle-se'), 60, 0);
  expect(await widthOfPicture(page)).toBeGreaterThan(45);
  await expect(page.getByTestId('reading-picture-ratio')).toContainText('16:9');
  await drag(page, page.getByTestId('reading-handle-s'), 0, 40);
  await expect(page.getByTestId('reading-picture-ratio')).toContainText('Tự do');
  await page.getByTestId('edit-undo').click();
  // Bấm ra ngoài ảnh thì bỏ chọn: chọn lại để xem tỷ lệ.
  await frame.click();
  await expect(page.getByTestId('reading-picture-ratio')).toContainText('16:9');

  await frame.dblclick();
  await expect(page.getByTestId('reading-crop-done')).toBeVisible();
  await page.mouse.wheel(0, -400);
  await expect(page.getByTestId('reading-crop-reset')).toBeEnabled();
  await frame.press('ArrowLeft');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('reading-picture-size-S')).toBeVisible();

  await frame.press('Alt+ArrowDown');
  expect(await order()).toEqual([
    'First paragraph. More',
    'Second paragraph.',
    'ảnh',
    'Third paragraph.',
  ]);
  const first = (await text.locator('p').first().boundingBox())!;
  const now = (await frame.boundingBox())!;
  await drag(page, frame, 0, first.y + 2 - (now.y + now.height / 2));
  expect((await order())[0]).toBe('ảnh');

  await page.getByTestId('reading-picture-caption').fill('A herb');
  await expect(page.getByTestId('edit-state')).toHaveText('Đã tự lưu');
  await page.getByTestId('reading-screen-read').click();
  await page.getByTestId('reading-screen-pres').click();
  await expect(page.getByTestId('reading-picture-caption')).toHaveValue('A herb');
  await expect(figure).toHaveCount(1);

  await frame.click();
  await frame.press('Delete');
  await page.getByRole('button', { name: 'Gỡ', exact: true }).click();
  await expect(figure).toHaveCount(0);
  await page.getByTestId('edit-undo').click();
  await expect(figure).toHaveCount(1);
});

test('dán, thả ảnh vào bài; dán ảnh vào ô của từ mới', async ({ page }) => {
  test.setTimeout(90_000);
  await atStep3(page, 'Students plant [[herbs]].');
  /** Bắn sự kiện dán / thả mang một ảnh (và chữ nếu có). */
  const send = (testId: string, type: 'paste' | 'drop', words = '') =>
    page.getByTestId(testId).evaluate(
      (el, a) => {
        const data = new DataTransfer();
        const bytes = Uint8Array.from(atob(a.png), (c) => c.charCodeAt(0));
        data.items.add(new File([bytes], 'dan.png', { type: 'image/png' }));
        if (a.words) data.setData('text/plain', a.words);
        const box = el.getBoundingClientRect();
        el.dispatchEvent(
          a.type === 'paste'
            ? new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })
            : new DragEvent('drop', {
                dataTransfer: data,
                bubbles: true,
                cancelable: true,
                clientY: box.bottom - 2,
              }),
        );
      },
      { png: DOT.toString('base64'), type, words },
    );
  const figure = page.getByTestId('reading-picture');
  await caretAtEnd(page, 0);
  await send('reading-editor-text', 'paste', ' Daily');
  await expect(page.getByTestId('reading-editor-text')).toContainText('Daily');
  await expect(figure).toHaveCount(0);
  await caretAtEnd(page, 0);
  await send('reading-editor-text', 'paste');
  await expect(figure).toHaveCount(1);
  await send('reading-editor-text', 'drop');
  await expect(figure).toHaveCount(2);
  await send('reading-image-cell', 'paste');
  await expect(page.getByTestId('reading-vocab-row').locator('img')).toHaveCount(1);
});

test('in / PDF: nút ở hai chỗ, tùy chọn đổi trang, PDF đúng số trang', async ({ page }) => {
  test.setTimeout(120_000);
  const long = Array.from(
    { length: 40 },
    (_, i) => `Paragraph ${i + 1}. ${'Students plant [herbs] in the garden. '.repeat(4)}`,
  ).join('\n');
  await atStep3(page, long);
  // "3. In / PDF" là một mục menu giữa thanh đầu (tự lưu trước khi mở).
  await page.getByTestId('reading-screen-print').click();
  const sheets = page.getByTestId('print-page');
  await expect(page.getByTestId('print-go')).toBeEnabled();
  const medium = await sheets.count();
  expect(medium).toBeGreaterThan(1);
  await page.getByTestId('print-size-l').check();
  await expect.poll(() => sheets.count()).toBeGreaterThan(medium);
  await page.getByTestId('print-blank').check();
  await expect(sheets.first()).toContainText('__________');
  await page.getByTestId('print-answers').check();
  await expect(sheets.last()).toContainText('Từ điền: herbs');
  for (const size of ['s', 'm', 'l']) {
    await page.getByTestId(`print-size-${size}`).check();
    await expect(page.getByTestId('print-go')).toBeEnabled();
    // Mọi mục nằm trong phần chữ của trang.
    await expect
      .poll(() =>
        sheets.evaluateAll((list) =>
          list.every((p) => {
            const body = p.querySelector('.rp-body')!.getBoundingClientRect();
            const page = p.getBoundingClientRect();
            // Trang xem trước thu nhỏ: so theo tỷ lệ đang hiện.
            const scale = page.height / (p as HTMLElement).offsetHeight;
            return body.bottom <= page.bottom - 40 * scale;
          }),
        ),
      )
      .toBe(true);
    const count = await sheets.count();
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(count);
  }
  await page.getByTestId('reading-screen-read').click();
  // Từ màn soạn về Thư viện rồi in từ trang Chi tiết.
  const id = /thu-vien\/([\w-]+)\/sua/.exec(page.url())![1];
  await page.getByTestId('edit-back').click();
  await page.goto(`/#/thu-vien/${id}`);
  await page.getByTestId('res-print').click();
  await expect(page.getByTestId('reading-print')).toBeVisible();
});
