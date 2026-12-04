// Hộp chọn nội dung chung: Học vụ tick mục cha thì mục con tick theo; giáo viên chỉ lấy đúng mục đã tick.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { unitOf } from './m12UiKit';
import { sessionsOn } from './m12Ux';

const ACADEMIC = 'hocvu@thu.local';
const uid = () => Math.random().toString(36).slice(2, 8);

/** Set hai link (cha, con) đang chia sẻ của giáo viên `email`. */
async function sharedSet(email: string, tag: string) {
  const gv = await as(email);
  const link = async (title: string) =>
    (await gv.post('/lib/items', {
      kind: 'link',
      title,
      url: `https://example.com/${uid()}`,
    })) as any;
  const parent = await link(`Cha ${tag}`);
  const child = await link(`Con ${tag}`);
  await gv.put(`/lib/items/${parent.id}/set`, { children: [child.originId], client: 'e2e' });
  await gv.post(`/lib/items/${parent.id}/share`, { shared: true, set: true });
  await gv.dispose();
  return { parent, child };
}

test('Giáo viên: mở Set, tick mục cha chỉ lấy mục cha; xem tại chỗ; bỏ chọn ở chân hộp', async ({
  page,
}) => {
  const s = await freshSchool(['An']);
  const tag = uid();
  const { parent, child } = await sharedSet(s.teacher.email, tag);
  const list = await sessionsOn(s, [2]);
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}?buoi=${list[0].id}`);
  await page.getByRole('tab', { name: 'Bài giảng' }).click();
  await page.getByTestId('items-add').click();
  const box = page.getByTestId('resource-picker');
  // Không dấu vẫn tìm ra chữ có dấu.
  await box.getByTestId('pick-search').fill(tag);
  const row = (id: string) => box.locator(`[data-testid="pick-row"][data-ref="${id}"]`);
  await expect(row(child.id)).toBeVisible();
  await row(parent.id).getByRole('checkbox').check();
  await expect(row(child.id).getByRole('checkbox')).not.toBeChecked();
  await row(child.id).getByRole('checkbox').check();
  await box.getByRole('button', { name: `Bỏ chọn Con ${tag}` }).click();
  // Bấm vào dòng thì khung xem mở (nút "Thêm vào" thay nút "Xem" ở hộp Chọn từ Thư viện).
  await row(parent.id).getByText(`Cha ${tag}`).first().click();
  await expect(box.getByTestId('pick-preview')).toContainText(`Cha ${tag}`);
  // Chân hộp ghim trong màn.
  await expect(box.getByTestId('pick-done')).toBeInViewport();
  await box.getByTestId('pick-done').click();
  await expect(page.getByTestId('item-row')).toHaveCount(1);
});

test('Học vụ: tick mục cha ở "Chung" thì mục con tick theo, báo trước việc chuyển vào Hệ thống', async ({
  page,
}) => {
  const s = await freshSchool();
  const tag = uid();
  const { parent, child } = await sharedSet(s.teacher.email, tag);
  const hv = await as(ACADEMIC);
  const seen = ((await hv.get('/lib/library')) as any[]).filter((x) =>
    [parent.id, child.id].includes(x.id),
  );
  await hv.post('/lib/review/accept', {
    list: seen.map((x) => ({ originId: x.originId, mark: x.mark })),
  });
  const name = `Hộp chọn ${tag}`;
  const made = (await hv.post('/curricula', { name })) as any;
  await hv.put(`/curricula/${made.id}`, {
    name,
    units: [unitOf(`u_${tag}`, [{ name: 'Lesson một', items: [] }])],
  });
  await loginPage(page, ACADEMIC);
  await page.goto('/#/giao-trinh');
  await expect(async () => {
    await page.getByTestId('gt-select').selectOption({ label: name }, { timeout: 2000 });
    await expect(page.getByTestId('gt-select').locator('option:checked')).toHaveText(name, {
      timeout: 2000,
    });
  }).toPass({ timeout: 20_000 });
  await page.getByTestId('gt-lesson-open').first().click();
  await page.getByTestId('gt-tab-lecture').click();
  await page.getByTestId('gt-set-add').click();
  const box = page.getByTestId('lesson-picker');
  await box.getByTestId('pick-tab-public').click();
  await box.getByTestId('pick-search').fill(tag);
  // Dòng dưới tên: ảnh đại diện và tên người tạo, không ghi loại hay ngày.
  await expect(box.getByTestId('res-by').first()).toBeVisible();
  await box.locator(`[data-testid="pick-row"][data-id="${parent.originId}"] input`).check();
  await expect(box.getByTestId('pick-add')).toHaveText('Thêm 2 mục');
  await expect(box.getByTestId('pick-moved')).toContainText('2 mục ở Chung');
  await box.getByTestId('pick-add').click();
  await expect(page.getByTestId('gt-set-item')).toHaveCount(2);
  await hv.del(`/curricula/${made.id}`);
  await hv.dispose();
});
