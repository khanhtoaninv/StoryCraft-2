// Bộ chọn chung (S1b phiên 47; SPEC 3.1): một thành phần cho mọi nơi cần chọn bài / tài nguyên. Nguồn:
// Thư viện chung · Của tôi · Của lớp · Link. Tìm theo tên; lọc loại, khối, chủ đề; xem trước bên phải; chọn
// nhiều. Dùng ở thẻ buổi (giáo viên) và giáo trình (Học vụ).
// 0.12.45 (màn 6b): khung chung `PickFrame` với 6a (cột nhóm trái, tiêu đề nêu buổi khi mở từ Chuẩn bị buổi);
// mỗi hàng có dòng phụ (loại · chủ bài · chế độ), bấm hàng để xem trước; tab "Của tôi" tải tệp lên / dán link.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api } from '../core/apiClient';
import {
  KIND_NAME,
  VISIBILITY_NAME,
  type ItemKind,
  type KhoItem,
  type MyItem,
} from '../core/serverLib';
import { okUrl } from '../core/workMatch';
import { toast } from '../ui/overlay';
import { libApi } from './ctx';
import { teach, viewItem } from './KhoBai';
import { FILE_ACCEPT, FILE_MSG, kindOfFile, uploadFileItem } from './libUpload';
import { Badge, Empty } from './OpsKit';
import { PickFrame, type PickGroup } from './PickFrame';

export type PickSource = 'system' | 'library' | 'mine' | 'class' | 'link';
export interface Picked {
  kind: 'lesson' | 'item' | 'file' | 'link';
  ref: string;
  title: string;
  itemKind?: ItemKind;
}
interface Row {
  key: string;
  source: PickSource;
  picked: Picked;
  sub: string;
  info?: Pick<KhoItem, 'grade' | 'topic' | 'minutes' | 'description' | 'ownerName'>;
  open?: () => void;
}
interface ClassFile {
  id: string;
  kind: string;
  title: string;
  url: string | null;
  fileUrl: string | null;
}

const SOURCE_NAME: Record<PickSource, string> = {
  system: 'Hệ thống',
  library: 'Chung',
  mine: 'Của tôi',
  class: 'Của lớp',
  link: 'Link',
};

const toPicked = (id: string, kind: ItemKind, title: string): Picked => ({
  kind: kind === 'course' ? 'lesson' : 'item',
  ref: id,
  title,
  itemKind: kind,
});

export function ResourcePicker({
  title = 'Thêm bài, tài nguyên',
  sources,
  sid,
  cid,
  kinds,
  multi = true,
  onPick,
  onClose,
  header,
  session,
  onGroup,
}: {
  /** Phần đầu hộp (thêm trên thanh nguồn). */
  header?: ReactNode;
  /** Buổi đang chuẩn bị (dòng phụ tiêu đề). */
  session?: string;
  /** Có thì hiện cột nhóm Giáo trình / Thư viện / Sản phẩm học sinh (Chuẩn bị buổi). */
  onGroup?: (g: PickGroup) => void;
  title?: string;
  sources: PickSource[];
  /** Trường, lớp (nguồn "Của lớp"). */
  sid?: string;
  cid?: string;
  /** Chỉ các loại này (ví dụ giáo trình chỉ nhận bài app). */
  kinds?: ItemKind[];
  multi?: boolean;
  onPick: (list: Picked[]) => void | Promise<void>;
  onClose: () => void;
}) {
  const [src, setSrc] = useState<PickSource>(sources[0]);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<ItemKind | ''>('');
  const [grade, setGrade] = useState('');
  const [topic, setTopic] = useState('');
  const [lib, setLib] = useState<KhoItem[] | null>(null);
  const [mine, setMine] = useState<MyItem[] | null>(null);
  const [shelf, setShelf] = useState<KhoItem[] | null>(null);
  const [files, setFiles] = useState<ClassFile[] | null>(null);
  const [chosen, setChosen] = useState<Row[]>([]);
  const [focus, setFocus] = useState<Row | null>(null);
  const [link, setLink] = useState({ title: '', url: '' });
  const [busy, setBusy] = useState(false);
  const upload = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const L = libApi();
    if (src === 'library' && L && lib === null) void L.library().then(setLib, () => setLib([]));
    if (src === 'system' && L && shelf === null)
      void L.library('', '', { scope: 'system' }).then(setShelf, () => setShelf([]));
    if (src === 'mine' && L && mine === null) void L.mine().then(setMine, () => setMine([]));
    if (src === 'class' && sid && cid && files === null)
      void api<ClassFile[]>('GET', `/schools/${sid}/classes/${cid}/files`).then((r) =>
        setFiles(r.ok ? r.data : []),
      );
  }, [src, sid, cid, lib, shelf, mine, files]);

  const fold = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const rows: Row[] = useMemo(() => {
    const okKind = (k: ItemKind) => (!kinds || kinds.includes(k)) && (!kind || k === kind);
    const hit = (t: string) => !q.trim() || fold(t).includes(fold(q.trim()));
    if (src === 'library' || src === 'system')
      return ((src === 'system' ? shelf : lib) ?? [])
        .filter(
          (it) =>
            okKind(it.kind) &&
            hit(`${it.title} ${it.topic ?? ''} ${it.description ?? ''}`) &&
            (!grade || it.grade === grade) &&
            (!topic || fold(it.topic ?? '').includes(fold(topic))),
        )
        .map((it) => ({
          key: `l:${it.id}`,
          source: src,
          picked: toPicked(it.id, it.kind, it.title),
          sub: [
            KIND_NAME[it.kind],
            it.ownerName,
            it.visibility ? VISIBILITY_NAME[it.visibility] : null,
            it.grade,
            it.topic,
          ]
            .filter(Boolean)
            .join(' · '),
          info: it,
          open: () =>
            it.kind === 'course' || it.kind === 'storyline' ? teach(it) : void viewItem(it.id),
        }));
    if (src === 'mine')
      return (mine ?? [])
        .filter(
          (it) => okKind(it.kind) && hit(it.title) && it.submit !== 'wait' && it.rejected == null,
        )
        .map((it) => ({
          key: `m:${it.id}`,
          source: 'mine' as const,
          picked: toPicked(it.id, it.kind, it.title),
          sub: [KIND_NAME[it.kind], VISIBILITY_NAME[it.visibility ?? 'private']].join(' · '),
          open: () =>
            it.kind === 'course' || it.kind === 'storyline' ? teach(it) : void viewItem(it.id),
        }));
    if (src === 'class')
      return (files ?? [])
        .filter((f) => hit(f.title))
        .map((f) => ({
          key: `f:${f.id}`,
          source: 'class' as const,
          picked: { kind: 'file' as const, ref: f.id, title: f.title },
          sub: 'Tệp của lớp',
          open: () => {
            const h = f.url ?? f.fileUrl;
            if (h) window.open(h, '_blank', 'noopener');
          },
        }));
    return [];
  }, [src, lib, shelf, mine, files, q, kind, grade, topic, kinds]);

  const grades = [...new Set((lib ?? []).map((x) => x.grade).filter(Boolean))] as string[];
  const isOn = (r: Row) => chosen.some((x) => x.key === r.key);
  const toggle = (r: Row) => {
    setFocus(r);
    setChosen((c) =>
      c.some((x) => x.key === r.key) ? c.filter((x) => x.key !== r.key) : multi ? [...c, r] : [r],
    );
  };
  const addLink = () => {
    if (!okUrl(link.url.trim()))
      return toast('Link phải bắt đầu bằng http:// hoặc https://', 'warn');
    const r: Row = {
      key: `u:${link.url}`,
      source: 'link',
      picked: { kind: 'link', ref: link.url.trim(), title: link.title.trim() || link.url.trim() },
      sub: 'Link',
    };
    setChosen((c) => (multi ? [...c, r] : [r]));
    setLink({ title: '', url: '' });
  };
  /** Tải tệp vào Của tôi (Riêng tư) rồi đưa vào danh sách chọn. */
  const uploadMine = async (f: File) => {
    const L = libApi();
    const k = kindOfFile(f);
    if (!L) return;
    if (!k) return toast(FILE_MSG, 'warn');
    setBusy(true);
    try {
      const it = await uploadFileItem(L, f, k);
      toast(`Đã tải "${f.name}" vào Của tôi.`);
      const r: Row = {
        key: `m:${it.id}`,
        source: 'mine',
        picked: toPicked(it.id, it.kind, it.title),
        sub: KIND_NAME[it.kind],
      };
      setChosen((c) => (multi ? [...c, r] : [r]));
      setFocus(r);
      setMine(null);
    } catch (e) {
      toast(`Không tải được: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(false);
    }
  };
  const done = async () => {
    if (!chosen.length) return;
    setBusy(true);
    try {
      await onPick(chosen.map((c) => c.picked));
      onClose();
    } finally {
      setBusy(false);
    }
  };
  const loading =
    (src === 'library' && lib === null) ||
    (src === 'system' && shelf === null) ||
    (src === 'mine' && mine === null) ||
    (src === 'class' && files === null);

  return (
    <PickFrame
      title={title}
      session={session}
      group="library"
      onGroup={onGroup}
      testId="resource-picker"
      onClose={onClose}
      foot={
        <>
          <span className="acc-row pick-chosen">
            {chosen.map((c) => (
              <Badge key={c.key}>{c.picked.title}</Badge>
            ))}
            {!chosen.length && <span className="acc-muted">Chưa chọn mục nào.</span>}
          </span>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!chosen.length || busy}
            onClick={() => void done()}
            data-testid="pick-done"
          >
            Thêm {chosen.length || ''} mục
          </button>
        </>
      }
    >
      {header}
      <div className="pick-bar">
        <div className="acc-chips" role="group" aria-label="Nguồn">
          {sources.map((s) => (
            <button
              key={s}
              type="button"
              className="acc-tab"
              aria-pressed={src === s}
              aria-selected={src === s}
              onClick={() => setSrc(s)}
              data-testid={`pick-src-${s}`}
            >
              {SOURCE_NAME[s]}
            </button>
          ))}
        </div>
        {src !== 'link' && (
          <div className="acc-inline">
            <input
              className="ui-input"
              type="search"
              placeholder="Tìm theo tên, chủ đề"
              aria-label="Tìm"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              data-testid="pick-search"
            />
            {src === 'mine' && (
              <>
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  data-testid="pick-upload"
                  disabled={busy}
                  onClick={() => upload.current?.click()}
                >
                  Tải lên…
                </button>
                {sources.includes('link') && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    onClick={() => setSrc('link')}
                  >
                    Dán link…
                  </button>
                )}
                <input
                  ref={upload}
                  type="file"
                  hidden
                  accept={FILE_ACCEPT}
                  data-testid="pick-file"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadMine(f);
                    e.target.value = '';
                  }}
                />
              </>
            )}
            {src !== 'class' && (
              <select
                className="ui-input"
                aria-label="Loại"
                value={kind}
                onChange={(e) => setKind(e.target.value as ItemKind | '')}
              >
                <option value="">Mọi loại</option>
                {(kinds ?? (Object.keys(KIND_NAME) as ItemKind[])).map((k) => (
                  <option key={k} value={k}>
                    {KIND_NAME[k]}
                  </option>
                ))}
              </select>
            )}
            {src === 'library' && (
              <>
                <select
                  className="ui-input"
                  aria-label="Khối"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                >
                  <option value="">Mọi khối</option>
                  {grades.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <input
                  className="ui-input"
                  placeholder="Chủ đề"
                  aria-label="Chủ đề"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </>
            )}
          </div>
        )}
      </div>
      {src === 'link' ? (
        <div className="ops-form-grid">
          <label className="ops-field">
            <span className="ops-field__label">Tên</span>
            <input
              className="ui-input"
              value={link.title}
              onChange={(e) => setLink({ ...link, title: e.target.value })}
            />
          </label>
          <label className="ops-field">
            <span className="ops-field__label">Link (https://…)</span>
            <input
              className="ui-input"
              value={link.url}
              onChange={(e) => setLink({ ...link, url: e.target.value })}
              data-testid="pick-link-url"
            />
          </label>
          <span className="acc-row">
            <button type="button" className="ui-btn ui-btn--line" onClick={addLink}>
              Thêm link vào danh sách chọn
            </button>
          </span>
        </div>
      ) : (
        <div className="ops-picker">
          <div className="ops-picker__list">
            {loading && <p className="acc-muted">Đang tải…</p>}
            {!loading && rows.length === 0 && <Empty title="Không có mục nào khớp" />}
            <ul className="ops-list">
              {rows.map((r) => (
                <li
                  key={r.key}
                  data-testid="pick-row"
                  data-ref={r.picked.ref}
                  className="pick-row"
                  aria-current={focus?.key === r.key ? 'true' : undefined}
                  onClick={(e) => {
                    if (!(e.target as HTMLElement).closest('input')) setFocus(r);
                  }}
                >
                  <input
                    type={multi ? 'checkbox' : 'radio'}
                    checked={isOn(r)}
                    onChange={() => toggle(r)}
                    aria-label={`Chọn ${r.picked.title}`}
                  />
                  <span className="pick-row__text">
                    <b>{r.picked.title}</b>
                    <span className="acc-muted">{r.sub}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <aside className="ops-picker__preview" data-testid="pick-preview">
            {focus ? (
              <>
                <h3 className="acc-h3">{focus.picked.title}</h3>
                <p className="acc-muted">{focus.sub}</p>
                {focus.info?.minutes ? <p>Thời lượng: {focus.info.minutes} phút</p> : null}
                {focus.info?.description && <p>{focus.info.description}</p>}
                {focus.info?.ownerName && (
                  <p className="acc-muted">Người soạn: {focus.info.ownerName}</p>
                )}
                {focus.open && (
                  <span className="acc-row">
                    <button type="button" className="ui-btn ui-btn--line" onClick={focus.open}>
                      Mở xem
                    </button>
                  </span>
                )}
              </>
            ) : (
              <p className="acc-muted">Bấm vào một hàng để xem trước.</p>
            )}
          </aside>
        </div>
      )}
    </PickFrame>
  );
}
