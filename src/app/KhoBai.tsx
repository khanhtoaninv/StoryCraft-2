// Kho bài của trường (SPEC §11.3; mốc 11 đợt 7): bài đã Hoàn thành và bài Storyline (§16c), dùng chung cho
// mọi thành viên trường. Mỗi dòng: tên, bản, ngày hoàn thành; Dạy, Mở, Bản mới. Tải bài Storyline (zip).
import { useEffect, useRef, useState } from 'react';
import type { KhoItem } from '../core/serverLib';
import { confirmDialog, toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { Shell } from './AccountShell';
import { go } from './accountRoutes';
import { newCourseRev, schoolLib, setCourseStatus, useWhere } from './ctx';
import { readStorylineZip, uploadStoryline } from './storylineUpload';

/** Mở chế độ Dạy: toàn màn hình phải xin ngay trong lúc bấm. */
export function teach(item: Pick<KhoItem, 'kind' | 'id'>) {
  void document.documentElement.requestFullscreen?.().catch(() => undefined);
  go(
    item.kind === 'storyline'
      ? `#/sl/${encodeURIComponent(item.id)}`
      : `#/play/${encodeURIComponent(item.id)}`,
  );
}

const day = (t: number) => new Date(t).toLocaleDateString('vi-VN');

/** Nơi lưu chưa phải trường: Kho bài, Giáo trình chỉ có trên máy chủ. */
export function NeedSchool({ title }: { title: string }) {
  const a = useAccount();
  return (
    <Shell title={title}>
      <p className="acc-msg" role="status">
        {a.status === 'in'
          ? `${title} có ở tài khoản trường. Về danh sách course, chọn "Nơi lưu" là trường của bạn.`
          : `${title} có ở tài khoản trường. `}
        {a.status !== 'in' && <a href="#/dang-nhap">Đăng nhập</a>}
      </p>
    </Shell>
  );
}

export function KhoBai() {
  const where = useWhere();
  const lib = schoolLib();
  const account = useAccount();
  const [items, setItems] = useState<KhoItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const schoolId = where.kind === 'school' ? where.schoolId : null;
  const me = account.status === 'in' ? account.me : null;
  const roles = me?.schools.find((s) => s.id === schoolId)?.roles ?? [];
  const canAuthor = roles.length > 0;

  const refresh = () => {
    if (!lib) return;
    void lib.kho().then(
      (r) => {
        setError(null);
        setItems(r);
      },
      (e: Error) => {
        setError(e.message);
        setItems([]);
      },
    );
  };
  useEffect(refresh, [lib]);

  if (where.kind !== 'school' || !lib) return <NeedSchool title="Kho bài" />;

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      toast(`Không thực hiện được: ${(e as Error).message}`, 'error');
    }
  };
  // Bảng 7.1: Hoàn thành / mở khóa / bản mới chỉ bài của mình (quản trị trường: cả trường); xóa bài
  // Storyline theo quyền soạn (người soạn: cả trường). Máy chủ kiểm lại.
  const mine = (it: KhoItem) =>
    it.ownerId === me?.user.id ||
    roles.includes('school_admin') ||
    (it.kind === 'storyline' && roles.includes('author'));
  const newRev = (it: KhoItem) =>
    run(async () => {
      const id = await newCourseRev(it.id);
      toast(`Đã tạo bản ${it.rev + 1} của "${it.title}" (nháp).`);
      go(`#/c/${encodeURIComponent(id)}`);
    });
  const unlock = (it: KhoItem) =>
    run(async () => {
      const r = await confirmDialog({
        title: `Mở khóa "${it.title}"?`,
        body: 'Bài về Nháp, rời Kho bài và sửa được. Giáo trình vẫn trỏ tới bài này. Muốn giữ bản đang dạy thì dùng "Bản mới".',
        confirmLabel: 'Mở khóa',
      });
      if (!r.ok) return;
      await setCourseStatus(it.id, 'draft');
      toast(`"${it.title}" đã về Nháp.`);
      refresh();
    });
  const removeSl = (it: KhoItem) =>
    run(async () => {
      const r = await confirmDialog({
        title: `Xóa bài Storyline "${it.title}"?`,
        body: 'Bài bị xóa hẳn khỏi Kho bài và gỡ khỏi mọi Giáo trình. Không khôi phục được; giữ tệp zip gốc nếu cần tải lại.',
        confirmLabel: 'Xóa hẳn',
        danger: true,
      });
      if (!r.ok) return;
      await lib.deleteStoryline(it.id);
      toast(`Đã xóa "${it.title}".`);
      refresh();
    });
  const upload = (f: File) =>
    run(async () => {
      setBusy('Đang giải nén…');
      try {
        const zip = await readStorylineZip(new Uint8Array(await f.arrayBuffer()));
        const title = f.name.replace(/\.zip$/i, '') || 'Bài Storyline';
        const r = await uploadStoryline(lib, title, zip, (d, n) =>
          setBusy(n ? `Đang tải lên ${d}/${n} tệp…` : 'Đang ghi…'),
        );
        toast(`Đã thêm bài Storyline "${title}" (tệp khởi chạy ${r.entry}).`);
        refresh();
      } finally {
        setBusy(null);
      }
    });

  return (
    <Shell title="Kho bài">
      <div className="acc-row acc-row--between">
        <p className="acc-muted">
          Bài đã Hoàn thành của {where.schoolName} (khóa, dạy được ngay) và bài Storyline. Mọi giáo
          viên của trường dùng chung.
        </p>
        <span className="acc-actions">
          <a className="ui-btn ui-btn--line" href="#/giao-trinh">
            Giáo trình
          </a>
          {canAuthor && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={!!busy}
              data-testid="sl-upload"
              onClick={() => file.current?.click()}
            >
              Tải bài Storyline (zip)…
            </button>
          )}
        </span>
        <input
          ref={file}
          type="file"
          accept=".zip,application/zip"
          hidden
          data-testid="sl-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
            e.target.value = '';
          }}
        />
      </div>
      {busy && (
        <p className="acc-msg" role="status" data-testid="sl-busy">
          {busy}
        </p>
      )}
      {error && (
        <p className="acc-warn" role="alert">
          {error}
        </p>
      )}
      {items === null && <p className="acc-muted">Đang tải…</p>}
      {items?.length === 0 && !error && (
        <p className="acc-muted">
          Kho bài còn trống. Ở danh sách course, bấm "Hoàn thành" ở bài đã soạn xong để đưa vào Kho
          bài.
        </p>
      )}
      {!!items?.length && (
        <table className="acc-table" data-testid="kho-list">
          <thead>
            <tr>
              <th>Tên</th>
              <th>Bản</th>
              <th>Ngày hoàn thành</th>
              <th>Người soạn</th>
              <th aria-label="Thao tác" />
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id} data-testid="kho-item" data-id={it.id} data-kind={it.kind}>
                <td>
                  <b>{it.title}</b>
                  {it.kind === 'storyline' && <span className="acc-muted"> · Storyline</span>}
                </td>
                <td>{it.kind === 'course' ? it.rev : '—'}</td>
                <td>{day(it.doneAt)}</td>
                <td>{it.ownerName}</td>
                <td className="acc-actions">
                  <button
                    type="button"
                    className="ui-btn ui-btn--primary"
                    onClick={() => teach(it)}
                  >
                    Dạy
                  </button>
                  {it.kind === 'course' && (
                    <a className="ui-btn ui-btn--line" href={`#/c/${encodeURIComponent(it.id)}`}>
                      Mở
                    </a>
                  )}
                  {it.kind === 'course' && mine(it) && (
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      onClick={() => void newRev(it)}
                    >
                      Bản mới
                    </button>
                  )}
                  {it.kind === 'course' && mine(it) && (
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      onClick={() => void unlock(it)}
                    >
                      Mở khóa
                    </button>
                  )}
                  {it.kind === 'storyline' && mine(it) && (
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      onClick={() => void removeSl(it)}
                    >
                      Xóa
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Shell>
  );
}
