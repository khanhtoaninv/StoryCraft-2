// Reading tương tác (SPEC §11.7; mốc 12): tạo từ "+ Tạo mới", dùng bài gốc, đánh từ ẩn và từ mới, một nút Lưu;
// khung dạy: từ ẩn, khung từ mới, dẫn chứng sau Submit, "Xem trong bài". Chưa gọi dịch vụ nào.
import { expect, test } from './fixtures';
import { freshSchool, loginPage } from './m11Kit';

test('soạn Reading rồi dạy', async ({ page }) => {
  test.setTimeout(90_000);
  const s = await freshSchool();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/kho/cua-toi');
  await page.getByTestId('lib-create').click();
  await page.getByTestId('lib-create-reading').click();
  await expect(page.getByTestId('reading-editor')).toBeVisible();
  await expect(page.getByTestId('reading-step-2')).toBeDisabled();

  await page
    .getByTestId('reading-original')
    .fill('Students plant herbs. They water the plants daily.');
  await page.getByTestId('reading-use-original').click();
  await page.getByTestId('reading-step-3').click();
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

  await page.getByTestId('reading-step-4').click();
  await page.getByTestId('reading-add-question').click();
  await page.getByTestId('reading-q').fill('What do students plant?');
  for (let i = 0; i < 4; i++) await page.getByTestId('reading-opt').nth(i).fill(`Answer ${i}`);
  await page.getByTestId('reading-pick-evidence').click();
  await page
    .getByTestId('reading-evidence-text')
    .getByRole('button', { name: 'Students plant herbs.' })
    .click();

  await page.getByTestId('edit-save').click();
  await expect(page.getByTestId('edit-save')).toHaveText('Lưu');
  await expect(page.getByTestId('edit-save')).toBeDisabled();

  await page.getByTestId('edit-teach').click();
  await expect(page.getByTestId('reading-box')).toBeVisible();
  // Không có âm thì không có thanh phát.
  await expect(page.getByTestId('track-bar')).toHaveCount(0);
  await page.getByTestId('reading-mask').click();
  await expect(page.getByTestId('reading-mask')).toHaveCount(0);
  await page.getByTestId('reading-word').click();
  await expect(page.getByTestId('reading-card')).toContainText('Plants used in food.');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('reading-card')).toHaveCount(0);
  await expect(page.locator('[data-proof]')).toHaveCount(0);
  await page.getByTestId('frame-page-next').click();
  await page.getByText('Answer 0').click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await page.getByTestId('quiz-see').click();
  await expect(page.locator('[data-proof]')).toHaveText('Students plant herbs.');
  await page.getByTestId('frame-split').click();
  await expect(page.getByTestId('reading-box')).toBeVisible();
  await expect(page.locator('.lq')).toBeVisible();
});
