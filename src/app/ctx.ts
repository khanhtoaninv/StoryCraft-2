import { useSyncExternalStore } from 'react';
import { withSystemTheme } from '../core/systemTheme';
import { lastSystemTheme, themed } from './systemTheme';
import type { Me } from '../core/apiClient';
import { setAssetBase } from '../core/assetUrl';
import { BatchSink, MemoryEventStore, type EventStore } from '../core/events';
import { newId } from '../core/ids';
import { markDone, nextRev, unlockDone } from '../core/courseLife';
import { sameCourse, type LocalData } from '../core/localUpload';
import { ServerCourses, type Opened } from '../core/serverCourses';
import { LibApi, ServerNotes, ServerTemplates } from '../core/serverLib';
import {
  IndexedDbEventStore,
  IndexedDbNoteStorage,
  IndexedDbOutbox,
  IndexedDbStorage,
  IndexedDbTemplateStorage,
  LOCAL_ACCOUNT,
  MemoryNoteStorage,
  MemoryOutbox,
  MemoryStorage,
  MemoryTemplateStorage,
  type CourseStorage,
  type NoteBox,
  type NoteStorage,
  type OutboxStore,
  type TemplateStorage,
} from '../core/storage';
import { EditorStore, type EditorState } from '../core/store';
import { LocalCourseSync, replayCheck, type CourseSync } from '../core/sync';
import type { Course } from '../core/types';
import { toast } from '../ui/overlay';
import { accountOffline, currentMe, ensureAccount, refreshMe, watchAccount } from './accountState';
import { geom } from './geom';
import { initTemplateLib, templateStore } from './templateLib';

const hasIdb = () => {
  try {
    return typeof indexedDB !== 'undefined';
  } catch {
    return false;
  }
};

function makeStorage(): CourseStorage {
  return hasIdb() ? new IndexedDbStorage() : new MemoryStorage();
}
function makeNoteStorage(): NoteStorage {
  return hasIdb() ? new IndexedDbNoteStorage() : new MemoryNoteStorage();
}
function makeEventStore(): EventStore {
  return hasIdb() ? new IndexedDbEventStore() : new MemoryEventStore();
}
function makeTemplateStorage(): TemplateStorage {
  return hasIdb() ? new IndexedDbTemplateStorage() : new MemoryTemplateStorage();
}
function makeOutbox(): OutboxStore {
  return hasIdb() ? new IndexedDbOutbox() : new MemoryOutbox();
}

// ---------- nơi lưu bài: trên máy này hoặc trường trên máy chủ (mốc 11 đợt 5) ----------

/** Bài lưu trên máy (IndexedDB) như trước mốc 11; vẫn là nơi lưu khi chưa đăng nhập. */
const localStorageBox = makeStorage();
/** Gói thay đổi của bài cục bộ (mốc 8 đợt 3): chỉ đếm, khóa luôn được cấp. */
export const courseSync = new LocalCourseSync();
const outbox = makeOutbox();

/**
 * Nơi lưu course: trên máy, hoặc "Của tôi" của tài khoản trên máy chủ (mốc 12 đợt 2: thư viện chung ở
 * `sys`, đi theo tài khoản qua các trường; chỉ giáo viên soạn bài, bảng 12.4).
 */
export type Where = { kind: 'local' } | { kind: 'account'; userName: string; offline: boolean };
let where: Where = { kind: 'local' };
let server: ServerCourses | null = null;
/** Thư viện chung, "Của tôi", hàng chờ duyệt, giáo trình của tài khoản; null = chưa đăng nhập. */
let lib: LibApi | null = null;
export const libApi = (): LibApi | null => lib;
/** Mẫu của tôi trên máy chủ (theo tài khoản). */
let serverTpl: ServerTemplates | null = null;
export const serverTemplates = (): ServerTemplates | null => serverTpl;
/** Các vai của mình ở mọi trường (gộp), cộng `academic` / `admin` nếu có. */
let roles: string[] = [];
export const myRoles = (): string[] => roles;
const whereSubs = new Set<() => void>();
const WHERE_KEY = 'sc.where';

const readPrefWhere = () => {
  try {
    return localStorage.getItem(WHERE_KEY);
  } catch {
    return null;
  }
};

/** Mã máy (tab): giữ qua lần tải lại trang trong cùng tab, khác giữa các tab. */
function tabClient(): string {
  try {
    let id = sessionStorage.getItem('sc.client');
    if (!id) sessionStorage.setItem('sc.client', (id = newId('m')));
    return id;
  } catch {
    return newId('m');
  }
}

const cur = (): { storage: CourseStorage; sync: CourseSync } =>
  server ?? { storage: localStorageBox, sync: courseSync };

/** Kho course đang dùng (đổi theo nơi lưu; phần còn lại của app không cần biết, SPEC §11.1). */
export const storage: CourseStorage = {
  list: () => cur().storage.list(),
  // Chờ đọc xong tài khoản trước (0.12.42): khung xem trước ở màn Duyệt bài mở `#/play/<id>` và đọc bài ngay
  // khi nạp trang, lúc `lib` chưa có nên báo "Không tìm thấy course". Bài không có ở nơi lưu đang dùng (Học vụ,
  // Admin, Vận hành; hoặc bài của giáo viên khác đang chờ duyệt): đọc qua thư viện chung.
  load: async (id) => {
    await backendReady.catch(() => undefined);
    const own = await cur()
      .storage.load(id)
      .catch(() => null);
    return (
      own ??
      (lib ? await lib.course(id).catch(() => null) : null) ??
      (server ? await localStorageBox.load(id).catch(() => null) : null)
    );
  },
  save: (c) => cur().storage.save(c),
  remove: (id) => cur().storage.remove(id),
  trash: (id) => cur().storage.trash(id),
  restore: (id) => cur().storage.restore(id),
  listTrash: () => cur().storage.listTrash(),
  prefetch: (c) => cur().storage.prefetch?.(c) ?? Promise.resolve(0),
};

/** Hoàn thành / Mở khóa một bài ở danh sách (SPEC §11.3). Bài đang mở thì người gọi đóng trước. */
export async function setCourseStatus(id: string, to: 'done' | 'draft'): Promise<void> {
  const st = cur().storage;
  if (st.setStatus) return st.setStatus(id, to);
  const c = await st.load(id);
  if (!c) throw new Error('Không có bài này.');
  await st.save(to === 'done' ? markDone(c) : unlockDone(c));
}

/**
 * Dữ liệu trên máy (đợt 8, màn "Đưa dữ liệu trên máy lên tài khoản"): course (cả Thùng rác), Take note của
 * người dùng cục bộ, Mẫu của tôi trên máy. Chỉ đọc; không đổi gì trên máy.
 */
export async function localData(): Promise<LocalData> {
  const metas = [
    ...(await localStorageBox.list()).map((m) => ({ id: m.id, trashed: false })),
    ...(await localStorageBox.listTrash()).map((m) => ({ id: m.id, trashed: true })),
  ];
  const courses: LocalData['courses'] = [];
  for (const m of metas) {
    const course = await localStorageBox.load(m.id);
    if (course) courses.push({ course, trashed: m.trashed });
  }
  const notesAll = (await localNotes.listAll?.(LOCAL_ACCOUNT)) ?? [];
  return {
    courses,
    notes: notesAll.map(({ courseId, lessonId, body }) => ({ courseId, lessonId, body })),
    templates: await templateStorage.list().catch(() => []),
  };
}
/** Mã máy (tab) dùng khi ghi bài lên máy chủ. */
export const clientId = () => tabClient();

/** Bản mới của bài Hoàn thành (§11.3): trả id bài mới (nháp, `rev + 1`). */
export async function newCourseRev(id: string): Promise<string> {
  const st = cur().storage;
  const nid = newId('c');
  if (st.newRev) return st.newRev(id, nid);
  const c = await st.load(id);
  if (!c) throw new Error('Không có bài này.');
  await st.save(nextRev(c, nid));
  return nid;
}
const switchSync: CourseSync = {
  push: (p, a) => cur().sync.push(p, a),
  lock: (id) => cur().sync.lock(id),
  unlock: (id) => cur().sync.unlock(id),
};

/** Người soạn bài được (giáo viên ở ít nhất một trường): có "Của tôi" trên máy chủ. */
export const canAuthor = (me: Me | null) =>
  !!me && me.schools.some((s) => s.status !== 'deleted' && s.roles.includes('teacher'));

function choose(me: Me | null, offline = accountOffline()) {
  const pref = readPrefWhere();
  // Học vụ, Admin cũng làm việc trên bài của tài khoản (sửa bài app Hệ thống).
  const account = (canAuthor(me) || !!me?.user.academic || !!me?.user.sysAdmin) && pref !== 'local';
  const before = server ? `${server.school}|${notes.account}` : 'local';
  lib = me ? (lib ?? new LibApi()) : null;
  roles = me
    ? [
        ...new Set([
          ...me.schools.flatMap((s) => s.roles),
          ...(me.user.academic ? ['academic'] : []),
          ...(me.user.sysAdmin ? ['admin'] : []),
        ]),
      ]
    : [];
  if (!me || !account) {
    if (server) server.unlockAll();
    server = null;
    setAssetBase(me ? '/api/v1/lib/assets' : null);
    where = { kind: 'local' };
    notes.storage = localNotes;
    notes.account = LOCAL_ACCOUNT;
  } else {
    const key = `lib:${me.user.id}`;
    if (!server || server.school !== key || server.userName !== me.user.name) {
      server?.unlockAll();
      server = new ServerCourses(key, me.user.name, outbox, tabClient(), events);
    }
    setAssetBase('/api/v1/lib/assets');
    where = { kind: 'account', userName: me.user.name, offline };
    // Take note, Mẫu của tôi theo tài khoản trên máy chủ (B1).
    if (!canAuthor(me)) {
      // Học vụ, Admin sửa bài Hệ thống: Take note vẫn ở máy (không có kho note trên máy chủ).
      notes.storage = localNotes;
      notes.account = LOCAL_ACCOUNT;
    } else if (notes.account !== me.user.id || !(notes.storage instanceof ServerNotes)) {
      notes.storage = new ServerNotes();
      notes.account = me.user.id;
    }
  }
  const after = server ? `${server.school}|${notes.account}` : 'local';
  if (after !== before) {
    serverTpl = server && canAuthor(me) ? new ServerTemplates() : null;
    templatesReady = initTemplateLib(serverTpl ?? templateStorage, !serverTpl).catch(() =>
      initTemplateLib(new MemoryTemplateStorage(), false),
    );
  }
  whereSubs.forEach((f) => f());
}

/**
 * Đổi nơi lưu: `account` (Thư viện, "Của tôi" trên máy chủ) hoặc `local` (trang "Course trên máy"). Không có ô
 * chọn: mỗi trang tự đặt nơi lưu của mình.
 */
export function setWhere(choice: 'account' | 'local'): Promise<void> {
  try {
    localStorage.setItem(WHERE_KEY, choice);
  } catch {
    /* không nhớ được: vẫn đổi trong lần chạy này */
  }
  return currentMe().then((me) => choose(me));
}

/** Nơi lưu hiện tại (đọc ngay, ngoài React). */
export const whereNow = (): Where => where;

export function useWhere(): Where {
  return useSyncExternalStore(
    (f) => {
      whereSubs.add(f);
      return () => whereSubs.delete(f);
    },
    () => where,
  );
}

// Theo dõi tài khoản ngay khi nạp mô-đun (trước khi đọc xong): `accountState.set` gọi người theo dõi trước khi
// báo giao diện vẽ lại, nên màn vẽ lần đầu sau khi đọc tài khoản đã thấy `libApi()` / nơi lưu đúng. Trước đây
// đăng ký sau lời hứa nên React có thể vẽ trước, màn Giáo trình / Thư viện kẹt ở "cần tài khoản".
if (typeof window !== 'undefined') watchAccount((m) => choose(m));

/** Đã biết nơi lưu (đọc xong tài khoản lúc mở app). */
export const backendReady: Promise<void> =
  typeof window === 'undefined'
    ? Promise.resolve()
    : ensureAccount().then(
        (me) => choose(me),
        () => choose(null),
      );

/** Mở bài để soạn: bài trên máy chủ thì xin khóa (người khác đang sửa thì chỉ xem). */
export async function openForEdit(
  id: string,
): Promise<(Partial<Opened> & { course: Course }) | null> {
  await backendReady;
  if (server) {
    const found = await server.open(id);
    if (found) return found;
    // Không có trên tài khoản mà có trên máy: chuyển sang "Course trên máy".
    if (!(await localStorageBox.load(id))) return null;
    await setWhere('local');
  }
  const local = await localStorageBox.load(id);
  if (local) return { course: local };
  // Không có trên máy: bài của tài khoản (mở bằng địa chỉ khi đang ở "Course trên máy").
  if (canAuthor(await currentMe())) {
    await setWhere('account');
    return (server as ServerCourses | null)?.open(id) ?? null;
  }
  const course = lib ? await lib.course(id) : null;
  return course ? { course } : null;
}

/** Đang chỉ xem: thử xin khóa lại; được thì mở bản mới nhất để sửa. */
export async function retryEdit(): Promise<boolean> {
  const id = store.getState().course?.id;
  if (!id) return false;
  await store.flush();
  const o = await openForEdit(id).catch(() => null);
  if (!o || store.getState().course?.id !== id) return false;
  if (o.viewOnly) {
    store.setViewOnly(o.viewOnly);
    return false;
  }
  store.open(await themed(o.course), { seq: o.seq, viewOnly: null, lockDone: true });
  return true;
}

const isOpen = (id: string) => store.getState().course?.id === id;
const events = {
  forked(from: string, to: string, title: string) {
    toast(
      `Bài đã có người khác sửa trong lúc bạn mất mạng. Phần của bạn được lưu thành bài mới "${title}".`,
      'warn',
    );
    if (isOpen(from)) location.hash = `#/c/${encodeURIComponent(to)}`;
  },
  conflict(id: string) {
    if (isOpen(id)) store.setViewOnly('người khác');
  },
  lost(id: string, holder: string) {
    if (!isOpen(id)) return;
    store.setViewOnly(holder);
    toast(`${holder} đang sửa bài này. Bạn chuyển sang chỉ xem.`, 'warn');
  },
  regained(id: string) {
    if (isOpen(id) && store.getState().viewOnly) void retryEdit();
  },
  rebased(id: string, course: Course, seq: number) {
    if (isOpen(id)) store.replaceCourse(withSystemTheme(course, lastSystemTheme()), seq);
  },
  status(id: string, s: 'saved' | 'saving' | 'offline' | 'error') {
    if (isOpen(id) && store.getState().saveStatus !== s) store.setSaveStatus(s);
  },
  error(message: string) {
    toast(message, 'error');
  },
};

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => server?.unlockAll());
  window.addEventListener('online', () => {
    server?.retry();
    if (accountOffline()) void refreshMe();
  });
}

/**
 * Mẫu của tôi trên máy (mốc 10 đợt 1): nạp lúc mở app, chép mẫu cũ ở localStorage sang. Dùng tài khoản
 * trường thì thư viện đổi sang mẫu trên máy chủ (đợt 7, `choose`).
 */
export const templateStorage: TemplateStorage = makeTemplateStorage();
export let templatesReady: Promise<void> = initTemplateLib(templateStorage).catch(() =>
  initTemplateLib(new MemoryTemplateStorage()),
);
/** Kho sự kiện học tập trên máy và nơi ghi theo lô (mốc 8; docs/SU-KIEN-HOC-TAP.md mục 6). */
export const eventStore: EventStore = makeEventStore();
export const eventSink = new BatchSink(eventStore);
// Mở app: xóa các buổi quá hạn lưu 90 ngày.
void eventStore.purgeExpired().catch(() => undefined);
/**
 * Kho Take note và tài khoản hiện hành (SPEC §6.12): chưa đăng nhập thì là người dùng cục bộ; dùng tài khoản
 * trường thì note theo tài khoản trên máy chủ (đợt 7, `choose`).
 */
const localNotes = makeNoteStorage();
export const notes: NoteBox = { storage: localNotes, account: LOCAL_ACCOUNT };
/** Trình soạn: gói thay đổi đi tới nơi lưu đang dùng (cục bộ, hoặc máy chủ ở mốc 11). */
export const store = new EditorStore(storage, switchSync);

export function useEditor<T>(selector: (s: EditorState) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.getState()));
}

// Cửa cho kiểm tự động và gỡ lỗi: đọc trạng thái, gọi lệnh. Không dùng trong mã ứng dụng.
declare global {
  interface Window {
    __sc?: {
      store: EditorStore;
      storage: CourseStorage;
      notes: NoteBox;
      templates: { storage: TemplateStorage; ready: Promise<void> };
      geom: typeof geom;
      events: { store: EventStore; sink: BatchSink };
      sync: LocalCourseSync;
      /** Đợt 3 #1: phát lại gói của bài đang / vừa soạn ra đúng bản cuối. */
      syncCheck: () => { packs: number; ok: boolean };
      /** Mốc 11: bài trên máy chủ của trường đang dùng (null = trên máy). */
      server: () => ServerCourses | null;
      /** Đợt 7: kho Mẫu của tôi đang dùng (trên máy hoặc máy chủ của trường). */
      templateStore: () => TemplateStorage | null;
      /** Đợt 8: dữ liệu trên máy và phép so bản trên máy với bản trên máy chủ. */
      upload: { localData: typeof localData; sameCourse: typeof sameCourse };
    };
  }
}
if (typeof window !== 'undefined')
  window.__sc = {
    store,
    storage,
    notes,
    templates: {
      storage: templateStorage,
      get ready() {
        return templatesReady;
      },
    },
    geom,
    events: { store: eventStore, sink: eventSink },
    sync: courseSync,
    syncCheck: () => {
      const ref = store.replayRef;
      return replayCheck(ref, ref ? courseSync.packs(ref.base.id) : []);
    },
    server: () => server,
    templateStore: () => templateStore(),
    upload: { localData, sameCourse },
  };
