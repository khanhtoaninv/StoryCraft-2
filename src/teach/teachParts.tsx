// Phần nhỏ dùng chung của ngăn Quản lớp (mốc 13a): avatar tròn có chữ cái đầu.
import type { ReactNode } from 'react';
import { hue, initials } from './teachLogic';

export function TAv({
  i,
  name,
  small,
  children,
}: {
  i: number;
  name: string;
  small?: boolean;
  children?: ReactNode;
}) {
  return (
    <span
      className={`tw-av${small ? ' tw-av--sm' : ''}`}
      style={{ background: hue(i) }}
      aria-hidden="true"
    >
      {initials(name)}
      {children}
    </span>
  );
}
