import type { PdfRegion } from '../core/pdfKit';

/** Hình tô của ô Tô màu (chữ nhật, tròn, hoặc đa giác tự do khép kín); dùng chung màn soạn và màn Dạy. */
export function PaintShape({ r }: { r: PdfRegion }) {
  if (r.form === 'free' && r.pts && r.pts.length >= 6) {
    const pts: string[] = [];
    for (let i = 0; i + 1 < r.pts.length; i += 2) pts.push(`${r.pts[i]},${r.pts[i + 1]}`);
    return (
      <svg className="pe-paint" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
        <polygon points={pts.join(' ')} fill={r.color} />
      </svg>
    );
  }
  return (
    <span
      className="pe-paint"
      style={{ background: r.color, borderRadius: r.form === 'ellipse' ? '50%' : undefined }}
    />
  );
}

/** Rút gọn đường vẽ tay: bỏ điểm quá gần nhau, tối đa `max` điểm. */
export function thin(pts: { x: number; y: number }[], max: number): { x: number; y: number }[] {
  const out = pts.filter(
    (p, i) => i === 0 || Math.hypot(p.x - pts[i - 1]!.x, p.y - pts[i - 1]!.y) > 0.002,
  );
  if (out.length <= max) return out;
  const k = out.length / max;
  return Array.from({ length: max }, (_, i) => out[Math.floor(i * k)]!);
}
