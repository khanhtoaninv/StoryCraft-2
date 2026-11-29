// Dùng chung màn sửa và màn Dạy PDF (SPEC §11.7 "PDF"): mở tệp, đọc cỡ trang, vẽ một trang ra canvas.
import { useEffect, useRef, useState } from 'react';
import { openPdf, PdfLocked, type PageInfo, type PdfFile } from './pdfRender';

/** Mở tệp PDF tại `url`; đóng khi đổi hoặc rời màn. */
export function usePdf(url: string | null) {
  const [file, setFile] = useState<PdfFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!url) return;
    let off = false;
    let opened: PdfFile | null = null;
    openPdf(url)
      .then((f) => {
        if (off) return f.destroy();
        opened = f;
        setFile(f);
        setError(null);
      })
      .catch((e: Error) => {
        if (!off) setError(e instanceof PdfLocked ? 'Tệp PDF có khóa bảo vệ.' : e.message);
      });
    return () => {
      off = true;
      opened?.destroy();
      setFile(null);
    };
  }, [url]);
  return { file, error };
}

/** Cỡ trang `n` (điểm); null khi chưa đọc xong. */
export function usePageInfo(file: PdfFile | null, n: number | null) {
  const [got, setGot] = useState<{ file: PdfFile; n: number; info: PageInfo } | null>(null);
  useEffect(() => {
    if (!file || !n) return;
    let off = false;
    void file.info(n).then((info) => {
      if (!off) setGot({ file, n, info });
    });
    return () => {
      off = true;
    };
  }, [file, n]);
  return got && got.file === file && got.n === n ? got.info : null;
}

/** Số điểm ảnh tối đa của một canvas (giữ bộ nhớ vừa phải trên máy lớp yếu). */
const MAX_PIXELS = 12_000_000;

/**
 * Một trang PDF vẽ ở bề rộng `width` (px CSS). `boost` > 1: vẽ nét hơn để phóng (CSS giữ nguyên; trang được
 * phóng bằng `transform` ở ngoài).
 */
export function PageCanvas({
  file,
  n,
  width,
  boost = 1,
  className,
}: {
  file: PdfFile;
  n: number;
  width: number;
  boost?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || width < 10) return;
    const base = Math.min(window.devicePixelRatio || 1, 2) * boost;
    const info = file.info(n);
    let job: { done: Promise<void>; cancel(): void } | null = null;
    let off = false;
    void info.then((i) => {
      if (off) return;
      const px = width * base * ((width * i.h) / i.w) * base;
      const dpr = px > MAX_PIXELS ? base * Math.sqrt(MAX_PIXELS / px) : base;
      job = file.render(n, el, width, dpr);
      void job.done.catch(() => undefined);
    });
    return () => {
      off = true;
      job?.cancel();
    };
  }, [file, n, width, boost]);
  return <canvas ref={ref} className={className} />;
}
