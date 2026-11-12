import type { ButtonHTMLAttributes } from 'react';
import { Icon, type IconName } from './Icon';
import './ui.css';

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label' | 'title'> & {
  icon: IconName;
  /** Nhãn bắt buộc: dùng cho aria-label và chú thích khi di chuột (SPEC §9.2.5). */
  label: string;
  pressed?: boolean;
};

export function IconButton({ icon, label, pressed, className = '', ...rest }: Props) {
  return (
    <button
      type="button"
      className={`ui-iconbtn ${className}`}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      {...rest}
    >
      <Icon name={icon} />
    </button>
  );
}
