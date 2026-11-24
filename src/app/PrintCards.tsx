// In thẻ đăng nhập học sinh (mốc 11 đợt 3, mốc 12 đợt 6; SPEC §15): tên, trường, lớp, PIN, QR (trường + mã
// học sinh, P6; không chứa PIN). Thẻ dùng mọi buổi của mọi lớp trong trường: vào buổi bằng mã buổi trên màn
// giáo viên, rồi quét thẻ thay cho chọn tên. Trang A4, 8 thẻ / trang.
import { useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { cardLink } from '../core/rosterRules';
import { Shell } from './AccountShell';
import { getCardJob } from './cardsState';

/** Mã QR (vẽ trên canvas); `data-link` giữ chữ để kiểm. */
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

export function PrintCards() {
  const job = getCardJob();
  if (!job)
    return (
      <Shell title="In thẻ đăng nhập">
        <p className="acc-msg">
          Không có thẻ để in. PIN chỉ hiện ngay sau khi tạo hoặc đặt lại; mở lại trang lớp và chọn
          "In lại thẻ cả lớp".
        </p>
      </Shell>
    );
  return (
    <Shell title={job.className ? `Thẻ đăng nhập lớp ${job.className}` : 'Thẻ đăng nhập'}>
      <div className="acc-row cards-tools">
        <button type="button" className="ui-btn ui-btn--primary" onClick={() => window.print()}>
          In {job.students.length} thẻ
        </button>
        <button type="button" className="ui-btn ui-btn--line" onClick={() => history.back()}>
          Quay lại
        </button>
      </div>
      <div className="cards" data-testid="cards">
        {job.students.map((s) => (
          <article key={s.id} className="card-login" data-testid="login-card">
            <div className="card-login__text">
              <div className="card-login__school">{job.schoolName}</div>
              <div className="card-login__name">{s.name}</div>
              {job.className && <div>Lớp {job.className}</div>}
              <div className="acc-muted">Vào buổi: mã buổi trên màn hình giáo viên</div>
              <div>
                PIN{' '}
                <b className="acc-code" data-testid="card-pin">
                  {s.pin}
                </b>
              </div>
            </div>
            <Qr text={cardLink(location.origin, job.schoolId, s.id)} />
          </article>
        ))}
      </div>
    </Shell>
  );
}
