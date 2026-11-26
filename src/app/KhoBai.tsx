// Thư viện chung (SPEC §11.3 bản 3.0; mốc 12 đợt 2; thay "Kho bài" của trường ở mốc 11): bài app và tài
// nguyên đã được Học vụ duyệt, dùng cho mọi trường. Tìm theo tên, lọc theo loại. Mỗi dòng: Dạy / Xem, Mở,
// Bản mới (bài của mình). Tải bài Storyline (zip) vào "Của tôi". Học vụ / Admin gỡ được mục khỏi thư viện.
import { useEffect, useRef, useState } from 'react';
import {
  KIND_NAME,
  VISIBILITY_NAME,
  type ItemKind,
  type KhoItem,
  type Visibility,
} from '../core/serverLib';
import { confirmDialog, toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { Shell } from './AccountShell';
import { go } from './accountRoutes';
import { canAuthor, libApi, newCourseRev, storage } from './ctx';
import { newId } from '../core/ids';
import { readStorylineZip, uploadStoryline } from './storylineUpload';
import type { Picked } from './ResourcePicker';
import { UseForSession } from './UseForSession';
import { MoreMenu } from './OpsKit';
import { kindOfFile, uploadFileItem } from './MyFiles';

/** Mở chế độ Dạy: toàn màn hình phải xin ngay trong lúc bấm. */
export function teach(item: Pick<KhoItem, 'kind' | 'id'>) {
  void document.documentElement.requestFullscreen?.().catch(() => undefined);
  go(
    item.kind === 'storyline'
      ? `#/sl/${encodeURIComponent(item.id)}`
      : `#/play/${encodeURIComponent(item.id)}`,
  );
}

/** Mở mục ngoài app (PDF, video, audio, HTML, link) ở thẻ mới. */
export async function viewItem(id: string) {
  const lib = libApi();
  if (!lib) return;
  try {
    const it = await lib.item(id);
    const href = it.url ?? it.fileUrl;
    if (href) window.open(href, '_blank', 'noopener');
  } catch (e) {
    toast(`Không mở được: ${(e as Error).message}`, 'error');
  }
}

const day = (t: number) => new Date(t).toLocaleDateString('vi-VN');

/** Chưa đăng nhập: thư viện chung, giáo trình chỉ có trên máy chủ. */
export function NeedSchool({ title }: { title: string }) {
  const a = useAccount();
  return (
    <Shell title={title}>
      <p className="acc-msg" role="status">
        {a.status === 'in'
          ? `${title} có khi dùng tài khoản. Về danh sách course, chọn "Nơi lưu" là "Của tôi".`
          : `${title} có khi đăng nhập tài khoản. `}
        {a.status !== 'in' && <a href="#/dang-nhap">Đăng nhập</a>}
      </p>
    </Shell>
  );
}

const KINDS: ItemKind[] = ['course', 'pdf', 'video', 'audio', 'link', 'html', 'storyline'];

export function KhoBai() {
  const lib = libApi();
  const account = useAccount();
  const [items, setItems] = useState<KhoItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<ItemKind | ''>('');
  const file = useRef<HTMLInputElement>(null);
  const direct = useRef<HTMLInputElement>(null);
  const me = account.status === 'in' ? account.me : null;
  const author = canAuthor(me);
  const manager = !!me && (me.user.academic || me.user.sysAdmin);
  const teacher = !!me && me.schools.some((x) => x.roles.includes('teacher'));
  const [using, setUsing] = useState<Picked | null>(null);

  const refresh = () => {
    if (!lib) return;
    void lib.library(q.trim(), kind).then(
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
  useEffect(refresh, [lib, kind]);

  if (!lib) return <NeedSchool title="Thư viện chung" />;

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      toast(`Không thực hiện được: ${(e as Error).message}`, 'error');
    }
  };
  // Bảng 12.4: bản mới chỉ bài của mình. Máy chủ kiểm lại.
  const mine = (it: KhoItem) => it.ownerId === me?.user.id;
  const newRev = (it: KhoItem) =>
    run(async () => {
      const id = await newCourseRev(it.id);
      toast(`Đã tạo bản ${it.rev + 1} của "${it.title}" trong Của tôi.`);
      go(`#/c/${encodeURIComponent(id)}`);
    });
  // S0: người không soạn bài chỉ xem / dạy và nhân bản về Của tôi (bản sao nháp, sửa thoải mái).
  const clone = (it: KhoItem) =>
    run(async () => {
      const src = await storage.load(it.id);
      if (!src) throw new Error('Không đọc được bài.');
      const id = newId('c');
      await storage.save({
        ...structuredClone(src),
        id,
        title: `${src.title} (bản sao)`,
        status: 'draft',
        doneAt: null,
        rev: 1,
        from: null,
      });
      toast(`Đã nhân bản "${it.title}" về Của tôi.`);
      go(`#/c/${encodeURIComponent(id)}`);
    });
  const unpublish = (it: KhoItem) =>
    run(async () => {
      // S1b: trước khi gỡ thấy mục đang dùng ở đâu.
      const u = await lib.usage(it.id).catch(() => null);
      const where = u
        ? `Đang dùng ở ${u.classes.length} lớp, ${u.curricula.length} giáo trình${
            u.curricula.length ? ` (${u.curricula.map((x) => x.name).join(', ')})` : ''
          }.`
        : '';
      const r = await confirmDialog({
        title: `Gỡ "${it.title}" khỏi thư viện chung?`,
        body: `${where} Mục về "Đề nghị sửa" của người soạn kèm ghi chú. Giáo trình trỏ tới mục này sẽ báo thiếu bài cho tới khi duyệt lại.`,
        input: { label: 'Ghi chú cho người soạn', value: '' },
        confirmLabel: 'Gỡ khỏi thư viện',
        danger: true,
      });
      if (!r.ok) return;
      await lib.review(it.id, 'unpublish', r.value);
      toast(`Đã gỡ "${it.title}".`);
      refresh();
    });
  const editInfo = (it: KhoItem) =>
    run(async () => {
      const d = await confirmDialog({
        title: `Thông tin mô tả: ${it.title}`,
        fields: [
          { label: 'Khối (ví dụ Khối 4)', value: it.grade ?? '' },
          { label: 'Chủ đề', value: it.topic ?? '' },
          { label: 'Thời lượng (phút)', value: it.minutes ? String(it.minutes) : '' },
          { label: 'Mô tả ngắn', value: it.description ?? '' },
        ],
        confirmLabel: 'Lưu',
      });
      if (!d.ok) return;
      const [grade, topic, minutes, description] = d.values ?? [];
      await lib.setInfo(it.id, {
        grade: grade ?? '',
        topic: topic ?? '',
        minutes: Number(minutes) || null,
        description: description ?? '',
      });
      toast('Đã lưu thông tin mô tả.');
      refresh();
    });
  // S1c: Học vụ tải tệp / link thẳng vào thư viện chung.
  const publishFile = (f: File) =>
    run(async () => {
      const k = kindOfFile(f);
      if (!k) throw new Error('Chỉ nhận PDF, video, audio, HTML.');
      setBusy(`Đang tải "${f.name}"…`);
      try {
        await uploadFileItem(lib, f, k);
      } finally {
        setBusy(null);
      }
      toast(`Đã đưa "${f.name}" vào thư viện chung.`);
      refresh();
    });
  const publishLink = () =>
    run(async () => {
      const d = await confirmDialog({
        title: 'Thêm link vào thư viện chung',
        fields: [
          { label: 'Tên', value: '' },
          { label: 'Link (https://…)', value: '' },
        ],
        confirmLabel: 'Thêm',
      });
      if (!d.ok) return;
      const [title, url] = d.values ?? [];
      await lib.createItem({ kind: 'link', title: title ?? '', url: url ?? '' });
      toast(`Đã thêm link "${title}" vào thư viện chung.`);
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
        toast(
          `Đã thêm bài Storyline "${title}" vào Của tôi (tệp khởi chạy ${r.entry}). Trình duyệt để đưa vào thư viện chung.`,
        );
      } finally {
        setBusy(null);
      }
    });

  return (
    <Shell title="Thư viện chung">
      <div className="acc-row acc-row--between">
        <p className="acc-muted">Đã duyệt, dùng cho mọi trường.</p>
        <span className="acc-actions">
          <a className="ui-btn ui-btn--line" href="#/giao-trinh">
            Giáo trình
          </a>
          {manager && !author && (
            <>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={!!busy}
                data-testid="lib-upload"
                onClick={() => direct.current?.click()}
              >
                Tải tệp lên thư viện…
              </button>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                onClick={() => void publishLink()}
              >
                Thêm link…
              </button>
              <input
                ref={direct}
                type="file"
                accept=".pdf,.mp4,.webm,.mov,.mp3,.m4a,.wav,.ogg,.html,.htm"
                hidden
                data-testid="lib-file"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void publishFile(f);
                  e.target.value = '';
                }}
              />
            </>
          )}
          {author && (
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
      {/* Bản 3.2: hai tab Hệ thống / Của tôi. */}
      <div className="acc-chips" role="tablist" aria-label="Thư viện">
        <button type="button" className="acc-tab" role="tab" aria-selected={true}>
          Hệ thống
        </button>
        {author && (
          <a className="acc-tab" role="tab" aria-selected={false} href="#/soan">
            Của tôi
          </a>
        )}
      </div>
      <form
        className="lib-tools"
        onSubmit={(e) => {
          e.preventDefault();
          refresh();
        }}
      >
        <input
          className="ui-input lib-tools__search"
          type="search"
          aria-label="Tìm theo tên"
          placeholder="Tìm theo tên"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          data-testid="lib-search"
        />
        <button type="submit" className="ui-btn ui-btn--line">
          Tìm
        </button>
        <select
          className="ui-input lib-tools__kind"
          aria-label="Loại"
          data-testid="lib-kind"
          value={kind}
          onChange={(e) => setKind(e.target.value as ItemKind | '')}
        >
          <option value="">Loại: tất cả</option>
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {KIND_NAME[k]}
            </option>
          ))}
        </select>
      </form>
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
          Chưa có mục nào. Ở "Của tôi", bấm "Trình duyệt" ở bài đã soạn xong; Học vụ duyệt thì bài
          vào thư viện chung.
        </p>
      )}
      {!!items?.length && (
        <div className="acc-cards" data-testid="kho-list">
          {items.map((it) => (
            <article
              key={it.id}
              className="acc-card kho-card"
              data-testid="kho-item"
              data-id={it.id}
              data-kind={it.kind}
            >
              <div className="kho-card__cover" aria-hidden="true">
                <span>{KIND_NAME[it.kind]}</span>
              </div>
              <b className="kho-card__title">{it.title}</b>
              <span className="acc-muted">
                {[it.grade, it.topic, it.minutes ? `${it.minutes} phút` : null]
                  .filter(Boolean)
                  .join(' · ') || KIND_NAME[it.kind]}
                {it.kind === 'course' ? ` · bản ${it.rev}` : ''}
              </span>
              {it.description && <p className="kho-card__desc">{it.description}</p>}
              <span className="acc-muted">
                {it.ownerName} · duyệt {day(it.doneAt)}
              </span>
              <span className="acc-row">
                {it.visibility && (
                  <span className="acc-chip" data-testid="kho-visibility">
                    {VISIBILITY_NAME[it.visibility]}
                  </span>
                )}
                {!!it.lessons && (
                  <span className="acc-muted" data-testid="kho-lessons">
                    Dùng ở {it.lessons} lesson
                  </span>
                )}
              </span>
              <span className="kho-card__acts">
                {teacher ? (
                  <button
                    type="button"
                    className="ui-btn ui-btn--primary"
                    data-testid="kho-use"
                    onClick={() =>
                      setUsing({
                        kind: it.kind === 'course' ? 'lesson' : 'item',
                        ref: it.id,
                        title: it.title,
                        itemKind: it.kind,
                      })
                    }
                  >
                    Dùng cho buổi…
                  </button>
                ) : null}
                <button
                  type="button"
                  className={teacher ? 'ui-btn ui-btn--line' : 'ui-btn ui-btn--primary'}
                  onClick={() =>
                    it.kind === 'course' || it.kind === 'storyline'
                      ? teach(it)
                      : void viewItem(it.id)
                  }
                >
                  {(it.kind === 'course' || it.kind === 'storyline') && mine(it) ? 'Dạy' : 'Xem'}
                </button>
                {(manager || (it.kind === 'course' && (mine(it) || author))) && (
                  <MoreMenu label={`Thao tác khác: ${it.title}`}>
                    {it.kind === 'course' && mine(it) && (
                      <a className="ui-btn ui-btn--line" href={`#/c/${encodeURIComponent(it.id)}`}>
                        Mở
                      </a>
                    )}
                    {it.kind === 'course' && !mine(it) && author && (
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        data-testid="kho-clone"
                        onClick={() => void clone(it)}
                      >
                        Nhân bản về Của tôi
                      </button>
                    )}
                    {it.kind === 'course' && mine(it) && author && (
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        onClick={() => void newRev(it)}
                      >
                        Bản mới
                      </button>
                    )}
                    {manager && (
                      <>
                        <button
                          type="button"
                          className="ui-btn ui-btn--line"
                          data-testid="kho-info"
                          onClick={() => void editInfo(it)}
                        >
                          Sửa mô tả
                        </button>
                        <label className="acc-field">
                          <span>Chế độ hiển thị</span>
                          <select
                            className="ui-input"
                            aria-label={`Chế độ hiển thị: ${it.title}`}
                            data-testid="kho-set-visibility"
                            value={it.visibility ?? 'public'}
                            onChange={(e) =>
                              void run(async () => {
                                const v = e.target.value as Visibility;
                                await lib.setVisibility(it.id, v);
                                toast(`"${it.title}": ${VISIBILITY_NAME[v]}.`);
                                refresh();
                              })
                            }
                          >
                            {(Object.keys(VISIBILITY_NAME) as Visibility[]).map((v) => (
                              <option key={v} value={v}>
                                {VISIBILITY_NAME[v]}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button
                          type="button"
                          className="ui-btn ui-btn--danger-line"
                          onClick={() => void unpublish(it)}
                        >
                          Gỡ…
                        </button>
                      </>
                    )}
                  </MoreMenu>
                )}
              </span>
            </article>
          ))}
        </div>
      )}
      {using && me && <UseForSession me={me} item={using} onClose={() => setUsing(null)} />}
    </Shell>
  );
}
