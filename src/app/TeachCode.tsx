// Mã buổi trên thanh đầu của màn dạy: nút luôn hiện mã, bấm thì mở mã QR cỡ lớn để học sinh quét. Không đặt ô
// nổi trên khung để không che menu của khung (SPEC §11.8 "Vận hành: khung hiển thị").
import { useEffect, useState } from 'react';
import { sessionLink } from '../core/rosterRules';
import { Qr } from './QrCode';
import './ops.css';

export function TeachCode({ code, joined }: { code: string; joined: number }) {
  const [open, setOpen] = useState(false);
  // Esc đóng mã QR trước, chưa thoát màn dạy.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setOpen(false);
    };
    addEventListener('keydown', onKey, true);
    return () => removeEventListener('keydown', onKey, true);
  }, [open]);
  return (
    <div className="teach-code" data-testid="shell-code">
      <button
        type="button"
        className="ui-btn ui-btn--line"
        aria-expanded={open}
        title={open ? 'Đóng mã QR' : 'Hiện mã QR'}
        data-testid="code-toggle"
        onClick={() => setOpen(!open)}
      >
        Mã buổi
        <b className="acc-code" data-testid="session-code">
          {code}
        </b>
      </button>
      {open && (
        <div className="teach-code__pop" role="dialog" aria-label="Mã QR của buổi">
          <Qr text={sessionLink(location.origin, code)} width={280} testId="session-qr" />
          <b className="acc-code">{code}</b>
          <small data-testid="code-joined">Đã vào {joined}</small>
        </div>
      )}
    </div>
  );
}
