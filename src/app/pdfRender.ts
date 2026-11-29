// Vẽ trang PDF và lấy chữ thật (SPEC §11.7 "PDF"): `pdfjs-dist` nạp lười, chỉ tải khi mở một PDF. Worker đi cùng
// bản build (`?url`), cùng gốc với app. Tệp lấy bằng `fetch` cùng gốc (có cookie) rồi đưa cho pdf.js dạng byte.
import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from 'pdfjs-dist';
import type { TextBit } from '../core/pdfKit';

type Lib = typeof import('pdfjs-dist');
let lib: Promise<Lib> | null = null;

function load(): Promise<Lib> {
  lib ??= (async () => {
    const [pdfjs, worker] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    return pdfjs;
  })();
  lib.catch(() => (lib = null));
  return lib;
}

export class PdfLocked extends Error {
  constructor() {
    super('Tệp PDF có khóa bảo vệ.');
  }
}

export interface PageInfo {
  /** Bề rộng và bề cao trang đã xoay, đơn vị điểm (1/72 inch). */
  w: number;
  h: number;
}

export interface PdfFile {
  count: number;
  info(n: number): Promise<PageInfo>;
  /** Vẽ trang `n` vào `canvas` với bề rộng `cssWidth` (px CSS) nhân `dpr`; hủy bằng `cancel()`. */
  render(
    n: number,
    canvas: HTMLCanvasElement,
    cssWidth: number,
    dpr?: number,
  ): { done: Promise<void>; cancel(): void };
  /** Chữ thật của trang kèm tọa độ (đơn vị điểm, gốc trên trái, đã xoay). */
  text(n: number): Promise<TextBit[]>;
  destroy(): void;
}

export async function openPdf(url: string): Promise<PdfFile> {
  const pdfjs = await load();
  const res = await fetch(url, { credentials: 'same-origin' });
  if (!res.ok) throw new Error(`Không tải được tệp PDF (${res.status}).`);
  const data = new Uint8Array(await res.arrayBuffer());
  let doc: PDFDocumentProxy;
  const task = pdfjs.getDocument({ data });
  try {
    doc = await task.promise;
  } catch (e) {
    if ((e as { name?: string }).name === 'PasswordException') throw new PdfLocked();
    throw new Error('Không đọc được tệp PDF.', { cause: e });
  }
  const pages = new Map<number, Promise<PDFPageProxy>>();
  const page = (n: number) => {
    let p = pages.get(n);
    if (!p) pages.set(n, (p = doc.getPage(n)));
    return p;
  };
  return {
    count: doc.numPages,
    async info(n) {
      const v = (await page(n)).getViewport({ scale: 1 });
      return { w: v.width, h: v.height };
    },
    render(n, canvas, cssWidth, dpr = window.devicePixelRatio || 1) {
      let task: RenderTask | null = null;
      let off = false;
      const done = (async () => {
        const p = await page(n);
        if (off) return;
        const base = p.getViewport({ scale: 1 });
        const scale = (cssWidth * dpr) / base.width;
        const vp = p.getViewport({ scale });
        canvas.width = Math.round(vp.width);
        canvas.height = Math.round(vp.height);
        canvas.style.width = `${cssWidth}px`;
        canvas.style.height = `${(cssWidth * base.height) / base.width}px`;
        task = p.render({ canvas, viewport: vp });
        try {
          await task.promise;
        } catch (e) {
          if ((e as { name?: string }).name !== 'RenderingCancelledException') throw e;
        }
      })();
      return {
        done,
        cancel() {
          off = true;
          task?.cancel();
        },
      };
    },
    async text(n) {
      const p = await page(n);
      const vp = p.getViewport({ scale: 1 });
      const tc = await p.getTextContent();
      const out: TextBit[] = [];
      for (const it of tc.items) {
        if (!('str' in it) || !it.str.trim()) continue;
        const t = it.transform as number[];
        const [vx, vy] = vp.convertToViewportPoint(t[4]!, t[5]!);
        const fh = Math.hypot(t[2]!, t[3]!);
        out.push({ str: it.str, x: vx, y: vy - fh * 0.8, w: it.width, h: fh });
      }
      return out;
    },
    destroy() {
      pages.clear();
      void task.destroy();
    },
  };
}
