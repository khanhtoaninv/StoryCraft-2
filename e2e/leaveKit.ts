// "Thoát" ở màn sửa tài nguyên về Thư viện (0.13.13), đúng thư mục; kiểm thử cần xem tiếp mục vừa sửa thì mở lại trang xem.
import { expect, type Page } from './fixtures';

/** Bấm "Thoát": về Thư viện; `again` mở lại trang xem của mục để kiểm tiếp (mặc định có). */
export async function exitToLibrary(page: Page, again = true) {
  const id = /#\/thu-vien\/([\w-]+)\/sua$/.exec(page.url())?.[1];
  await page.getByTestId('edit-exit').click();
  await expect(page).toHaveURL(/#\/kho\//);
  if (again && id) {
    await page.goto(`/#/thu-vien/${id}`);
    await expect(page).toHaveURL(/#\/thu-vien\/[\w-]+$/);
  }
}
