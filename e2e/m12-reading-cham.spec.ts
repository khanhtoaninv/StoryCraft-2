// Chấm bài đọc, Dạng bài (SPEC §11.7, bản 3.12, 3.13; mốc 12, đợt 1–4): màn soạn, so hai bản, trang mục, Kiểm
// duyệt, Cài đặt › Dạng bài, "Thử". Đường gọi AI và đường điểm được GIẢ ngay ở trình duyệt (kết quả dựng bằng chính
// hàm tính điểm của app): tệp này kiểm giao diện và dữ liệu gửi đi; quyền, cách lưu điểm kiểm ở test máy chủ.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { checkCriteria, DEFAULT_CRITERIA, readReview } from '../src/core/readingCompose';
import { readGrade, type Grade, type GradeView } from '../src/core/readingGrade';
import { textToBlocks, type Block } from '../src/core/readingKit';
import { expect, test, type Page } from './fixtures';
import { as, freshSchool, loginPage, seedOnce } from './m11Kit';

const MATERIAL = 'We grow beans. Beans grow fast.';
const FIRST = '# Beans\n\nWe grow beans. Beans grow fast.';
const SECOND = '# Beans\n\nWe grow green beans at school. They grow fast.';

const made = checkCriteria(DEFAULT_CRITERIA);
if (!made.ok) throw new Error(made.error);
const CRITERIA = made.value;

/** Kết quả chấm dựng bằng hàm của app; `scores`: điểm tiêu chí 1, 2, 3. */
function gradeFor(
  blocks: Block[],
  scores: [number, number, number],
  how: { level?: string; genre?: string; targets?: string[] } = {},
): GradeView {
  const ask = {
    blocks,
    level: how.level ?? 'A2',
    genre: how.genre ?? 'info',
    targets: how.targets ?? [],
    sources: [{ name: 'S', text: MATERIAL }],
    warnings: [],
  };
  const raw = {
    criteria: ['c1', 'c2', 'c3'].map((id, i) => ({
      id,
      score: scores[i],
      why: `Nhận xét ${id}`,
      quote: '',
      fix: scores[i] < 8 ? `Sửa ${id}` : '',
    })),
    flags: [],
    elements: [0, 1].map((index) => ({ index, present: true, sentence: 1 })),
    targets: ask.targets.map((_, index) => ({ index, present: true, sentence: 1, words: 'grow' })),
    questions: [1, 2, 3, 4, 5].map((n) => ({
      question: `Question ${n}?`,
      options: ['a', 'b', 'c', 'd'],
      answer: 0,
      evidence: [1],
      genre: n < 3,
    })),
  };
  const g = readGrade(raw, ask, CRITERIA, { at: Date.now(), by: 'Kiểm' }) as Grade;
  return { ...g, oldText: false, oldCriteria: false };
}

/** Giả các đường AI và đường điểm của một trang. Trả về những gì app đã gửi lên. */
async function fakeAi(
  page: Page,
  opts: { scores?: [number, number, number][]; texts?: string[]; current?: GradeView | null } = {},
) {
  const scores = opts.scores ?? [[9, 9, 9]];
  const sent = { compose: [] as any[], grade: [] as any[], rewrite: [] as any[] };
  const state = { current: opts.current ?? null };
  // Máy chủ thử không có khóa dịch vụ: báo "sẵn sàng" để nút bấm được.
  await page.route('**/api/v1/lib/items/*/interactive', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    const response = await route.fetch();
    const json = await response.json();
    return route.fulfill({ response, json: { ...json, services: { ready: true } } });
  });
  await page.route('**/api/v1/lib/items/*/reading/compose', (route) => {
    sent.compose.push(route.request().postDataJSON());
    return route.fulfill({ json: { text: opts.texts?.[0] ?? FIRST, missing: [] } });
  });
  await page.route('**/api/v1/lib/items/*/reading/rewrite', (route) => {
    sent.rewrite.push(route.request().postDataJSON());
    return route.fulfill({ json: { text: opts.texts?.[1] ?? SECOND, missing: [] } });
  });
  await page.route('**/api/v1/lib/items/*/reading/check', (route) => {
    const n = route.request().postDataJSON().sentences.length;
    const raw = { issues: [], from: [], missing: [], conflicts: [], offTopic: [] };
    return route.fulfill({ json: { review: readReview(raw, n, 1) } });
  });
  await page.route('**/api/v1/lib/items/*/reading/grade', (route) => {
    if (route.request().method() === 'GET')
      return route.fulfill({
        json: { plan: { level: 'A2', genre: 'info' }, current: state.current, pending: [] },
      });
    const body = route.request().postDataJSON();
    const next = scores[Math.min(sent.grade.length, scores.length - 1)];
    sent.grade.push(body);
    const grade = gradeFor(body.blocks ?? textToBlocks(FIRST), next, body);
    state.current = grade;
    return route.fulfill({ json: { grade } });
  });
  return { sent, state };
}

/** Lần gọi dịch vụ đầu tiên của tài khoản trên máy này: app hỏi đồng ý gửi nội dung ra ngoài. */
const agree = (page: Page) =>
  page.getByRole('alertdialog').getByRole('button', { name: 'Đồng ý gửi' }).click();

/** Mục Reading mới, đã dán một nguồn, đang ở màn "Soạn bài đọc". */
async function newReading(page: Page) {
  const s = await freshSchool();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/kho/cua-toi');
  await page.getByTestId('lib-create').click();
  await page.getByTestId('lib-create-reading').click();
  await page.getByTestId('reading-original').fill(MATERIAL);
}

test('"Soạn và chấm bài": Bài cần có, bảng điểm, Xem tiêu chí, Điểm cũ, Chấm lại', async ({
  page,
}) => {
  const ai = await fakeAi(page);
  await newReading(page);
  await expect(page.getByTestId('reading-need')).toContainText('Bài cần có:');
  await page.getByTestId('reading-targets').fill('grow\n\ngrow');
  await page.getByTestId('reading-compose').click();
  await agree(page);

  await expect(page.getByTestId('reading-label')).toContainText('Đạt');
  await expect(page.getByTestId('reading-tab-grade')).toContainText('·');
  await expect(page.getByTestId('reading-plan')).toContainText('1 mục');
  expect(ai.sent.compose[0]).toMatchObject({ level: 'A2', genre: 'info', targets: ['grow'] });
  expect(ai.sent.grade[0]).toMatchObject({ level: 'A2', genre: 'info', targets: ['grow'] });
  // Trình duyệt không gửi điểm.
  expect(ai.sent.grade[0]).not.toHaveProperty('score');
  await expect(page.getByTestId('reading-grade-btn')).toHaveCount(0);

  // Mỗi lúc mở một hàng.
  await page.getByTestId('reading-row-c1').click();
  await expect(page.getByText('Nhận xét c1')).toBeVisible();
  await page.getByTestId('reading-row-c2').click();
  await expect(page.getByText('Nhận xét c1')).toHaveCount(0);
  await page.getByTestId('reading-row-c4b').click();
  await page.getByTestId('reading-trial-open').click();
  await expect(page.getByTestId('reading-trials')).toContainText('Question 1?');
  await page.getByTestId('reading-criteria-open').click();
  await expect(page.getByTestId('reading-criteria-view')).toContainText('Đạt:');
  await page.getByRole('dialog').getByRole('button', { name: 'Đóng' }).click();
  await expect(page.getByTestId('reading-criteria-view')).toHaveCount(0);

  // Sửa chữ: điểm thành "Điểm cũ"; "Chấm lại" chạy ngay theo thanh "Cách soạn".
  await page.getByTestId('reading-mode-edit').click();
  await page.getByTestId('reading-preview-text').fill(SECOND);
  await expect(page.getByTestId('reading-grade-old')).toHaveText('Điểm cũ');
  await expect(page.getByTestId('reading-recheck')).toBeVisible();
  await page.getByTestId('reading-grade-btn').click();
  await expect(page.getByTestId('reading-grade-old')).toHaveCount(0);
  expect(ai.sent.grade).toHaveLength(2);

  // Còn cảnh báo (bài ngắn) thì hỏi trước khi dùng.
  await page.getByTestId('reading-use-preview').click();
  await page.getByRole('button', { name: 'Vẫn dùng' }).click();
  // Dùng xong thì tự sang "2. Trình bày": chữ đã nằm trong khung sửa.
  await expect(page.getByTestId('reading-use-preview')).toHaveCount(0);
  await expect(page.getByTestId('reading-editor-text')).toContainText('green beans');
  await page.getByTestId('reading-screen-read').click();
  await expect(page.getByTestId('reading-current')).toContainText('green beans');
  await expect(page.getByTestId('reading-label')).toBeVisible();
});

test('"Viết lại": hai bản cạnh nhau, chỉ thay khi chọn "Dùng bản mới"', async ({ page }) => {
  const ai = await fakeAi(page, {
    scores: [
      [9, 7, 9],
      [9, 9, 9],
    ],
  });
  await newReading(page);
  await page.getByTestId('reading-compose').click();
  await agree(page);
  await page.getByTestId('reading-rewrite-note').fill('thêm câu bị động');
  await page.getByTestId('reading-rewrite').click();

  const compare = page.getByTestId('reading-compare');
  await expect(compare).toContainText('Chọn bản nào?');
  await expect(compare).toContainText('tiêu chí 2');
  await expect(compare).toContainText('green beans');
  await expect(compare.locator('mark').first()).toBeVisible();
  await compare.getByLabel('Tô chỗ khác nhau').uncheck();
  await expect(compare.locator('mark')).toHaveCount(0);
  expect(ai.sent.rewrite[0]).toMatchObject({ note: 'thêm câu bị động', genre: 'info' });

  await page.getByTestId('reading-keep-old').click();
  await expect(compare).toHaveCount(0);
  await expect(page.getByTestId('reading-current')).not.toContainText('green beans');

  await page.getByTestId('reading-rewrite').click();
  await page.getByTestId('reading-use-new').click();
  await expect(compare).toHaveCount(0);
  await expect(page.getByTestId('reading-current')).toContainText('green beans');
  // Còn là bản xem trước: chưa thành bài đọc.
  await expect(page.getByTestId('reading-use-preview')).toBeVisible();
});

/** Một mục Reading đã lưu (có bài đọc và Nguồn) của giáo viên một trường mới. */
async function savedReading() {
  const s = await freshSchool();
  const gv = await as(s.teacher.email);
  const title = `Bài đọc ${Math.random().toString(36).slice(2, 8)}`;
  const item = await gv.post('/lib/items', { kind: 'reading', title });
  await gv.put(`/lib/items/${item.id}/interactive`, {
    data: {
      v: 3,
      materials: [{ id: 'm1', type: 'paste', name: 'Dán chữ', text: MATERIAL }],
      images: [],
      source: 'BBC, 2026',
      blocks: textToBlocks(FIRST),
      vocab: [],
    },
  });
  return { s, gv, id: item.id as string, title };
}

test('trang mục: "Chưa chấm", "Chấm bài" qua hộp chọn; trình duyệt thì nhắc, không chặn', async ({
  page,
}) => {
  const k = await savedReading();
  await loginPage(page, k.s.teacher.email);
  await page.goto(`/#/thu-vien/${k.id}`);
  const card = page.getByTestId('res-grade');
  await expect(card.getByTestId('reading-grade-chip')).toHaveText('Chưa chấm');
  // Máy chủ thật chưa có điểm: hộp trình duyệt nhắc, vẫn gửi được.
  await page.getByRole('tab', { name: 'Chia sẻ' }).click();
  await page.getByTestId('res-submit').click();
  const box = page.getByRole('alertdialog');
  await expect(box).toContainText('Bài đọc chưa được chấm.');
  await expect(box.getByRole('button', { name: 'Trình duyệt' })).toBeEnabled();
  await box.getByRole('button', { name: 'Thôi' }).click();

  const ai = await fakeAi(page);
  await page.reload();
  await card.getByTestId('reading-grade-btn').click();
  await page.getByTestId('reading-grade-level').selectOption('B1');
  await page.getByTestId('reading-grade-targets').fill('beans');
  await page.getByTestId('reading-grade-run').click();
  await agree(page);
  await expect(card.getByTestId('reading-grade-chip')).toContainText('Đạt');
  expect(ai.sent.grade[0]).toEqual({ level: 'B1', genre: 'info', targets: ['beans'] });
  await card.getByTestId('reading-grade-chip').click();
  await expect(card.getByTestId('reading-eval')).toContainText('Xem tiêu chí');

  // Điểm cũ: nhắc khi trình duyệt.
  ai.state.current = { ...ai.state.current!, oldText: true };
  await page.reload();
  await expect(card).toContainText('Điểm cũ');
  await page.getByRole('tab', { name: 'Chia sẻ' }).click();
  await page.getByTestId('res-submit').click();
  await expect(box).toContainText('Điểm của bài đọc đã cũ.');
  await box.getByRole('button', { name: 'Trình duyệt' }).click();
  await expect.poll(async () => (await k.gv.get(`/lib/items/${k.id}`)).submit).toBe('wait');
  await k.gv.dispose();
});

test('Kiểm duyệt: cột Cấp · Thể loại, Đánh giá; chấm tại chỗ, khung bên phải, duyệt', async ({
  page,
}) => {
  const seed = await seedOnce();
  const k = await savedReading();
  await k.gv.post(`/lib/items/${k.id}/submit`);
  const ai = await fakeAi(page, { scores: [[5, 7, 9]] });
  // Hàng chờ thật, gắn thêm kết quả chấm giả cho mục này.
  await page.route('**/api/v1/lib/queue', async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    for (const x of json.submitted)
      if (x.id === k.id) x.reading = { level: 'A2', genre: 'info', grade: ai.state.current };
    return route.fulfill({ response, json });
  });
  await loginPage(page, seed.academic);
  await page.goto('/#/kiem-duyet');
  await page.getByTestId('review-submitted').waitFor();
  await page.getByTestId('lib-search').fill(k.title);
  const row = page.locator(`[data-testid="review-item"][data-id="${k.id}"]`);
  await expect(page.getByRole('columnheader', { name: 'Cấp · Thể loại' })).toBeVisible();
  await expect(row).toContainText('A2 · info');
  await expect(row.getByTestId('reading-grade-chip')).toHaveText('Chưa chấm');

  await row.getByTestId('review-grade').click();
  await page.getByTestId('reading-grade-run').click();
  await agree(page);
  const chip = row.getByTestId('reading-grade-chip');
  await expect(chip).toContainText('Chưa đạt');
  // Chấm xong thì khung bên phải tự mở; bấm ô đánh giá để đóng, mở.
  const side = page.getByTestId('review-grade-side');
  await expect(side).toBeVisible();
  await chip.click();
  await expect(side).toHaveCount(0);
  await chip.click();
  await expect(side.getByTestId('review-look')).toContainText('Cần xem trước:');
  await side.getByTestId('review-grade-read').click();
  const drawer = page.getByTestId('review-drawer');
  await expect(drawer.getByTestId('reading-grade-box')).toContainText('Xem tiêu chí');
  await drawer.getByRole('button', { name: 'Đóng' }).click();
  await side.getByTestId('review-side-approve').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Duyệt' }).click();
  await expect(row).toHaveCount(0);
  await k.gv.dispose();
});

/** Cài đặt › Dạng bài giả ở trình duyệt: tiêu chí là của cả máy chủ thử nên không ghi thật. */
async function fakeSettings(page: Page) {
  const sent = { put: [] as any[], tries: [] as any[] };
  const versions: any[] = [];
  let now = DEFAULT_CRITERIA;
  const state = () => ({
    criteria: now,
    isDefault: now === DEFAULT_CRITERIA,
    versions,
    serverModel: 'mo-hinh-thu',
  });
  await page.route('**/api/v1/sys/settings/reading', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: state() });
    const body = route.request().postDataJSON();
    sent.put.push(body);
    now = body.section
      ? { ...now, [body.section]: DEFAULT_CRITERIA[body.section as 'question'] }
      : (body.criteria ?? DEFAULT_CRITERIA);
    versions.unshift({
      id: `v${versions.length}`,
      at: Date.now(),
      by: 'Quản trị',
      criteria: now,
    });
    return route.fulfill({ json: state() });
  });
  await page.route('**/api/v1/sys/settings/reading/try', (route) => {
    const body = route.request().postDataJSON();
    sent.tries.push(body);
    if (body.what === 'quiz')
      return route.fulfill({
        json: {
          questions: [
            {
              id: 'q1',
              q: body.criteria ? 'Câu của bản sửa?' : 'Câu của bản dùng?',
              options: ['a', 'b', 'c', 'd'],
              answer: 0,
            },
          ],
        },
      });
    const grade = gradeFor(textToBlocks(body.text), body.criteria ? [5, 5, 5] : [9, 9, 9]);
    return route.fulfill({ json: { grade } });
  });
  await seedOnce();
  await loginPage(page, 'admin@thu.local');
  await page.goto('/#/he-thong/cai-dat');
  await page.getByRole('tab', { name: 'Dạng bài' }).click();
  await expect(page.getByTestId('sys-reading-section-score')).toBeVisible();
  return sent;
}

test('Dạng bài: bốn mục, lưu, "Tiêu chí mặc định" theo mục, dùng lại bản cũ', async ({ page }) => {
  const sent = await fakeSettings(page);
  for (const s of ['write', 'genre', 'score', 'question'])
    await expect(page.getByTestId(`sys-reading-section-${s}`)).toBeVisible();
  const save = page.getByTestId('sys-reading-save');
  const state = page.getByTestId('sys-reading-state');
  await expect(state).toContainText('mặc định');
  await expect(save).toBeDisabled();
  await expect(page.getByTestId('sys-reading-locked')).toBeVisible();

  // Một thẻ mở mỗi lúc.
  await expect(page.getByTestId('db-name-c1')).toBeVisible();
  await page.getByTestId('db-card-c2').getByRole('button').first().click();
  await expect(page.getByTestId('db-name-c1')).toHaveCount(0);
  await page.getByTestId('db-name-c2').fill('Tên mới');
  await expect(state).toContainText('chưa lưu');
  await page.getByTestId('sys-reading-section-question').click();
  await page.getByTestId('db-question-rules').fill('Quy tắc riêng.');
  await save.click();
  const box = page.getByRole('alertdialog');
  await box.getByRole('button', { name: 'Lưu' }).click();
  await expect(save).toBeDisabled();
  expect(sent.put[0].criteria.score.items[1].name).toBe('Tên mới');
  expect(sent.put[0].criteria.question.rules).toBe('Quy tắc riêng.');

  await page.getByTestId('sys-reading-default').click();
  await box.getByRole('button', { name: 'Dùng mặc định' }).click();
  await expect(page.getByTestId('db-question-rules')).toHaveValue(DEFAULT_CRITERIA.question.rules);
  expect(sent.put[1]).toEqual({ section: 'question' });
  // Mục khác giữ phần đã sửa.
  await page.getByTestId('sys-reading-section-score').click();
  await expect(page.getByTestId('db-card-c2')).toContainText('Tên mới');

  await page.getByTestId('sys-reading-versions').click();
  await page.getByTestId('sys-reading-reuse').click();
  await box.getByRole('button', { name: 'Dùng', exact: true }).click();
  await expect.poll(() => sent.put.length).toBe(3);
  expect(sent.put[2].criteria.question.rules).toBe('Quy tắc riêng.');
});

test('Dạng bài, "Thử": chấm và câu hỏi của hai bản cạnh nhau, không lưu', async ({ page }) => {
  const sent = await fakeSettings(page);
  await page.getByTestId('sys-reading-try-open').click();
  await page.getByTestId('sys-reading-sample').fill(MATERIAL);
  await page.getByTestId('sys-reading-run').click();
  await agree(page);
  const tried = page.getByTestId('sys-reading-tried');
  await expect(tried.getByRole('region', { name: 'Bản đang dùng' })).toContainText('Đạt');
  await expect(tried.getByRole('region', { name: 'Bản đang sửa' })).toContainText('Chưa đạt');
  expect(sent.tries.map((t) => [t.what, !!t.criteria]).sort()).toEqual([
    ['grade', false],
    ['grade', true],
  ]);

  await page.getByTestId('sys-reading-section-question').click();
  await page.getByTestId('sys-reading-try-open').click();
  await page.getByTestId('sys-reading-sample').fill(MATERIAL);
  await page.getByTestId('sys-reading-run').click();
  await expect(tried).toContainText('Câu của bản dùng?');
  await expect(tried).toContainText('Câu của bản sửa?');
  expect(sent.put).toHaveLength(0);
});
