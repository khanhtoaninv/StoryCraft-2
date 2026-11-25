// Mã QR (vẽ trên canvas) của mã vào buổi Live. Tách khỏi trang in thẻ đăng nhập cũ (`PrintCards`, bỏ ở bản
// 3.2 D11: học sinh không có PIN, không có thẻ đăng nhập).
import { useEffect, useRef } from 'react';
import QRCode from 'qrcode';

/** Mã QR; `data-link` giữ chữ để kiểm. */
export function Qr({
  text,
  width = 132,
  testId = 'card-qr',
}: {
  text: string;
  width?: number;
  testId?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current)
      void QRCode.toCanvas(ref.current, text, { margin: 1, width, errorCorrectionLevel: 'M' });
  }, [text, width]);
  return <canvas ref={ref} className="card-qr" data-testid={testId} data-link={text} />;
}
