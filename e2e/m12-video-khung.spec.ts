// Video tương tác, đợt 0 (kế hoạch `docs/KE-HOACH-VIDEO-TUONG-TAC.md` mục 3): bốn rủi ro của khung dạy. Video phải
// là cùng một thẻ khi đổi bố cục; Quiz Card trong popup mở đúng câu và giữ đáp án; dừng đúng mốc ở 1,2×; Esc lùi
// từng tầng. Phần tương tác được giả ở trình duyệt.
/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__scPlay */
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { freshSchool, loginPage } from './m11Kit';
import { webm } from './webm';

const question = (id: string, q: string, cue: string) => ({
  id,
  q,
  options: ['Một', 'Hai', 'Ba', 'Bốn'],
  answer: 1,
  cue,
});
const DATA = {
  v: 1,
  quizMode: 'cue',
  qtype: 'one',
  script: { lines: [{ t0: 0, t1: 10, html: 'one two three four five six seven' }] },
  cues: [
    { id: 'c_a', t: 2 },
    { id: 'c_b', t: 4.5 },
  ],
  quiz: [
    question('q_a', 'Câu của mốc một', 'c_a'),
    question('q_b', 'Câu đầu mốc hai', 'c_b'),
    question('q_c', 'Câu sau mốc hai', 'c_b'),
  ],
};

async function open(page: Page) {
  const s = await freshSchool();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/kho/cua-toi');
  await expect(page.getByTestId('lib-create')).toBeVisible();
  const buffer = await webm(page, 10);
  const made = page.waitForResponse(
    (r) => /\/lib\/items$/.test(r.url()) && r.request().method() === 'POST',
  );
  await page
    .getByTestId('lib-file')
    .setInputFiles({ name: 'thu.webm', mimeType: 'video/webm', buffer });
  const { id } = await (await made).json();
  await page.route(/\/lib\/items\/[^/]+\/interactive$/, (route) =>
    route.fulfill({
      json: {
        id,
        title: 'Video thử',
        video: { url: `/api/v1/lib/items/${id}/file`, name: 'thu.webm', mime: 'video/webm' },
        imageUrl: null,
        data: DATA,
        canEdit: false,
        editReason: null,
        services: null,
        updatedAt: 0,
      },
    }),
  );
  await page.goto(`/#/vd/${id}`);
  await expect(page.getByTestId('stage-video')).toBeVisible();
  await expect.poll(async () => (await video(page))?.ready ?? 0).toBeGreaterThanOrEqual(1);
}

const video = (page: Page) =>
  page.evaluate(() => {
    const el = document.querySelector<HTMLVideoElement>('[data-testid="stage-video"] video') as any;
    return el
      ? {
          t: el.currentTime as number,
          paused: el.paused as boolean,
          rate: el.playbackRate as number,
          ready: el.readyState as number,
          mark: el.__mark as number | undefined,
        }
      : null;
  });

test('video giữ nguyên khi đổi bố cục; dừng đúng mốc ở 1,2×; popup mở đúng câu; Esc lùi từng tầng', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await open(page);
  await page.evaluate(() => {
    (document.querySelector('[data-testid="stage-video"] video') as any).__mark = 7;
  });
  await page.getByTestId('track-speed-1.2').click();
  await page.getByTestId('track-play').click();
  await expect.poll(async () => (await video(page))!.t).toBeGreaterThan(0.3);
  // Đổi bố cục khi đang phát: cùng một thẻ video, vẫn chạy.
  await page.getByTestId('frame-script').click();
  await expect(page.getByTestId('script-box')).toBeVisible();
  await page.getByTestId('video-expand').click();
  await expect(page.getByTestId('frame-head')).toHaveCount(0);
  expect(await video(page)).toMatchObject({ mark: 7, paused: false, rate: 1.2 });
  // Mốc một câu: dừng và popup tự mở.
  await expect(page.getByTestId('cue-popup')).toBeVisible();
  const first = (await video(page))!;
  expect(first.paused).toBe(true);
  expect(Math.abs(first.t - 2)).toBeLessThan(0.2);
  await expect(page.getByTestId('cue-popup')).toContainText('Câu của mốc một');
  // Esc: đóng popup trước, lần sau mới thu video.
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('cue-popup')).toHaveCount(0);
  await expect(page.getByTestId('video-icon-1')).toBeVisible();
  await expect(page.getByTestId('video-dim')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('frame-head')).toBeVisible();
  // Đóng popup không tự phát.
  await page.waitForTimeout(600);
  expect((await video(page))!.paused).toBe(true);
  await page.getByTestId('video-resume').click();
  // Mốc hai câu: chỉ hiện icon; bấm icon 2 mở đúng câu, đáp án giữ khi đóng mở.
  await expect(page.getByTestId('video-icon-2')).toBeVisible();
  const second = (await video(page))!;
  expect(Math.abs(second.t - 4.5)).toBeLessThan(0.2);
  await expect(page.getByTestId('cue-popup')).toHaveCount(0);
  await page.getByTestId('video-icon-2').click();
  const popup = page.getByTestId('cue-popup');
  await expect(popup).toContainText('Câu sau mốc hai');
  await popup.getByText('Hai', { exact: true }).click();
  await popup.getByTestId('quiz-submit').click();
  await page.getByTestId('cue-popup-close').click();
  await expect(page.getByTestId('video-icon-2')).toHaveAttribute('data-done', '1');
  await page.getByTestId('video-icon-1').click();
  await expect(popup).toContainText('Câu đầu mốc hai');
  await page.getByTestId('cue-popup-dim').click({ position: { x: 5, y: 5 } });
  await page.getByTestId('video-icon-2').click();
  await expect(popup).toContainText('Câu sau mốc hai');
  await expect(popup.getByTestId('quiz-submit')).toHaveCount(0);
  expect((await video(page))!.mark).toBe(7);
});
