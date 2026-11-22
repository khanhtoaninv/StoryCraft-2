// In thẻ đăng nhập học sinh (mốc 11 đợt 3, SPEC §15): tên, lớp, mã lớp, PIN, QR (link mở màn học sinh
// điền sẵn lớp và tên, không chứa PIN, Q6). Trang A4, 8 thẻ / trang; bấm "In" mở hộp in của trình duyệt.
import { useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { learnLink } from '../core/rosterRules';
import { Shell } from './AccountShell';
import { getCardJob } from './cardsState';

function Qr({ text }: { text: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current)
      void QRCode.toCanvas(ref.current, text, { margin: 1, width: 132, errorCorrectionLevel: 'M' });
  }, [text]);
  return <canvas ref={ref} className="card-qr" data-testid="card-qr" data-link={text} />;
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
    <Shell title={`Thẻ đăng nhập lớp ${job.className}`}>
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
              <div>Lớp {job.className}</div>
              <div>
                Mã lớp <b className="acc-code">{job.joinCode}</b>
              </div>
              <div>
                PIN{' '}
                <b className="acc-code" data-testid="card-pin">
                  {s.pin}
                </b>
              </div>
            </div>
            <Qr text={learnLink(location.origin, job.joinCode, s.id)} />
          </article>
        ))}
      </div>
    </Shell>
  );
}
