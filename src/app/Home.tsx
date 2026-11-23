// Danh sách course (SPEC §11.1): tạo mới, mở, nhân bản, đổi tên, xóa (có hỏi), nhập / xuất JSON.
import { useEffect, useRef, useState } from 'react';
import { newCourse, RATIOS } from '../core/courseOps';
import { newId } from '../core/ids';
import { inlineAssets } from '../core/assetUrl';
import { STATUS_NAME } from '../core/serverLib';
import { downloadText, exportCourseJson, importCourseJson, safeFilename } from '../core/io';
import { TRASH_DAYS, type CourseMeta } from '../core/storage';
import type { Ratio } from '../core/types';
import { BUILTIN_THEMES } from '../lecture/theme';
import { IconButton } from '../ui/IconButton';
import { confirmDialog, toast } from '../ui/overlay';
import type { UiMode } from '../ui/prefs';
import { Version } from '../ui/Version';
import { AccountBar } from './AccountBar';
import { useAccount } from './accountState';
import {
  backendReady,
  canAuthor,
  newCourseRev,
  setCourseStatus,
  setWhere,
  storage,
  useWhere,
  whereNow,
} from './ctx';
import { addDemo, seedDemo } from './demo';
import { MyFiles } from './MyFiles';
import './home.css';

export function Home({
  onOpen,
  onTeach,
  mode,
  onToggleMode,
}: {
  onOpen: (id: string) => void;
  /** Mở chế độ Dạy (toàn màn hình) của course. */
  onTeach: (id: string) => void;
  mode: UiMode;
  onToggleMode: () => void;
}) {
  const [list, setList] = useState<CourseMeta[] | null>(null);
  const [title, setTitle] = useState('');
  const [ratio, setRatio] = useState<Ratio>('16:9');
  const [themeId, setThemeId] = useState(BUILTIN_THEMES[0].id);
  const file = useRef<HTMLInputElement>(null);
  const [trash, setTrash] = useState<(CourseMeta & { left: number })[]>([]);
  const [listError, setListError] = useState<string | null>(null);
  // Nơi lưu (mốc 12 đợt 2): đăng nhập (giáo viên) thì "Của tôi" trên máy chủ, đi theo tài khoản qua các
  // trường; "Trên máy này" như trước.
  const where = useWhere();
  const account = useAccount();
  const whereKey = where.kind === 'account' ? 'account' : 'local';
  const onServer = where.kind === 'account';
  const refresh = () => {
    void storage.listTrash().then(
      (rows) => {
        // Số ngày còn lại tính lúc nạp danh sách.
        const now = Date.now();
        const day = 24 * 60 * 60 * 1000;
        setTrash(
          rows.map((m) => ({
            ...m,
            left: Math.max(0, TRASH_DAYS - Math.floor((now - (m.deletedAt ?? now)) / day)),
          })),
        );
      },
      () => setTrash([]),
    );
    return storage.list().then(
      (rows) => {
        setListError(null);
        setList(rows);
      },
      (e: Error) => {
        setListError(e.message);
        setList([]);
      },
    );
  };
  useEffect(() => {
    // Lần đầu mở app trên máy: nạp sẵn course thử nghiệm (chỉ bài trên máy). Khi chạy kiểm tự động
    // (trình duyệt do WebDriver điều khiển) thì bỏ qua để danh sách course bắt đầu rỗng.
    void backendReady.then(() => {
      const first =
        navigator.webdriver || whereNow().kind !== 'local'
          ? Promise.resolve(false)
          : seedDemo(storage);
      void first.catch(() => false).then(refresh);
    });
  }, [whereKey]);

  /** Lỗi ghi (máy chủ không trả lời…): báo, không đổi gì. */
  const tryRun = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      toast(`Không thực hiện được: ${(e as Error).message}`, 'error');
    }
  };
  const create = () =>
    tryRun(async () => {
      const theme = BUILTIN_THEMES.find((t) => t.id === themeId) ?? BUILTIN_THEMES[0];
      const course = newCourse(title.trim() || 'Course chưa đặt tên', ratio, theme);
      await storage.save(course);
      onOpen(course.id);
    });
  const duplicate = async (id: string) => {
    const src = await storage.load(id);
    if (!src) return;
    await storage.save({
      ...structuredClone(src),
      id: newId('c'),
      title: `${src.title} (bản sao)`,
      status: 'draft',
      doneAt: null,
    });
    void refresh();
  };
  const rename = async (m: CourseMeta) => {
    const r = await confirmDialog({
      title: 'Đổi tên course',
      input: { label: 'Tên course', value: m.title },
      confirmLabel: 'Lưu',
    });
    const src = r.ok && r.value.trim() ? await storage.load(m.id) : null;
    if (!src) return;
    await storage.save({ ...src, title: r.value.trim() });
    void refresh();
  };
  const remove = async (m: CourseMeta) => {
    const r = await confirmDialog({
      title: `Xóa course "${m.title}"?`,
      body: `Course chuyển vào Thùng rác, giữ ${TRASH_DAYS} ngày rồi mới bị xóa hẳn. Trong thời gian đó khôi phục được.`,
      confirmLabel: 'Xóa',
      danger: true,
    });
    if (!r.ok) return;
    await storage.trash(m.id);
    void refresh();
  };
  /**
   * Trên máy: Hoàn thành (SPEC §11.3) khóa bài, dạy được ngay. Tài khoản (bản 3.0): Trình duyệt, bài khóa
   * chờ Học vụ duyệt vào thư viện chung; vẫn dạy được ở lớp mình.
   */
  const finish = async (m: CourseMeta) => {
    const r = await confirmDialog(
      onServer
        ? {
            title: `Trình duyệt "${m.title}"?`,
            body: 'Bài bị khóa trong lúc chờ Học vụ duyệt; vẫn dạy được ở lớp của bạn. Muốn sửa tiếp thì "Rút lại".',
            confirmLabel: 'Trình duyệt',
          }
        : {
            title: `Hoàn thành "${m.title}"?`,
            body: 'Bài bị khóa (không sửa, không hoàn tác), dạy được ngay. Sửa tiếp thì "Mở khóa" hoặc "Bản mới".',
            confirmLabel: 'Hoàn thành',
          },
    );
    if (!r.ok) return;
    await setCourseStatus(m.id, 'done');
    toast(onServer ? `Đã trình duyệt "${m.title}".` : `"${m.title}" đã Hoàn thành.`);
    void refresh();
  };
  const unlock = async (m: CourseMeta) => {
    await setCourseStatus(m.id, 'draft');
    toast(onServer ? `Đã rút lại "${m.title}".` : `"${m.title}" đã về Nháp.`);
    void refresh();
  };
  const newRev = async (m: CourseMeta) => {
    const id = await newCourseRev(m.id);
    toast(`Đã tạo bản ${m.rev + 1} của "${m.title}" (nháp).`);
    onOpen(id);
  };
  const restore = async (m: CourseMeta) => {
    await storage.restore(m.id);
    toast(`Đã khôi phục "${m.title}".`);
    void refresh();
  };
  const purge = async (m: CourseMeta) => {
    const r = await confirmDialog({
      title: `Xóa hẳn course "${m.title}"?`,
      body: 'Course sẽ bị xóa hẳn và không khôi phục được. Hãy khôi phục rồi xuất JSON trước nếu cần giữ.',
      confirmLabel: 'Xóa hẳn',
      danger: true,
    });
    if (!r.ok) return;
    await storage.remove(m.id);
    void refresh();
  };

  const exportOne = async (id: string) => {
    const c = await storage.load(id);
    if (!c) return;
    // Bài trên máy chủ: tải tài nguyên về nhúng lại để tệp tự đủ (mốc 11 đợt 6).
    const { course: full, missing } = await inlineAssets(c);
    downloadText(`${safeFilename(full.title)}.json`, exportCourseJson(full));
    if (missing.length) toast(`Không tải được ${missing.length} tài nguyên.`, 'warn');
  };
  const importFile = async (f: File) => {
    const res = await importCourseJson(await f.text(), storage);
    if (!res.ok) return toast(`Không nhập được "${f.name}": ${res.errors[0]}`, 'error');
    toast(
      res.renamed
        ? `Đã nhập "${res.course.title}" thành bản sao (trùng id với course đã có).`
        : `Đã nhập "${res.course.title}".`,
    );
    if (res.mergedAssets)
      toast(
        `Đã gộp ${res.mergedAssets} tài nguyên trùng nội dung (ảnh, âm, video giống hệt nhau).`,
      );
    void refresh();
  };

  return (
    <div className="home" data-testid="home">
      <header className="topbar">
        <b className="topbar__title">StoryCraft</b>
        <Version />
        <span className="topbar__spacer" />
        <AccountBar />
        <IconButton
          icon={mode === 'dark' ? 'sun' : 'moon'}
          label={mode === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          onClick={onToggleMode}
          data-testid="theme-toggle"
        />
      </header>
      <main className="home__main">
        <section className="home__new" aria-label="Course mới">
          <h1 className="home__h">Course mới</h1>
          <div className="home__form">
            <label>
              <span>Tên</span>
              <input
                className="ui-input"
                aria-label="Tên course mới"
                value={title}
                placeholder="Unit 3 – Animals"
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void create()}
              />
            </label>
            <label>
              <span>Tỉ lệ khung</span>
              <select
                className="ui-input"
                aria-label="Tỉ lệ khung"
                value={ratio}
                onChange={(e) => setRatio(e.target.value as Ratio)}
              >
                {RATIOS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Theme</span>
              <select
                className="ui-input"
                aria-label="Theme"
                value={themeId}
                onChange={(e) => setThemeId(e.target.value)}
              >
                {BUILTIN_THEMES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="ui-btn ui-btn--primary" onClick={() => void create()}>
              Tạo course
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() => file.current?.click()}
            >
              Nhập course (JSON)…
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              title="Course minh họa đủ tính năng mốc 0–6 để thử nghiệm"
              data-testid="add-demo"
              onClick={() =>
                void addDemo(storage).then((id) => {
                  if (id) toast('Đã thêm course thử nghiệm.');
                  void refresh();
                })
              }
            >
              Thêm course thử nghiệm
            </button>
            <input
              ref={file}
              type="file"
              accept="application/json,.json"
              hidden
              data-testid="course-file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void tryRun(() => importFile(f));
                e.target.value = '';
              }}
            />
          </div>
        </section>
        <section aria-label="Danh sách course">
          <div className="home__listhead">
            <h2 className="home__h">{onServer ? 'Của tôi' : 'Course của tôi'}</h2>
            {onServer && (
              <span className="home__links">
                <a className="ui-btn ui-btn--line" href="#/kho" data-testid="go-kho">
                  Thư viện chung
                </a>
                <a className="ui-btn ui-btn--line" href="#/giao-trinh" data-testid="go-gt">
                  Giáo trình
                </a>
              </span>
            )}
            {account.status === 'in' && canAuthor(account.me) && (
              <label className="home__where">
                <span>Nơi lưu</span>
                <select
                  className="ui-input"
                  aria-label="Nơi lưu"
                  data-testid="where"
                  value={whereKey}
                  onChange={(e) => setWhere(e.target.value)}
                >
                  <option value="account">Của tôi (tài khoản)</option>
                  <option value="local">Trên máy này</option>
                </select>
              </label>
            )}
          </div>
          {where.kind === 'account' && where.offline && (
            <p className="empty" role="status">
              Mất mạng: chỉ mở được bài đang soạn dở trên máy này.
            </p>
          )}
          {listError && (
            <p className="empty" role="alert">
              {listError}
            </p>
          )}
          {list === null && <p className="empty">Đang tải…</p>}
          {list?.length === 0 && !listError && (
            <p className="empty">Chưa có course nào. Tạo course mới hoặc nhập tệp JSON.</p>
          )}
          <ul className="home__list">
            {list?.map((m) => (
              <li key={m.id} className="home__item" data-testid="course-item" data-course={m.id}>
                <button type="button" className="home__open" onClick={() => onOpen(m.id)}>
                  <b>{m.title}</b>
                  <span>
                    {m.ratio} · bản {m.rev} ·{' '}
                    {m.libStatus
                      ? STATUS_NAME[m.libStatus]
                      : m.status === 'done'
                        ? 'Hoàn thành'
                        : 'Nháp'}{' '}
                    · {m.ownerName ? `${m.ownerName} · ` : ''}
                    {new Date(m.updatedAt).toLocaleString('vi-VN')}
                  </span>
                  {m.libStatus === 'needs_fix' && m.reviewNote && (
                    <span className="home__note" data-testid="review-note">
                      Học vụ: "{m.reviewNote}"
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  title="Chạy bài toàn màn hình"
                  onClick={() => onTeach(m.id)}
                >
                  Dạy
                </button>
                {onServer && m.libStatus === 'pending' ? (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    title="Thôi chờ duyệt, về Của tôi để sửa"
                    onClick={() => void tryRun(() => unlock(m))}
                  >
                    Rút lại
                  </button>
                ) : onServer && m.libStatus === 'approved' ? (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    title={`Tạo bản ${m.rev + 1} từ bài này để sửa; duyệt xong thì thay bản đang ở thư viện`}
                    onClick={() => void tryRun(() => newRev(m))}
                  >
                    Bản mới
                  </button>
                ) : onServer ? (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    title="Gửi Học vụ duyệt vào thư viện chung"
                    onClick={() => void tryRun(() => finish(m))}
                  >
                    {m.libStatus === 'needs_fix' ? 'Trình lại' : 'Trình duyệt'}
                  </button>
                ) : m.status === 'done' ? (
                  <>
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      title="Về Nháp để sửa"
                      onClick={() => void tryRun(() => unlock(m))}
                    >
                      Mở khóa
                    </button>
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      title={`Tạo bản ${m.rev + 1} (nháp) từ bài này`}
                      onClick={() => void tryRun(() => newRev(m))}
                    >
                      Bản mới
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    title="Khóa bài, dạy được ngay"
                    onClick={() => void tryRun(() => finish(m))}
                  >
                    Hoàn thành
                  </button>
                )}
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => void tryRun(() => duplicate(m.id))}
                >
                  Nhân bản
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  disabled={m.status === 'done'}
                  title={
                    m.status === 'done' ? 'Bài Hoàn thành bị khóa: Mở khóa để đổi tên' : undefined
                  }
                  onClick={() => void tryRun(() => rename(m))}
                >
                  Đổi tên
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => void tryRun(() => exportOne(m.id))}
                >
                  Xuất
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--line home__del"
                  onClick={() => void tryRun(() => remove(m))}
                >
                  Xóa
                </button>
              </li>
            ))}
          </ul>
        </section>
        {onServer && <MyFiles />}
        {trash.length > 0 && (
          <section aria-label="Thùng rác" data-testid="course-trash">
            <h2 className="home__h">Thùng rác ({trash.length})</h2>
            <p className="empty">Course đã xóa nằm ở đây {TRASH_DAYS} ngày rồi tự xóa hẳn.</p>
            <ul className="home__list">
              {trash.map((m) => (
                <li key={m.id} className="home__item" data-testid="trash-item" data-course={m.id}>
                  <span className="home__open home__open--static">
                    <b>{m.title}</b>
                    <span>
                      {m.ratio} · còn {m.left} ngày · xóa lúc{' '}
                      {new Date(m.deletedAt ?? 0).toLocaleString('vi-VN')}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    onClick={() => void tryRun(() => restore(m))}
                  >
                    Khôi phục
                  </button>
                  <button
                    type="button"
                    className="ui-btn ui-btn--line home__del"
                    onClick={() => void tryRun(() => purge(m))}
                  >
                    Xóa hẳn
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
