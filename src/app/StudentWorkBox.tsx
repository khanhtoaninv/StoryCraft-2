// Hộp "Sản phẩm học sinh" (màn 6c bản phác): trái là danh sách học sinh kèm số sản phẩm; phải là hai tab Dán
// link / Tải lên, ô tên hiển thị, nút "Thêm sản phẩm" và các sản phẩm em đã có trong buổi (mở, gỡ có hỏi).
// Tệp tải lên lưu ở "Của lớp" rồi gắn vào sản phẩm bằng đường mở của tệp (cần đăng nhập mới xem được).
// 0.12.45: khung chung `PickFrame` (cột nhóm, tiêu đề nêu buổi); mỗi em ghi số sản phẩm; mục đầu "Cả lớp" liệt kê
// sản phẩm của mọi em theo hàng.
import { useState } from 'react';
import { api } from '../core/apiClient';
import { FilePick } from '../ui/FilePick';
import { confirmDialog, toast } from '../ui/overlay';
import { uploadClassFile } from './classUpload';
import { Avatar, Badge, Tabs } from './OpsKit';
import { PickFrame, type PickGroup } from './PickFrame';

export interface PrepWork {
  id: string;
  studentId: string;
  url: string;
  title: string | null;
}

/** Gỡ một sản phẩm khỏi buổi (hỏi). Trả true khi đã gỡ. */
export async function removeWork(base: string, w: PrepWork) {
  const ok = await confirmDialog({
    title: `Gỡ "${w.title || 'Sản phẩm'}"?`,
    body: 'Gỡ sản phẩm khỏi buổi này.',
    confirmLabel: 'Gỡ',
    danger: true,
  });
  if (!ok.ok) return false;
  const r = await api('DELETE', `${base}/works/${w.id}`);
  if (!r.ok) toast(r.message, 'error');
  return r.ok;
}

export function StudentWorkBox({
  sid,
  cid,
  base,
  roster,
  works,
  start,
  onClose,
  onChanged,
  session,
  onGroup,
}: {
  session?: string;
  onGroup?: (g: PickGroup) => void;
  sid: string;
  cid: string;
  base: string;
  roster: { id: string; name: string }[];
  works: PrepWork[];
  /** Em được mở sẵn; `''` = "Cả lớp". */
  start: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [who, setWho] = useState(start);
  const [tab, setTab] = useState('link');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0);
  const student = roster.find((s) => s.id === who);
  const mine = works.filter((w) => w.studentId === who);
  const add = async () => {
    setBusy(true);
    try {
      let link = url.trim();
      let name = title.trim();
      if (tab === 'file') {
        if (!file) return toast('Chọn tệp.', 'warn');
        const made = await uploadClassFile(sid, cid, file, name);
        link = `${location.origin}/api/v1/schools/${sid}/classes/${cid}/files/${made.id}/raw`;
        name ||= file.name;
      } else if (!link) return toast('Dán link (https://…).', 'warn');
      const r = await api('POST', `${base}/works`, {
        rows: [{ studentId: who, url: link, title: name }],
      });
      if (!r.ok) return toast(r.message, 'error');
      toast(`Đã thêm sản phẩm cho ${student?.name ?? 'em'}.`);
      setTitle('');
      setUrl('');
      setFile(null);
      setRound((n) => n + 1);
      onChanged();
    } catch (e) {
      toast(`Không thêm được: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(false);
    }
  };
  const ALL = '';
  const withWork = roster.filter((s) => works.some((w) => w.studentId === s.id)).length;
  return (
    <PickFrame
      title="Sản phẩm học sinh"
      session={session}
      group="student"
      onGroup={onGroup}
      testId="work-box"
      onClose={onClose}
      foot={
        <>
          <span className="acc-muted" data-testid="work-box-sum">
            {works.length} sản phẩm · {withWork}/{roster.length} em đã có
          </span>
          <button type="button" className="ui-btn ui-btn--primary" onClick={onClose}>
            Xong
          </button>
        </>
      }
    >
      <div className="work-box">
        <ul className="work-box__list">
          <li>
            <button
              type="button"
              className="gt-node"
              aria-current={who === ALL ? 'true' : undefined}
              data-testid="work-box-all"
              onClick={() => setWho(ALL)}
            >
              <span className="gt-node__name">Cả lớp</span>
              <Badge tone={works.length ? 'ok' : 'muted'}>{works.length}</Badge>
            </button>
          </li>
          {roster.map((s) => {
            const n = works.filter((w) => w.studentId === s.id).length;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  className="gt-node"
                  aria-current={s.id === who ? 'true' : undefined}
                  data-testid="work-box-student"
                  onClick={() => setWho(s.id)}
                >
                  <Avatar name={s.name} size={24} />
                  <span className="gt-node__name">{s.name}</span>
                  <Badge tone={n ? 'ok' : 'muted'}>{n}</Badge>
                </button>
              </li>
            );
          })}
        </ul>
        {who === ALL ? (
          <div className="work-box__form" data-testid="work-box-class">
            <h3 className="acc-h2">Cả lớp</h3>
            <ul className="ops-uses">
              {roster.map((st) => {
                const list = works.filter((w) => w.studentId === st.id);
                return (
                  <li key={st.id} data-testid="work-box-class-row">
                    <span className="acc-row">
                      <Avatar name={st.name} size={24} />
                      <b>{st.name}</b>
                      {list.map((w) => (
                        <a
                          key={w.id}
                          className="acc-chip"
                          href={w.url}
                          target="_blank"
                          rel="noreferrer noopener"
                        >
                          {w.title || 'Sản phẩm'}
                        </a>
                      ))}
                      {!list.length && <span className="acc-muted">chưa có</span>}
                    </span>
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      onClick={() => setWho(st.id)}
                    >
                      + Thêm
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <div className="work-box__form">
            <h3 className="acc-h2">{student?.name ?? 'Chọn học sinh'}</h3>
            <Tabs
              label="Cách thêm sản phẩm"
              value={tab}
              onChange={setTab}
              items={[
                { id: 'link', label: 'Dán link' },
                { id: 'file', label: 'Tải lên' },
              ]}
            />
            {tab === 'link' ? (
              <label className="ops-field">
                <span className="ops-field__label">Link (https://…)</span>
                <input
                  className="ui-input"
                  data-testid="work-url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </label>
            ) : (
              <label className="ops-field">
                <span className="ops-field__label">Tệp (ảnh, PDF, video, audio; tối đa 50 MB)</span>
                <FilePick
                  key={round}
                  accept="image/*,.pdf,.mp4,.webm,.mov,.mp3,.m4a,.wav,.ogg"
                  testId="work-file"
                  name={file?.name}
                  onFile={setFile}
                />
              </label>
            )}
            <label className="ops-field">
              <span className="ops-field__label">Tên hiển thị</span>
              <input
                className="ui-input"
                data-testid="work-title"
                value={title}
                maxLength={200}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <div className="acc-row">
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                data-testid="work-add"
                disabled={busy || !student}
                onClick={() => void add()}
              >
                {busy ? 'Đang thêm…' : 'Thêm sản phẩm'}
              </button>
            </div>
            <h3 className="acc-h3">Đã có trong buổi ({mine.length})</h3>
            <ul className="ops-list">
              {mine.map((w) => (
                <li key={w.id} className="gt-row" data-testid="work-have">
                  <span className="gt-row__name">{w.title || 'Sản phẩm'}</span>
                  <span className="gt-acts">
                    <a
                      className="ui-btn ui-btn--line"
                      href={w.url}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      Mở
                    </a>
                    <button
                      type="button"
                      className="ui-btn ui-btn--danger-line"
                      onClick={() => void removeWork(base, w).then((ok) => ok && onChanged())}
                    >
                      Gỡ
                    </button>
                  </span>
                </li>
              ))}
              {!mine.length && <li className="acc-muted">Chưa có sản phẩm.</li>}
            </ul>
          </div>
        )}
      </div>
    </PickFrame>
  );
}
