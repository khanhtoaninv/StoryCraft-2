// "Chia sẻ ảnh" gửi phụ huynh (màn 15): vẽ thẻ nhận xét của một em thành ảnh PNG ngay trên trình duyệt (không
// qua máy chủ); máy có bảng chia sẻ của hệ thống thì mở, không thì tải tệp về. Màu lấy từ token UI.

export interface ShareLine {
  label: string;
  text: string;
}

const W = 1080;
const PAD = 72;

/** Ngắt chữ theo bề rộng. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const out: string[] = [];
  for (const part of text.split('\n')) {
    let line = '';
    for (const word of part.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > width) {
        out.push(line);
        line = word;
      } else line = next;
    }
    out.push(line);
  }
  return out;
}

export async function drawShareCard(title: string, sub: string, lines: ShareLine[]): Promise<Blob> {
  const css = getComputedStyle(document.documentElement);
  const token = (name: string) => css.getPropertyValue(`--ui-${name}`).trim();
  const font = token('font') || 'sans-serif';
  await document.fonts?.ready;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = 10;
  let ctx = canvas.getContext('2d')!;
  ctx.font = `400 36px ${font}`;
  const blocks = lines.map((l) => ({ label: l.label, rows: wrap(ctx, l.text, W - PAD * 2) }));
  const height = PAD * 2 + 150 + blocks.reduce((n, b) => n + 60 + b.rows.length * 52, 0);
  canvas.height = height;
  ctx = canvas.getContext('2d')!;
  ctx.textBaseline = 'top';
  ctx.fillStyle = token('surface');
  ctx.fillRect(0, 0, W, height);
  ctx.fillStyle = token('text');
  ctx.font = `700 60px ${font}`;
  ctx.fillText(title, PAD, PAD, W - PAD * 2);
  ctx.fillStyle = token('textMuted');
  ctx.font = `400 34px ${font}`;
  ctx.fillText(sub, PAD, PAD + 84, W - PAD * 2);
  let y = PAD + 160;
  for (const b of blocks) {
    ctx.fillStyle = token('textMuted');
    ctx.font = `600 30px ${font}`;
    ctx.fillText(b.label, PAD, y);
    y += 44;
    ctx.fillStyle = token('text');
    ctx.font = `400 36px ${font}`;
    for (const row of b.rows) {
      ctx.fillText(row, PAD, y);
      y += 52;
    }
    y += 16;
  }
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Không tạo được ảnh.'))),
      'image/png',
    ),
  );
}

/** Chia sẻ qua hệ thống nếu được; không thì tải về. Trả cách đã làm. */
export async function shareOrDownload(blob: Blob, name: string): Promise<'shared' | 'saved'> {
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'shared';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'saved';
}
