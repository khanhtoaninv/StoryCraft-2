// Mốc 9 đợt 1: bộ đếm bước thao tác dựng bài (DE-XUAT-KE-HOACH-MOC-9.md, Tự quyết T1–T3).
// Bộ đếm nằm hoàn toàn ở phía kiểm: tiêm vào trang bằng addInitScript, nên bản build thật của app
// không có dòng mã đếm nào (T2).
//
// Một bước (T1) = một lần bấm chuột (kể cả bắt đầu kéo), một phím tắt, hoặc một lần chọn trong hộp
// thoại của hệ điều hành / danh sách thả gốc (chọn tệp, chọn mục trong <select>). Gõ nội dung đếm
// riêng là "lần gõ" (mỗi lần nhập liền vào một ô). "Đổi Panel" là số bấm rơi vào điều hướng của Panel
// (đường dẫn cấp, mở / gập mục, thẻ): đã nằm trong số bấm, ghi riêng để thấy.
import { appendFileSync, mkdirSync } from 'node:fs';
import type { Locator, Page } from '@playwright/test';

/* eslint-disable @typescript-eslint/no-explicit-any -- bộ đếm sống trên window của trang kiểm */

export interface Steps {
  /** Số bấm chuột (pointerdown nút chính). */
  clicks: number;
  /** Số phím tắt (phím không phải nhập chữ, hoặc có Ctrl / Alt / Meta). */
  keys: number;
  /** Số lần chọn trong hộp thoại hệ điều hành hoặc danh sách thả gốc. */
  picks: number;
  /** Số lần nhập nội dung (mỗi lần nhập liền vào một ô). */
  typed: number;
  /** Số bấm vào điều hướng của Panel (đã tính trong clicks). */
  panel: number;
  /** Tổng bước = clicks + keys + picks. */
  steps: number;
}

/** Nơi ghi số đo (mỗi thao tác một dòng), để chép vào docs/DO-BUOC-MOC-9.md. */
export const STEP_LOG = 'test-results/do-buoc.jsonl';

/** Gắn bộ đếm vào trang (gọi trước lần mở trang đầu tiên của kiểm). */
export async function installStepCounter(page: Page) {
  await page.addInitScript(() => {
    const w = window as any;
    const c = { clicks: 0, keys: 0, picks: 0, typed: 0, panel: 0 };
    let lastInput: EventTarget | null = null;
    w.__scSteps = c;
    const editable = (t: EventTarget | null) => {
      const el = t as HTMLElement | null;
      if (!el || !el.tagName) return false;
      if (el.isContentEditable) return true;
      if (el.tagName === 'TEXTAREA') return true;
      if (el.tagName !== 'INPUT') return false;
      const type = (el as HTMLInputElement).type;
      return !['checkbox', 'radio', 'button', 'submit', 'range', 'color', 'file'].includes(type);
    };
    const PANEL_NAV =
      '[data-testid="panel"] :is(.panel__crumb button, .ui-section__head, [role="tab"], [aria-expanded])';
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        c.clicks++;
        lastInput = null;
        const t = e.target as Element | null;
        if (t?.closest?.(PANEL_NAV)) c.panel++;
      },
      true,
    );
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.repeat || ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
        const mod = e.ctrlKey || e.metaKey || e.altKey;
        if (editable(e.target)) {
          // Trong ô nhập: chỉ phím có Ctrl / Alt / Meta, Esc, Tab là phím tắt; còn lại là gõ.
          if (!mod && e.key !== 'Escape' && e.key !== 'Tab') return;
        }
        c.keys++;
        lastInput = null;
      },
      true,
    );
    window.addEventListener(
      'input',
      (e) => {
        if (!editable(e.target)) return;
        if (e.target !== lastInput) c.typed++;
        lastInput = e.target;
      },
      true,
    );
  });
}

/** Đặt bộ đếm về 0 (gọi ngay trước khi bắt đầu thao tác cần đo). */
export const resetSteps = (page: Page) =>
  page.evaluate(() => {
    const c = (window as any).__scSteps;
    if (!c) throw new Error('chưa gắn bộ đếm bước (installStepCounter)');
    Object.assign(c, { clicks: 0, keys: 0, picks: 0, typed: 0, panel: 0 });
  });

export async function readSteps(page: Page): Promise<Steps> {
  const c = await page.evaluate(() => ({ ...(window as any).__scSteps }));
  return { ...c, steps: c.clicks + c.keys + c.picks };
}

const addPick = (page: Page) =>
  page.evaluate(() => {
    (window as any).__scSteps.picks++;
  });

/** Chọn một mục trong <select> gốc như người dùng: bấm mở (1 bấm) rồi chọn (1 lần chọn). */
export async function pickOption(select: Locator, value: string | { label: string }) {
  await select.click();
  await select.selectOption(value);
  await addPick(select.page());
}

/** Bấm nút mở hộp chọn tệp (1 bấm) rồi chọn tệp trong hộp thoại hệ điều hành (1 lần chọn). */
export async function chooseFile(
  page: Page,
  trigger: Locator,
  file: { name: string; mimeType: string; buffer: Buffer },
) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), trigger.click()]);
  await chooser.setFiles(file);
  await addPick(page);
}

/** Ghi số đo một thao tác vào tệp nhật ký đo. */
export function logSteps(op: string, runs: Steps[]) {
  try {
    mkdirSync('test-results', { recursive: true });
    appendFileSync(STEP_LOG, JSON.stringify({ op, runs }) + '\n');
  } catch {
    /* chỉ là số liệu */
  }
}
