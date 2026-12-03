// Mốc 11 đợt 7, mốc 12 đợt 2: thư viện chung, "Của tôi", Giáo trình, Mẫu của tôi, Take note trên máy chủ (API v1).
// `ServerTemplates` thực thi `TemplateStorage`, `ServerNotes` thực thi `NoteStorage` (SPEC §11.1: lớp lưu
// thay được, phần còn lại của app không đổi). Không import app (KIEN-TRUC 3).
import { api, type ApiResult } from './apiClient';
import type { VideoInteractive } from './videoKit';
import type { PdfData } from './pdfKit';
import type { AudioInteractive, AudioQuestion, QuestionType, SuggestLevel } from './audioKit';
import type { ImageInteractive } from './imageKit';
import type { ImageSet, StoredImage } from './imageSet';
import type { MapTour } from './mapTourKit';
import type { NoteKey, NoteStorage, TemplateStorage } from './storage';
import type { CMilestone, CUnit } from './curriculumData';
import type { StorylineFile } from './storyline';
import type { ComposeLevel, LevelRule, Review, SourceText } from './readingCompose';
import type { GradeView } from './readingGrade';
import type { Block, ReadingData, ReadingQuestion } from './readingKit';
import type { ScoreRules } from './readingRubric';
import type { AudioScript, Course, ScriptWord, Template } from './types';

type CallApi = typeof api;
const enc = encodeURIComponent;

/** Chia sẻ, trình duyệt một Reading chưa ghi Nguồn: app mở màn sửa tại ô Nguồn. */
export class NeedSource extends Error {
  constructor(
    message: string,
    readonly item: string,
  ) {
    super(message);
  }
}

/** Bản trên máy chủ đã đổi ở nơi khác: không đè (SPEC §11.8). */
export class StaleItem extends Error {}
/** Không nối được máy chủ. */
export class Offline extends Error {}

function must<T>(r: ApiResult<T>): T {
  if (!r.ok) {
    if (r.error === 'stale') throw new StaleItem(r.message);
    if (r.error === 'network') throw new Offline(r.message);
    if (r.error === 'source') throw new NeedSource(r.message, String(r.extra.item ?? ''));
    throw new Error(r.message);
  }
  return r.data;
}

/** Tệp gửi, nhận trả về dạng tệp (âm, ảnh do máy chủ tạo). */
async function fileFrom(path: string, body: unknown, signal?: AbortSignal): Promise<Blob> {
  let res: Response;
  try {
    // Cookie phiên do trình duyệt tự gửi (cùng gốc).
    res = await fetch(`/api/v1${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e;
    throw new Error('Chưa nối được máy chủ. Kiểm tra mạng rồi thử lại.', { cause: e });
  }
  if (!res.ok) {
    const b = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new Error(b?.message ?? `Máy chủ báo lỗi ${res.status}.`);
  }
  return res.blob();
}

/** Phần tương tác của một mục Reading (SPEC §11.7). */
export interface ReadingView {
  editRev: number;
  id: string;
  title: string;
  data: ReadingData;
  canEdit: boolean;
  editReason: string | null;
  services: { ready: boolean } | null;
  updatedAt: number;
}

/** Đường phát một tệp của bài Reading (đã lưu trong mục). */
export const readingFileUrl = (id: string, hash: string) =>
  `/api/v1/lib/items/${enc(id)}/part/${hash}`;

// ---------- Thư viện chung, "Của tôi", luồng duyệt (mốc 12 đợt 2) ----------

export type LibStatus = 'my' | 'pending' | 'needs_fix' | 'approved';
export type ItemKind =
  'course' | 'storyline' | 'reading' | 'audio' | 'image' | 'maptour' | 'video' | 'pdf' | 'link';
/** Theo thứ tự chip lọc và menu "Tạo mới". */
export const KIND_NAME: Record<ItemKind, string> = {
  course: 'Bài app',
  storyline: 'HTML',
  reading: 'Reading',
  audio: 'Audio',
  image: 'Hình ảnh',
  maptour: 'Map tour',
  video: 'Video',
  pdf: 'PDF',
  link: 'Link',
};
export const STATUS_NAME: Record<LibStatus, string> = {
  my: 'Đang soạn',
  pending: 'Chờ duyệt',
  needs_fix: 'Đề nghị sửa',
  approved: 'Đã duyệt',
};

/** Phần tương tác của một mục Audio (SPEC §11.7). */
export interface AudioView {
  /** Số phiên bản nội dung: gửi kèm khi ghi để không đè bản đã đổi nơi khác. */
  editRev: number;
  /** Còn thay đổi chưa áp dụng (loại đã chuyển, chỉ người sửa được). */
  pending?: boolean;
  id: string;
  title: string;
  audio: { url: string; name: string; mime: string; size: number };
  imageUrl: string | null;
  data: AudioInteractive;
  canEdit: boolean;
  /** Người quản mục đang bị chặn sửa: lý do. */
  editReason: string | null;
  /** Dịch vụ máy chủ đã cài khóa; null khi không sửa được. */
  services: { ready: boolean } | null;
  updatedAt: number;
}

/** Bản người sửa đang thấy của mục Audio (bản đang sửa, chưa có thì bản đang dùng). */
export type AudioDraftView = AudioView & {
  /** Tên của bản đang dùng. */
  liveTitle: string;
  /** Tệp âm của bản này: gửi lại khi ghi. */
  file: { hash: string; size: number; name: string; mime: string };
  pending: boolean;
  /** Bài mới chưa áp dụng lần nào. */
  fresh?: boolean;
};

/** Phần tương tác của một mục Video: như Audio, tệp là video, ảnh là ảnh bìa tải lên. */
export type VideoView = Omit<AudioView, 'audio' | 'data'> & {
  video: AudioView['audio'];
  data: VideoInteractive;
};

/** Bản người sửa đang thấy của mục Video; đã gỡ video thì không có tệp. */
export type VideoDraftView = Omit<AudioDraftView, 'audio' | 'data' | 'file'> & {
  video: AudioView['audio'] | null;
  file: AudioDraftView['file'] | null;
  data: VideoInteractive;
};

/** Phần tương tác của một mục PDF: tệp là PDF, dữ liệu là các trang đã soạn (SPEC §11.7 "PDF"). */
export type PdfView = Omit<AudioView, 'audio' | 'data' | 'imageUrl'> & {
  pdf: AudioView['audio'];
  data: PdfData;
};

/** Phần tương tác của một mục Hình ảnh: tệp là ảnh, dữ liệu là các icon và quiz (SPEC §11.7). */
export type ImageView = Omit<AudioView, 'audio' | 'data' | 'imageUrl'> & {
  image: AudioView['audio'];
  data: StoredImage;
};

/** Bản người sửa đang thấy của mục Hình ảnh; đã gỡ ảnh 1 thì không có tệp chính. */
export type ImageDraftView = Omit<AudioDraftView, 'audio' | 'data' | 'file' | 'imageUrl'> & {
  image: AudioView['audio'] | null;
  file: AudioDraftView['file'] | null;
  data: StoredImage;
};

/** Phần tương tác của một mục Map tour: không có tệp chính (SPEC §11.7 "Map tour"). */
export type MapTourView = Omit<ReadingView, 'data'> & { data: MapTour };

/** Chế độ hiển thị (bản 3.2 D1). */
export type Visibility = 'private' | 'curriculum' | 'public';
export const VISIBILITY_NAME: Record<Visibility, string> = {
  private: 'Riêng tư',
  curriculum: 'Theo giáo trình',
  public: 'Công khai',
};

/** Một thư mục của Thư viện (SPEC §11.6 "Thư mục"): `items` là số dòng bài ngay trong thư mục. */
export interface FolderInfo {
  id: string;
  parent: string | null;
  name: string;
  pos: number;
  items: number;
}
export type FolderScope = 'mine' | 'system';

/** Tag, set và giáo trình của một dòng bài (máy chủ gắn vào mỗi mục). */
export interface LinkInfo {
  /** Bài mới chưa áp dụng lần nào (chỉ người tạo thấy). */
  fresh?: boolean;
  /** Còn thay đổi chưa áp dụng (chỉ người sửa được nhận), kèm số phiên bản để "Áp dụng" / "Bỏ". */
  pending?: boolean;
  editRev?: number;
  /** Thư mục chứa mục (null = gốc); chỉ có ở "Của tôi" và Hệ thống. Mục con của set theo mục cha. */
  folder?: string | null;
  tags?: string[];
  /** Mục cha người gọi thấy. */
  parent?: { id: string; originId: string; title: string } | null;
  /** Đang là mục con (kể cả khi mục cha đang khóa). */
  hasParent?: boolean;
  /** Số mục con người gọi thấy / tổng số. */
  children?: number;
  allChildren?: number;
  /** Học vụ đã đặt khóa cho set: chủ mục không tự đổi. */
  ruled?: boolean;
  inCurriculum?: boolean;
  /** Tài nguyên Hệ thống (Học vụ, Admin quản). */
  system?: boolean;
  /** Trình duyệt: đang chờ, bị trả lại, đã duyệt. */
  submit?: 'wait' | 'back' | 'approved' | null;
  submitNote?: string | null;
  /** Lý do từ chối (null: không bị từ chối). */
  rejected?: string | null;
  /** Bị từ chối và chưa sửa nội dung nên chưa mở khóa lại được. */
  rejectedSame?: boolean;
  /** Học vụ đưa được vào lesson. */
  accepted?: boolean;
  /** Dấu nội dung (gửi lại khi chấp nhận). */
  mark?: string;
}

/** Một mục trong set. */
export interface SetBrief {
  id: string;
  originId: string;
  kind: ItemKind;
  title: string;
  ownerId: string;
  ownerName: string;
  visibility: Visibility;
}
export interface SetInfo {
  parent: SetBrief | null;
  children: SetBrief[];
  /** Số mục con đang khóa nên không hiện. */
  hidden: number;
}

/** Một mục của thư viện chung (đã chia sẻ, bản mới nhất của dòng bài). */
export interface KhoItem extends LinkInfo {
  kind: ItemKind;
  /** Ảnh bìa tải lên của Video. */
  coverUrl?: string;
  id: string;
  title: string;
  rev: number;
  ratio?: string;
  /** Ngày duyệt. */
  doneAt: number;
  ownerId: string;
  ownerName: string;
  originId?: string;
  size?: number;
  url?: string | null;
  /** Thông tin mô tả (S1b). */
  grade?: string | null;
  topic?: string | null;
  minutes?: number | null;
  description?: string | null;
  /** Bản 3.2 D1: chế độ hiển thị; số chỗ trong giáo trình đang trỏ tới mục. */
  visibility?: Visibility;
  lessons?: number;
  libStatus?: LibStatus;
}

/** Nơi một mục thư viện đang được dùng (S1b, trước khi gỡ). */
export interface ItemUsage {
  curricula: { id: string; name: string }[];
  classes: { school: string; name: string }[];
  /** Số buổi đã thêm mục. */
  sessionCount?: number;
  /** Buổi đã thêm mục (0.12.44), mới nhất trước; máy chủ cũ không trả. */
  sessions?: {
    school: string;
    schoolId: string;
    id: string;
    at: number | null;
    status: string;
    classId: string;
    klass: string;
    group: string;
  }[];
}

/** Một mục của "Của tôi" (mọi trạng thái) hoặc hàng chờ duyệt. */
export interface MyItem extends LinkInfo {
  /** Mục Reading ở Kiểm duyệt: cấp, thể loại, kết quả chấm. */
  reading?: { level: string | null; genre: string | null; grade: GradeView | null };
  deletedAt?: number;
  id: string;
  kind: ItemKind;
  originId: string;
  title: string;
  updatedAt: number;
  libStatus: LibStatus;
  reviewNote: string | null;
  rev: number;
  ratio: string;
  ownerId: string;
  ownerName: string;
  submittedAt?: number | null;
  reviewedAt?: number | null;
  fromRev?: number | null;
  /** Bản 3.2 D1. */
  visibility?: Visibility;
  pendingPublic?: boolean;
  size?: number;
  url?: string | null;
  /** Ảnh bìa tải lên của Video. */
  coverUrl?: string;
}

/** Trang Kiểm duyệt: bài trình duyệt, tài nguyên mới, tài nguyên bị từ chối. */
export interface ReadingChoices {
  genres: { id: string; name: string; elements: string[] }[];
  levels: LevelRule[];
  score: ScoreRules;
}
export interface GradeRequest {
  level: string;
  genre: string;
  targets: string[];
  blocks?: Block[];
  sources?: SourceText[];
  warnings?: { sentence: number; kind: string }[];
}

export interface ReviewQueue {
  wait: number;
  submitted: MyItem[];
  fresh: MyItem[];
  rejected: MyItem[];
}

/** Chi tiết một mục: đường mở tệp / chiếu / link. */
export interface ItemInfo extends MyItem {
  /** Số phiên bản nội dung. */
  editRev: number;
  size: number;
  url: string | null;
  fileUrl: string | null;
  launchUrl: string | null;
  entry: string | null;
  /** Thông tin mô tả (S1b). */
  grade?: string | null;
  topic?: string | null;
  minutes?: number | null;
  description?: string | null;
}

/** Bản đang dùng của một dòng bài (bản đã duyệt mới nhất); null = thiếu bài (đã gỡ khỏi thư viện). */
export interface LessonItem {
  id: string;
  title: string;
  kind: ItemKind;
  rev: number;
  ratio?: string;
  visibility?: Visibility;
  ownerName?: string;
  ownerId?: string;
}
export interface Curriculum {
  id: string;
  name: string;
  /** Mã giáo trình. */
  code: string;
  units: CUnit[];
  milestones: CMilestone[];
  items: Record<string, LessonItem | null>;
  /** Người không quản giáo trình: tên các lớp của mình đang dùng. */
  classNames?: string[];
  updatedAt: number;
}

/** Bài Storyline để chiếu (giữ tên của mốc 11). */
export interface StorylineInfo {
  id: string;
  title: string;
  entry: string;
  size: number;
  ownerName: string;
  /** Đường chiếu bài (cùng gốc với app, có mã riêng của bài), hoặc địa chỉ web khi nguồn là link. */
  url: string;
  /** Nguồn link (trang web dán vào): có nút "Mở ở tab mới". */
  isLink: boolean;
}

/** Bản đang sửa của Link, HTML (SPEC §11.8): tên, địa chỉ, gói tệp. */
export interface WebDraftView {
  id: string;
  kind: 'link' | 'storyline';
  title: string;
  liveTitle: string;
  editRev: number;
  pending: boolean;
  fresh?: boolean;
  /** Địa chỉ trang (Link, HTML nguồn link); gói HTML thì rỗng. */
  url: string;
  /** HTML nguồn gói (zip, tệp lẻ). */
  packed: boolean;
  pack: {
    count: number;
    entry: string;
    size: number;
    /** Gói mới chưa áp dụng. */
    changed: boolean;
    files?: StorylineFile[];
  } | null;
  /** Đường chiếu bản đang dùng của gói HTML. */
  launchUrl: string | null;
}

/** Gói HTML gửi lên bản đang sửa. */
export interface PackBody {
  files: StorylineFile[];
  entry: string;
}

export interface NewItem {
  kind: Exclude<ItemKind, 'course' | 'storyline'>;
  title: string;
  url?: string;
  /** Bản 3.2 D2: Học vụ tạo mục riêng của giáo trình. */
  /** Học vụ / Admin: đưa vào Hệ thống ngay khi tạo. */
  system?: boolean;
  /** Loại lưu theo bản đang sửa: bài chưa đến ai tới khi "Thoát" (§11.8). */
  fresh?: boolean;
  file?: { hash: string; size: number; name: string; mime: string };
}

/** Thư viện chung và "Của tôi" của tài khoản (không theo trường, K11). */
export class LibApi {
  constructor(private call: CallApi = api) {}

  async library(
    q = '',
    kind = '',
    more: { grade?: string; topic?: string; scope?: 'system' } = {},
  ): Promise<KhoItem[]> {
    const qs = new URLSearchParams({
      ...(q ? { q } : {}),
      ...(more.scope ? { scope: more.scope } : {}),
      ...(kind ? { kind } : {}),
      ...(more.grade ? { grade: more.grade } : {}),
      ...(more.topic ? { topic: more.topic } : {}),
    }).toString();
    return must(await this.call<KhoItem[]>('GET', `/lib/library${qs ? `?${qs}` : ''}`));
  }
  async usage(id: string): Promise<ItemUsage> {
    return must(await this.call<ItemUsage>('GET', `/lib/items/${enc(id)}/usage`));
  }
  async setInfo(
    id: string,
    v: { grade: string; topic: string; minutes: number | null; description: string },
  ) {
    must(await this.call('PATCH', `/lib/items/${enc(id)}/info`, v));
  }
  /** Mọi mục của mình (bài app và mục ngoài app), mọi trạng thái. */
  async mine(): Promise<MyItem[]> {
    return must(await this.call<MyItem[]>('GET', '/lib/mine'));
  }
  // ----- Trình duyệt, Hệ thống, Kiểm duyệt -----
  async reviewQueue(): Promise<ReviewQueue> {
    return must(await this.call<ReviewQueue>('GET', '/lib/queue'));
  }
  /** Số bài trình duyệt đang chờ (menu). */
  async reviewCount(): Promise<number> {
    return must(await this.call<{ wait: number }>('GET', '/lib/queue?count=1')).wait;
  }
  async submit(id: string, client = '') {
    must(await this.call('POST', `/lib/items/${enc(id)}/submit`, { client }));
  }
  async withdraw(id: string) {
    must(await this.call('POST', `/lib/items/${enc(id)}/withdraw`, {}));
  }
  /** `approve`: duyệt và công khai; `curriculum`: duyệt, chưa công khai; `fix`: trả lại. */
  async review(id: string, decision: 'approve' | 'curriculum' | 'fix', note = '') {
    must(await this.call('POST', `/lib/items/${enc(id)}/review`, { decision, note }));
  }
  async accept(list: { originId: string; mark: string }[]) {
    return must(await this.call<{ accepted: number }>('POST', '/lib/review/accept', { list }))
      .accepted;
  }
  async reject(id: string, reason: string) {
    must(await this.call('POST', `/lib/items/${enc(id)}/reject`, { reason }));
  }
  async unreject(id: string) {
    must(await this.call('DELETE', `/lib/items/${enc(id)}/reject`));
  }
  async markSystem(id: string) {
    must(await this.call('POST', `/lib/items/${enc(id)}/system`, {}));
  }
  async copyToSystem(id: string) {
    must(await this.call('POST', `/lib/items/${enc(id)}/system-copy`, {}));
  }
  /** Mục Hệ thống: cho lớp dùng bản đang sửa. */
  async applyRevision(id: string) {
    must(await this.call('POST', `/lib/items/${enc(id)}/apply`, {}));
  }
  /** Cho phép tác giả sửa: mục rời Hệ thống. */
  async release(id: string) {
    must(await this.call('POST', `/lib/items/${enc(id)}/release`, {}));
  }
  /** Storyline Hệ thống: tải gói mới thay thế. */
  async replaceStoryline(id: string, files: StorylineFile[], entry?: string) {
    must(
      await this.call('PATCH', `/lib/items/${enc(id)}`, {
        files: files.map(({ path, hash, size }) => ({ path, hash, size })),
        ...(entry ? { entry } : {}),
      }),
    );
  }
  /** Bản 3.2 D1: Học vụ đổi chế độ hiển thị của một dòng bài. */
  async setVisibility(id: string, visibility: Visibility) {
    must(await this.call('PATCH', `/lib/items/${enc(id)}/visibility`, { visibility }));
  }
  /** Nội dung một bài app đọc được (đã duyệt, hoặc đang chờ duyệt với Học vụ); không có thì null. */
  async course(id: string): Promise<Course | null> {
    const r = await this.call<{ course: Course }>('GET', `/lib/courses/${enc(id)}`);
    if (r.ok) return r.data.course;
    if (r.status === 404 || r.status === 403) return null;
    throw new Error(r.message);
  }
  async item(id: string): Promise<ItemInfo> {
    return must(await this.call<ItemInfo>('GET', `/lib/items/${enc(id)}`));
  }
  async createItem(v: NewItem): Promise<ItemInfo> {
    return must(await this.call<ItemInfo>('POST', '/lib/items', v));
  }
  /** Vào Thùng rác (mọi loại; bài app đang soạn ở máy khác thì máy chủ từ chối). */
  async deleteItem(id: string, client = '') {
    must(await this.call('DELETE', `/lib/items/${enc(id)}`, { client }));
  }
  async restoreItem(id: string) {
    must(await this.call('POST', `/lib/items/${enc(id)}/restore`, {}));
  }
  /** Xóa hẳn một mục đã ở Thùng rác. */
  async purgeItem(id: string) {
    must(await this.call('DELETE', `/lib/items/${enc(id)}/purge`));
  }
  async trash(): Promise<MyItem[]> {
    return must(await this.call<MyItem[]>('GET', '/lib/trash'));
  }
  // ----- Thư mục (SPEC §11.6 "Thư mục") -----
  async folders(scope: FolderScope): Promise<FolderInfo[]> {
    return must(await this.call<FolderInfo[]>('GET', `/lib/folders?scope=${scope}`));
  }
  async createFolder(scope: FolderScope, name: string, parent: string | null): Promise<FolderInfo> {
    return must(await this.call<FolderInfo>('POST', '/lib/folders', { scope, name, parent }));
  }
  /** Đổi tên hoặc dời (`parent`); chỉ gửi điều cần đổi. */
  async patchFolder(id: string, patch: { name?: string; parent?: string | null }) {
    must(await this.call('PATCH', `/lib/folders/${enc(id)}`, patch));
  }
  /** Xóa thư mục: mục và thư mục con dời lên một cấp. */
  async deleteFolder(id: string): Promise<{ moved: number; folders: number }> {
    return must(await this.call('DELETE', `/lib/folders/${enc(id)}`));
  }
  /** Chuyển mục (mã mục, tối đa 100) vào thư mục; `folder` null = ra gốc. */
  async moveToFolder(ids: string[], folder: string | null) {
    must(await this.call('POST', '/lib/folders/move-items', { ids, folder }));
  }
  async copyItem(id: string) {
    return must(await this.call<{ id: string }>('POST', `/lib/items/${enc(id)}/copy`, {}));
  }
  // ----- Reading tương tác (SPEC §11.7) -----
  async reading(id: string): Promise<ReadingView> {
    return must(await this.call<ReadingView>('GET', `/lib/items/${enc(id)}/interactive`));
  }
  private async readingAsk<T>(id: string, what: string, body: unknown, signal?: AbortSignal) {
    return must(
      await this.call<T>('POST', `/lib/items/${enc(id)}/reading/${what}`, body, {}, signal),
    );
  }
  readingSpeech(id: string, text: string, voice: string, signal?: AbortSignal) {
    return fileFrom(`/lib/items/${enc(id)}/reading/speech`, { text, voice }, signal);
  }
  readingImage(id: string, word: string, explain: string, signal?: AbortSignal) {
    return fileFrom(`/lib/items/${enc(id)}/reading/image`, { word, explain }, signal);
  }
  /** Ảnh minh họa của bài theo mô tả giáo viên gõ. */
  readingPicture(id: string, description: string, signal?: AbortSignal) {
    return fileFrom(`/lib/items/${enc(id)}/reading/image`, { description }, signal);
  }
  /** Tải trang của một link báo. */
  readingFetch(id: string, url: string, signal?: AbortSignal) {
    return this.readingAsk<{ html: string; url: string; plain: boolean }>(
      id,
      'fetch',
      { url },
      signal,
    );
  }
  readingMedia(id: string, url: string, signal?: AbortSignal) {
    return this.readingAsk<{ text: string }>(id, 'media', { url }, signal);
  }
  /** Chép chữ một trang PDF (tệp một trang app đã tách). */
  async readingPdf(id: string, page: Uint8Array, signal?: AbortSignal): Promise<{ text: string }> {
    let r: Response;
    try {
      r = await fetch(`/api/v1/lib/items/${enc(id)}/reading/pdf`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/pdf' },
        body: page as BodyInit,
        signal,
      });
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') throw e;
      throw new Error('Chưa nối được máy chủ. Kiểm tra mạng rồi thử lại.', { cause: e });
    }
    const body = (await r.json().catch(() => null)) as { text?: string; message?: string } | null;
    if (!r.ok || typeof body?.text !== 'string')
      throw new Error(body?.message ?? `Máy chủ báo lỗi ${r.status}.`);
    return { text: body.text };
  }
  readingPunctuate(id: string, text: string, signal?: AbortSignal) {
    return this.readingAsk<{ text: string }>(id, 'punctuate', { text }, signal);
  }
  /** Thể loại đang hiện, độ dài theo cấp và tiêu chí chấm (chỉ xem). */
  async readingCriteria() {
    return must(await this.call<ReadingChoices>('GET', '/lib/reading/criteria'));
  }
  /** Kết quả chấm của mục. */
  async readingGrades(id: string) {
    return must(
      await this.call<{
        plan: { level?: string; genre?: string; targets?: string[] };
        current: GradeView | null;
        pending: GradeView[];
      }>('GET', `/lib/items/${enc(id)}/reading/grade`),
    );
  }
  /** Chấm bài: gửi `blocks` là chấm bản đang soạn, không gửi là bản đã lưu. */
  readingGrade(id: string, ask: GradeRequest, signal?: AbortSignal) {
    return this.readingAsk<{ grade: GradeView }>(id, 'grade', ask, signal);
  }
  readingRewrite(
    id: string,
    v: {
      sources: SourceText[];
      blocks: Block[];
      level: string;
      genre: string;
      focus: string;
      targets: string[];
      note: string;
    },
    signal?: AbortSignal,
  ) {
    return this.readingAsk<{ text: string; missing: string[] }>(id, 'rewrite', v, signal);
  }
  readingCompose(
    id: string,
    v: {
      sources: SourceText[];
      level: ComposeLevel;
      genre: string;
      focus: string;
      targets: string[];
    },
    signal?: AbortSignal,
  ) {
    return this.readingAsk<{ text: string; missing: string[] }>(id, 'compose', v, signal);
  }
  readingCheck(
    id: string,
    v: { sources: SourceText[]; sentences: string[]; genre: string; focus: string },
    signal?: AbortSignal,
  ) {
    return this.readingAsk<{ review: Review }>(id, 'check', v, signal);
  }
  readingTimes(
    id: string,
    file: { hash: string; name: string; mime: string },
    signal?: AbortSignal,
  ) {
    return this.readingAsk<{ words: ScriptWord[] }>(id, 'times', file, signal);
  }
  readingLevel(id: string, text: string, signal?: AbortSignal) {
    return this.readingAsk<{ level: string }>(id, 'level', { text }, signal);
  }
  readingVocab(
    id: string,
    words: { word: string; sentence: string }[],
    level: string,
    signal?: AbortSignal,
  ) {
    return this.readingAsk<{ items: { ipa: string; explain: string }[] }>(
      id,
      'vocab',
      { words, level },
      signal,
    );
  }
  readingQuiz(
    id: string,
    v: {
      sentences: string[];
      count: number;
      level: SuggestLevel;
      type: QuestionType;
      avoid: string[];
      role?: string;
      /** Cấp và thể loại của bài. */
      cefr?: string;
      genre?: string;
    },
    signal?: AbortSignal,
  ) {
    return this.readingAsk<{ questions: ReadingQuestion[] }>(id, 'quiz', v, signal);
  }
  // ----- Audio, Video tương tác (SPEC §11.7) -----
  async video(id: string): Promise<VideoView> {
    return must(await this.call<VideoView>('GET', `/lib/items/${enc(id)}/interactive`));
  }
  async pdf(id: string): Promise<PdfView> {
    return must(await this.call<PdfView>('GET', `/lib/items/${enc(id)}/interactive`));
  }
  /** Trả số phiên bản mới. Gửi `editRev` thì bản đã đổi nơi khác sẽ không bị đè (`StaleItem`). */
  async savePdf(id: string, data: PdfData, editRev?: number) {
    return must(
      await this.call<{ editRev: number }>('PUT', `/lib/items/${enc(id)}/interactive`, {
        data,
        editRev,
      }),
    ).editRev;
  }
  async image(id: string): Promise<ImageView> {
    return must(await this.call<ImageView>('GET', `/lib/items/${enc(id)}/interactive`));
  }
  async mapTour(id: string): Promise<MapTourView> {
    return must(await this.call<MapTourView>('GET', `/lib/items/${enc(id)}/interactive`));
  }
  /** Gợi ý câu hỏi của một điểm từ chữ của điểm đó. */
  async mapSuggest(
    id: string,
    v: {
      text: string;
      count: number;
      level: SuggestLevel;
      type: QuestionType;
      avoid: string[];
    },
    signal?: AbortSignal,
  ): Promise<{ questions: AudioQuestion[] }> {
    return must(
      await this.call<{ questions: AudioQuestion[] }>(
        'POST',
        `/lib/items/${enc(id)}/map-quiz`,
        v,
        {},
        signal,
      ),
    );
  }
  /** Tạo âm (mp3) từ chữ cho mục PDF, Hình ảnh, Map tour; máy chủ không lưu. */
  itemSpeech(id: string, text: string, voice: string, signal?: AbortSignal) {
    return fileFrom(`/lib/items/${enc(id)}/speech`, { text, voice }, signal);
  }
  /** Gợi ý câu hỏi của icon Quiz từ chữ các icon Thông tin đang soạn. */
  async imageSuggest(
    id: string,
    v: {
      texts: string[];
      count: number;
      level: SuggestLevel;
      type: QuestionType;
      avoid: string[];
    },
    signal?: AbortSignal,
  ): Promise<{ questions: AudioQuestion[] }> {
    return must(
      await this.call<{ questions: AudioQuestion[] }>(
        'POST',
        `/lib/items/${enc(id)}/image-quiz`,
        v,
        {},
        signal,
      ),
    );
  }
  async audio(id: string): Promise<AudioView> {
    return must(await this.call<AudioView>('GET', `/lib/items/${enc(id)}/interactive`));
  }
  async saveAudio(id: string, data: AudioInteractive) {
    must(await this.call('PUT', `/lib/items/${enc(id)}/interactive`, { data }));
  }
  // ----- Bản đang sửa (SPEC §11.8); ghi kèm số phiên bản, bản đã đổi nơi khác thì `StaleItem` -----
  async draft<V = AudioDraftView>(id: string): Promise<V> {
    return must(await this.call<V>('GET', `/lib/items/${enc(id)}/draft`));
  }
  async putDraft(
    id: string,
    v: {
      editRev: number;
      title?: string;
      file?: { hash: string; size: number; name: string; mime: string } | null;
      data?: AudioInteractive | VideoInteractive | ImageSet;
      /** Link, HTML: địa chỉ. */
      url?: string;
      /** HTML gói: gói mới (`null` = về gói đang dùng). */
      pack?: PackBody | null;
    },
  ) {
    return must(
      await this.call<{ editRev: number; pending: boolean }>(
        'PUT',
        `/lib/items/${enc(id)}/draft`,
        v,
      ),
    );
  }
  /** "Áp dụng": bản đang sửa thành bản đang dùng. */
  async applyDraft(id: string, editRev: number) {
    must(await this.call('POST', `/lib/items/${enc(id)}/draft/apply`, { editRev }));
  }
  /** "Bỏ": xóa bản đang sửa. */
  async dropDraft(id: string, editRev: number) {
    must(await this.call('DELETE', `/lib/items/${enc(id)}/draft`, { editRev }));
  }
  async audioScript(
    id: string,
    v: {
      mode: 'auto' | 'paste';
      text?: string;
      /** Tệp âm vừa chọn ở màn sửa, chưa lưu vào mục. */
      file?: { hash: string; size: number; name: string; mime: string };
    },
    signal?: AbortSignal,
  ): Promise<{ script: AudioScript }> {
    return must(
      await this.call<{ script: AudioScript }>(
        'POST',
        `/lib/items/${enc(id)}/script`,
        v,
        {},
        signal,
      ),
    );
  }
  async audioSuggest(
    id: string,
    v: {
      script: AudioScript;
      count: number;
      level: SuggestLevel;
      type: QuestionType;
      avoid: string[];
    },
    signal?: AbortSignal,
  ): Promise<{ questions: AudioQuestion[] }> {
    return must(
      await this.call<{ questions: AudioQuestion[] }>(
        'POST',
        `/lib/items/${enc(id)}/quiz-suggest`,
        v,
        {},
        signal,
      ),
    );
  }
  /** Chép lời một đoạn tiếng tách từ video (SPEC §12.4); máy chủ không lưu. */
  async transcribe(id: string, chunk: Blob, signal?: AbortSignal): Promise<AudioScript> {
    let res: Response;
    try {
      // Cookie phiên do trình duyệt tự gửi (cùng gốc).
      res = await fetch(`/api/v1/lib/items/${enc(id)}/transcribe`, {
        method: 'POST',
        headers: { 'content-type': 'audio/wav' },
        body: chunk,
        signal,
      });
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') throw e;
      throw new Error('Chưa nối được máy chủ. Kiểm tra mạng rồi thử lại.', { cause: e });
    }
    const body = (await res.json().catch(() => null)) as {
      script?: AudioScript;
      message?: string;
    } | null;
    if (!res.ok || !body?.script)
      throw new Error(body?.message ?? `Máy chủ báo lỗi ${res.status}.`);
    return body.script;
  }
  /** Chủ mục đổi tên, địa chỉ link, tệp (đã tải lên). */
  async patchItem(
    id: string,
    v: {
      title?: string;
      url?: string;
      file?: { hash: string; size: number; name: string; mime: string };
      /** Mục Audio, Video, Reading: phần tương tác ghi cùng lần lưu. */
      interactive?:
        AudioInteractive | VideoInteractive | ReadingData | PdfData | ImageInteractive | MapTour;
      /** Số phiên bản đang sửa: đổi nội dung mà bản đã khác thì máy chủ từ chối. */
      editRev?: number;
    },
  ) {
    return must(await this.call<{ editRev?: number }>('PATCH', `/lib/items/${enc(id)}`, v));
  }
  async rename(id: string, title: string) {
    must(await this.call('PATCH', `/lib/items/${enc(id)}`, { title }));
  }
  /** Mở / đóng khóa. `set`: mở cả các mục con của mình. */
  async share(id: string, shared: boolean, opts: { set?: boolean; client?: string } = {}) {
    return must(
      await this.call<{ changed: number; visibility: Visibility }>(
        'POST',
        `/lib/items/${enc(id)}/share`,
        { shared, ...opts },
      ),
    );
  }
  async allTags(): Promise<string[]> {
    return must(await this.call<string[]>('GET', '/lib/tags'));
  }
  async setTags(id: string, tags: string[]) {
    return must(await this.call<{ tags: string[] }>('PUT', `/lib/items/${enc(id)}/tags`, { tags }))
      .tags;
  }
  async setOf(id: string): Promise<SetInfo> {
    return must(await this.call<SetInfo>('GET', `/lib/items/${enc(id)}/set`));
  }
  /** Ghi danh sách mục con theo thứ tự (mã dòng bài). */
  async setChildren(id: string, children: string[], client = '') {
    must(await this.call('PUT', `/lib/items/${enc(id)}/set`, { children, client }));
  }
  /** Chọn mục cha (null = bỏ khỏi set). */
  async setParent(id: string, parent: string | null, client = '') {
    must(await this.call('PUT', `/lib/items/${enc(id)}/parent`, { parent, client }));
  }
  async storyline(id: string): Promise<StorylineInfo> {
    const it = await this.item(id);
    return {
      id: it.id,
      title: it.title,
      entry: it.entry ?? '',
      size: it.size,
      ownerName: it.ownerName,
      url: it.launchUrl ?? '',
      isLink: !!it.url,
    };
  }
  /** Băm nào máy chủ chưa có. */
  async missing(hashes: string[]): Promise<string[]> {
    return must(await this.call<{ missing: string[] }>('POST', '/lib/blobs/check', { hashes }))
      .missing;
  }
  /** Tải một tệp lên (dữ liệu thô). */
  async putBlob(hash: string, bytes: Uint8Array): Promise<void> {
    let r: Response;
    try {
      r = await fetch(`/api/v1/lib/blobs/${hash}`, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/octet-stream' },
        body: bytes as BodyInit,
      });
    } catch {
      throw new Error('Mất mạng khi tải tệp lên.');
    }
    if (!r.ok) {
      const d = (await r.json().catch(() => null)) as { message?: string } | null;
      throw new Error(d?.message ?? `Lỗi ${r.status} khi tải tệp lên.`);
    }
  }
  // ----- Cây giáo trình chung (đợt 3): Học vụ sửa, mọi người lớn xem -----
  async curricula(): Promise<Curriculum[]> {
    return must(await this.call<Curriculum[]>('GET', '/curricula'));
  }
  async createCurriculum(name: string): Promise<Curriculum> {
    return must(await this.call<Curriculum>('POST', '/curricula', { name }));
  }
  async saveCurriculum(
    c: Pick<Curriculum, 'id' | 'name' | 'code' | 'units' | 'milestones'>,
  ): Promise<Curriculum> {
    return must(
      await this.call<Curriculum>('PUT', `/curricula/${enc(c.id)}`, {
        name: c.name,
        code: c.code,
        units: c.units,
        milestones: c.milestones,
      }),
    );
  }
  /** Số buổi đã thêm từng lesson (theo mã nội bộ). */
  async curriculumUse(id: string) {
    return must(await this.call<Record<string, number>>('GET', `/curricula/${enc(id)}/use`));
  }
  /** Bản 3.2 đợt 3: lớp đang dùng giáo trình (mọi trường). */
  async curriculumClasses(id: string) {
    return must(
      await this.call<{ school: string; classId: string; name: string; done: number }[]>(
        'GET',
        `/curricula/${enc(id)}/classes`,
      ),
    );
  }
  async deleteCurriculum(id: string) {
    must(await this.call('DELETE', `/curricula/${enc(id)}`));
  }
  async createStoryline(title: string, files: StorylineFile[], entry?: string, fresh = false) {
    return must(
      await this.call<{ id: string; entry: string; launchUrl: string }>('POST', '/lib/items', {
        kind: 'storyline',
        title,
        files: files.map(({ path, hash, size }) => ({ path, hash, size })),
        ...(entry ? { entry } : {}),
        // Bài mới của app: vào thẳng màn sửa, chưa đến ai tới khi "Thoát".
        ...(fresh ? { fresh: true } : {}),
      }),
    );
  }
  /** Mục HTML nguồn link: khung chiếu mở thẳng địa chỉ (trang không cho nhúng thì không hiện được). */
  async createHtmlLink(title: string, url: string, fresh = false) {
    return must(
      await this.call<{ id: string; launchUrl: string }>('POST', '/lib/items', {
        kind: 'storyline',
        title,
        url,
        ...(fresh ? { fresh: true } : {}),
      }),
    );
  }
}

// ---------- Mẫu ----------

export interface TemplateMeta {
  scope: 'teacher' | 'school';
  /** Mẫu do mình tạo. */
  mine: boolean;
  ownerName: string;
}

/** Mẫu của tôi trên máy chủ, theo tài khoản (mốc 12, B1: bỏ mẫu của trường). */
export class ServerTemplates implements TemplateStorage {
  readonly persistent = true;
  private meta = new Map<string, TemplateMeta>();
  constructor(private call: CallApi = api) {}
  private p = (x: string) => `/me${x}`;

  async list(): Promise<Template[]> {
    const rows = must(
      await this.call<
        { scope: 'teacher' | 'school'; mine: boolean; ownerName: string; template: Template }[]
      >('GET', this.p('/templates')),
    );
    this.meta.clear();
    for (const r of rows)
      this.meta.set(r.template.id, { scope: r.scope, mine: r.mine, ownerName: r.ownerName });
    return rows.map((r) => r.template);
  }
  metaOf(id: string): TemplateMeta | null {
    return this.meta.get(id) ?? null;
  }
  async put(tpl: Template, scope?: 'teacher' | 'school'): Promise<void> {
    const r = must(
      await this.call<{ scope: 'teacher' | 'school' }>('PUT', this.p(`/templates/${enc(tpl.id)}`), {
        template: tpl,
        ...(scope ? { scope } : {}),
      }),
    );
    const old = this.meta.get(tpl.id);
    this.meta.set(tpl.id, {
      scope: r.scope,
      mine: old?.mine ?? true,
      ownerName: old?.ownerName ?? '',
    });
  }
  async remove(id: string): Promise<void> {
    must(await this.call('DELETE', this.p(`/templates/${enc(id)}`)));
    this.meta.delete(id);
  }
}

// ---------- Take note ----------

/** Take note theo tài khoản trên máy chủ (chỉ chủ note; B1: đi theo tài khoản qua các trường). */
export class ServerNotes implements NoteStorage {
  readonly persistent = true;
  constructor(private call: CallApi = api) {}
  private p = (x: string) => `/me${x}`;

  async load(key: NoteKey): Promise<string> {
    const d = must(
      await this.call<{ lessons: Record<string, string> }>(
        'GET',
        this.p(`/notes/${enc(key.courseId)}`),
      ),
    );
    return d.lessons[key.lessonId] ?? '';
  }
  async save(key: NoteKey, body: string): Promise<void> {
    must(
      await this.call('PUT', this.p(`/notes/${enc(key.courseId)}`), {
        lesson: key.lessonId,
        body,
      }),
    );
  }
}
