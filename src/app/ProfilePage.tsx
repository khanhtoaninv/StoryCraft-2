// Trang hồ sơ kiểu CV (0.12.171), dùng cho mọi vai (Admin, Học vụ, Vận hành / Quản lý, Giáo viên). Cột trái: ảnh đại diện lớn
// (tải lên, kéo thả, dán), vai, trường, thống kê. Cột phải: ô sửa được (họ tên, tên hiển thị, số điện thoại, múi giờ, giới thiệu
// ngắn) và ô chỉ đọc (email, vai, ngày tạo, đăng nhập gần nhất). Mình sửa hồ sơ mình; Admin sửa của mọi người (máy chủ kiểm).
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { api, ROLE_NAME, type SchoolRole } from '../core/apiClient';
import { toast } from '../ui/overlay';
import { refreshMe } from './accountState';
import { Denied, NeedLogin, Shell } from './AccountShell';
import { setAvatarOf } from './avatarStore';
import { Avatar, Card } from './OpsKit';

export interface Profile {
  id: string;
  email: string;
  name: string;
  displayName: string;
  phone: string;
  timezone: string;
  bio: string;
  avatar: string | null;
  status: string;
  authKind: string;
  mustChange: boolean;
  admin: boolean;
  academic: boolean;
  createdAt: number;
  lastLoginAt: number | null;
  schools: { id: string; name: string; roles: SchoolRole[] }[];
  stats: { resources: number };
  self: boolean;
}

const ZONES = [
  'Asia/Ho_Chi_Minh',
  'Asia/Bangkok',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Europe/London',
  'America/New_York',
  'UTC',
];
const when = (t: number | null) => (t === null ? '—' : new Date(t).toLocaleString('vi-VN'));

/** Thu ảnh về hình vuông 256 px (cắt giữa), JPEG: đủ nhỏ để gửi thẳng trong hồ sơ. */
export async function squareAvatar(file: Blob, side = 256): Promise<string> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(bmp.width, bmp.height);
  const cv = document.createElement('canvas');
  cv.width = cv.height = side;
  const g = cv.getContext('2d');
  if (!g) throw new Error('Trình duyệt không xử lý được ảnh.');
  g.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, side, side);
  bmp.close();
  return cv.toDataURL('image/jpeg', 0.85);
}

export function roleLabels(p: Pick<Profile, 'admin' | 'academic' | 'schools'>): string[] {
  const out: string[] = [];
  if (p.admin) out.push('Admin');
  if (p.academic) out.push('Học vụ');
  const roles = new Set(p.schools.flatMap((s) => s.roles));
  if (roles.has('ops')) out.push('Vận hành');
  if (roles.has('teacher')) out.push('Giáo viên');
  return out;
}

/** Nội dung hồ sơ của `uid` (`me` hoặc mã tài khoản). `aside` nối dưới cột trái, `below` nối dưới cột phải. */
export function ProfileBody({
  uid,
  aside,
  below,
}: {
  uid: string;
  aside?: ReactNode;
  below?: ReactNode;
}) {
  const [p, setP] = useState<Profile | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [f, setF] = useState({ name: '', displayName: '', phone: '', timezone: '', bio: '' });
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const apply = (r: Profile) => {
    setP(r);
    setF({
      name: r.name,
      displayName: r.displayName,
      phone: r.phone,
      timezone: r.timezone,
      bio: r.bio,
    });
  };
  useEffect(() => {
    let stale = false;
    void api<Profile>('GET', `/profile/${encodeURIComponent(uid)}`).then((r) => {
      if (stale) return;
      if (r.ok) apply(r.data);
      else setErr(r.message);
    });
    return () => {
      stale = true;
    };
  }, [uid]);
  const save = async (patch: Record<string, unknown>, done: string) => {
    if (!p) return;
    setBusy(true);
    const r = await api<Profile>('PATCH', `/profile/${encodeURIComponent(p.id)}`, patch);
    setBusy(false);
    if (!r.ok) return toast(r.message, 'error');
    apply(r.data);
    setAvatarOf(r.data.id, r.data.avatar);
    if (r.data.self) void refreshMe();
    toast(done);
  };
  const pickImage = async (blob: Blob | null | undefined) => {
    if (!blob || !blob.type.startsWith('image/')) return;
    try {
      await save({ avatar: await squareAvatar(blob) }, 'Đã đổi ảnh đại diện.');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Không đọc được ảnh.', 'error');
    }
  };
  // Dán ảnh (Ctrl+V) khi đang ở trang hồ sơ.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const img = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith('image/'));
      if (img) {
        e.preventDefault();
        void pickImage(img);
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  });
  if (err) return <Denied title="Hồ sơ" message={err} />;
  if (!p) return <p className="acc-muted">Đang tải…</p>;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save(f, 'Đã lưu hồ sơ.');
  };
  const shown = p.displayName || p.name;
  return (
    <div className="prof" data-testid="profile">
      <div className="prof__side">
        <Card testId="profile-card">
          <div
            className={over ? 'prof__photo prof__photo--over' : 'prof__photo'}
            data-testid="profile-avatar"
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              void pickImage(e.dataTransfer.files[0]);
            }}
          >
            <Avatar name={shown} size={120} src={p.avatar} />
            <span className="acc-row">
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={busy}
                onClick={() => file.current?.click()}
              >
                Tải ảnh lên
              </button>
              {p.avatar && (
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  disabled={busy}
                  onClick={() => void save({ avatar: null }, 'Đã bỏ ảnh đại diện.')}
                >
                  Bỏ ảnh
                </button>
              )}
            </span>
            <input
              ref={file}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              data-testid="profile-file"
              onChange={(e) => {
                void pickImage(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>
          <h2 className="acc-h2 prof__name" data-testid="profile-name">
            {shown}
          </h2>
          <p className="prof__chips">
            {roleLabels(p).map((r) => (
              <span key={r} className="acc-chip">
                {r}
              </span>
            ))}
          </p>
        </Card>
        <Card title="Trường">
          {p.schools.length ? (
            <ul className="acc-list" data-testid="profile-schools">
              {p.schools.map((s) => (
                <li key={s.id}>
                  <b>{s.name}</b>{' '}
                  <span className="acc-muted">({s.roles.map((r) => ROLE_NAME[r]).join(', ')})</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="acc-muted">Chưa thuộc trường nào.</p>
          )}
        </Card>
        <Card title="Thống kê">
          <p data-testid="profile-stats">
            <b>{p.stats.resources}</b> tài nguyên trong Thư viện
          </p>
        </Card>
        {aside}
      </div>
      <div className="prof__main">
        <form className="acc-card acc-form" onSubmit={submit} data-testid="profile-form">
          <h2 className="acc-h2">Thông tin cá nhân</h2>
          <label className="acc-field">
            <span>Họ tên</span>
            <input
              className="ui-input"
              value={f.name}
              maxLength={80}
              required
              data-testid="profile-f-name"
              onChange={(e) => setF({ ...f, name: e.target.value })}
            />
          </label>
          <label className="acc-field">
            <span>Tên hiển thị</span>
            <input
              className="ui-input"
              value={f.displayName}
              maxLength={40}
              placeholder="Để trống thì dùng họ tên"
              data-testid="profile-f-display"
              onChange={(e) => setF({ ...f, displayName: e.target.value })}
            />
          </label>
          <label className="acc-field">
            <span>Số điện thoại</span>
            <input
              className="ui-input"
              type="tel"
              value={f.phone}
              maxLength={30}
              data-testid="profile-f-phone"
              onChange={(e) => setF({ ...f, phone: e.target.value })}
            />
          </label>
          <label className="acc-field">
            <span>Múi giờ</span>
            <input
              className="ui-input"
              list="profile-zones"
              value={f.timezone}
              placeholder="Asia/Ho_Chi_Minh"
              data-testid="profile-f-tz"
              onChange={(e) => setF({ ...f, timezone: e.target.value })}
            />
            <datalist id="profile-zones">
              {ZONES.map((z) => (
                <option key={z} value={z} />
              ))}
            </datalist>
          </label>
          <label className="acc-field">
            <span>Giới thiệu ngắn</span>
            <textarea
              className="ui-input"
              rows={3}
              maxLength={300}
              value={f.bio}
              data-testid="profile-f-bio"
              onChange={(e) => setF({ ...f, bio: e.target.value })}
            />
          </label>
          <div className="acc-row">
            <button type="submit" className="ui-btn ui-btn--primary" disabled={busy}>
              Lưu hồ sơ
            </button>
          </div>
        </form>
        <Card title="Thông tin hệ thống" testId="profile-readonly">
          <dl className="prof__dl">
            <dt>Email</dt>
            <dd>{p.email}</dd>
            <dt>Vai trò</dt>
            <dd>{roleLabels(p).join(', ') || '—'}</dd>
            <dt>Loại tài khoản</dt>
            <dd>{p.authKind === 'google' ? 'Google' : 'Mật khẩu'}</dd>
            {p.mustChange && (
              <>
                <dt>Mật khẩu</dt>
                <dd data-testid="profile-must-change">Chờ đổi mật khẩu</dd>
              </>
            )}
            <dt>Ngày tạo</dt>
            <dd>{when(p.createdAt)}</dd>
            <dt>Đăng nhập gần nhất</dt>
            <dd>{when(p.lastLoginAt)}</dd>
          </dl>
        </Card>
        {below}
      </div>
    </div>
  );
}

/** Trang `#/ho-so/:uid`: Admin xem / sửa hồ sơ một tài khoản. */
export function ProfilePage({ uid }: { uid: string }) {
  return (
    <NeedLogin title="Hồ sơ">
      {() => (
        <Shell
          title="Hồ sơ tài khoản"
          crumbs={[{ label: 'Tài khoản', href: '#/he-thong/tai-khoan' }]}
        >
          <ProfileBody uid={uid} />
        </Shell>
      )}
    </NeedLogin>
  );
}
