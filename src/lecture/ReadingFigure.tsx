// Khung ảnh minh họa của Reading (SPEC §11.7): đúng tỷ lệ, tâm, độ phóng, bo góc và viền theo công thức chung của
// app, màu viền theo theme. Dùng chung cho khi dạy, màn soạn và bản in.
import type { CSSProperties, ReactNode } from 'react';
import { pictureBox, pictureRatio, type Picture } from '../core/readingKit';
import type { Theme } from '../core/types';
import { HALF_W } from './frame/audioFrame';
import { cropCss } from './ObjectView';
import { colorOf } from './theme';
import './reading-figure.css';

/** Bề rộng cột chữ của bài đọc khi dạy (đơn vị khung): một nửa trừ đệm hai bên. */
export const figureColumn = (theme: Theme) => HALF_W - 2 * theme.tokens.space.md;

export type Framing = Pick<Picture, 'w' | 'h' | 'width' | 'ratio' | 'crop'>;

export function ReadingFigure({
  picture,
  src,
  alt,
  theme,
  scale,
  children,
}: {
  picture: Framing;
  src: string;
  alt: string;
  theme: Theme;
  /** Điểm ảnh trên một đơn vị khung (khi dạy: `u`; màn soạn, in: theo bề rộng cột đang hiện). */
  scale: number;
  /** Phần phủ trên khung (tay cầm của màn soạn). */
  children?: ReactNode;
}) {
  const box = pictureBox(picture, figureColumn(theme));
  const style: CSSProperties = {
    aspectRatio: `${pictureRatio(picture)}`,
    borderRadius: box.radius * scale,
  };
  return (
    <span className="lt-figure" style={style}>
      {/* Phần cắt nằm trong lớp riêng để tay cầm của màn soạn không bị cắt theo. */}
      <span
        className="lt-figure__clip"
        style={{
          borderRadius: box.radius * scale,
          border: `${box.border * scale}px solid ${colorOf(theme, 'line')}`,
        }}
      >
        <img src={src} alt={alt} draggable={false} style={cropCss(picture.crop)} />
      </span>
      {children}
    </span>
  );
}
