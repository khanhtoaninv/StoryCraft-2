// Bài giảng trên máy chủ (mốc 11 đợt 5, 6; KIEN-TRUC.md 5.2). Mốc 12 đợt 2: bài nằm ở "Của tôi" của tài
// khoản (thư viện chung ở `sys`, đường `/lib`), không theo trường; `scope` chỉ là khóa hàng đợi trên máy.
// Một đối tượng cho một tài khoản, gồm:
// - `storage` (thực thi `CourseStorage`): danh sách, mở, ghi cả bài, Thùng rác: gọi API v1.
// - `sync` (thực thi `CourseSync`): xin khóa khi mở bài, tín hiệu 30 giây; gói thay đổi xếp hàng trong
//   `outbox` (IndexedDB) rồi gửi lần lượt theo `seq`. Mất mạng thì giữ trên máy, thử lại sau; mở lại bài là
//   mở bản trên máy. Máy chủ báo "lệch":
//     · không có người khác sửa → tải bản mới, áp lại các gói chưa gửi (đánh số lại);
//     · có người khác sửa / đang giữ khóa / bài đã bị xóa → lưu phần của mình thành bài mới
//       "<tên bài> (bản của <tên>)" và báo (K2). Không ghi đè bài của người khác.
// Không import app (KIEN-TRUC 3): báo việc cho app qua `ServerEvents`.
import { api } from './apiClient';
import { prefetchAssets } from './assetUrl';
import { newId } from './ids';
import {
  outboxKey,
  type CourseMeta,
  type CourseStorage,
  type OutboxRow,
  type OutboxStore,
} from './storage';
import { replayPacks, type CoursePack, type CourseSync, type LockResult } from './sync';
import type { Course } from './types';
import { validateCourse } from './validate';

export type CallApi = typeof api;
export type SyncStatus = 'saved' | 'saving' | 'offline' | 'error';

export const BEAT_MS = 30_000;
const RETRY_MIN = 2_000;
const RETRY_MAX = 10_000;

export interface ServerEvents {
  /** Phần của mình đã lưu thành bài mới (K2). */
  forked?(fromId: string, toId: string, title: string): void;
  /** Sắp lưu thành bài mới: app khóa trình soạn của bài cũ ngay (không sinh thêm gói). */
  conflict?(courseId: string): void;
  /** Người khác đã giữ khóa bài đang mở. */
  lost?(courseId: string, holder: string): void;
  /** Bài đang chỉ xem nay đã nhả khóa: mở lại để sửa được. */
  regained?(courseId: string): void;
  /** Bản trên máy được thay bằng bản mới của máy chủ + các gói chưa gửi; `seq` = gói cuối. */
  rebased?(courseId: string, course: Course, seq: number): void;
  status?(courseId: string, s: SyncStatus): void;
  error?(message: string): void;
}

/** Lỗi khi ghi lúc mất mạng: thay đổi vẫn giữ trên máy, sẽ gửi khi có mạng. */
export class OfflineError extends Error {
  readonly offline = true;
}

export interface Opened {
  course: Course;
  seq: number;
  /** Tên người đang giữ khóa (mình chỉ xem); null = sửa được. */
  viewOnly: string | null;
}

interface Live {
  held: boolean;
  holder?: string;
  /** Mã máy đã dùng để xin khóa (nhả khóa cũng bằng mã này). */
  client: string;
}

const lastSeq = (row: OutboxRow) => row.packs.at(-1)?.seq ?? row.base;

export class ServerCourses {
  readonly storage: CourseStorage;
  readonly sync: CourseSync;
  /** Không gửi được vì mất mạng (đang chờ thử lại). */
  offline = false;
  private rows = new Map<string, OutboxRow>();
  private ready: Promise<void>;
  private live = new Map<string, Live>();
  private beat: ReturnType<typeof setInterval> | null = null;
  private sending = false;
  private again = false;
  private retryAt: ReturnType<typeof setTimeout> | null = null;
  private wait = RETRY_MIN;
  private writes: Promise<unknown> = Promise.resolve();
  private waiters = new Map<string, { ok: () => void; no: (e: Error) => void }[]>();

  constructor(
    /** Khóa hàng đợi gói trên máy (mốc 12: `lib:<tài khoản>`). */
    readonly school: string,
    readonly userName: string,
    private outbox: OutboxStore,
    readonly client: string,
    private events: ServerEvents = {},
    private call: CallApi = api,
  ) {
    this.ready = outbox.list(school).then(
      (rows) => {
        for (const r of rows) this.rows.set(r.courseId, r);
        if (rows.length) this.kick();
      },
      () => undefined,
    );
    this.storage = {
      list: () => this.list(false),
      listTrash: () => this.list(true),
      load: (id) => this.load(id),
      save: (c) => this.save(c),
      remove: (id) => this.must('DELETE', `/courses/${enc(id)}`),
      trash: (id) => this.must('POST', `/courses/${enc(id)}/trash`, { client: this.client }),
      restore: (id) => this.must('POST', `/courses/${enc(id)}/restore`),
      prefetch: (c) => prefetchAssets(c),
      // Bản 3.0 (§11.3): "Hoàn thành" thành Trình duyệt; "Mở khóa" thành Rút lại (khi còn chờ duyệt).
      setStatus: (id, to) =>
        this.must('POST', `/items/${enc(id)}/${to === 'done' ? 'submit' : 'withdraw'}`, {
          client: this.client,
        }),
      newRev: (id, newId) => this.newRev(id, newId),
    };
    this.sync = {
      push: (p, after) => this.push(p, after),
      lock: (id) => this.lock(id),
      unlock: (id) => this.unlock(id),
    };
  }

  private path = (p: string) => `/lib${p}`;

  // ---------- CourseStorage ----------

  private async list(trash: boolean): Promise<CourseMeta[]> {
    const r = await this.call<(CourseMeta & { kind?: string })[]>(
      'GET',
      this.path(trash ? '/trash' : '/mine'),
    );
    if (!r.ok) throw r.status === 0 ? new OfflineError(r.message) : new Error(r.message);
    // Thùng rác: máy chủ đã tự xóa bài quá hạn; số ngày còn lại tính ở màn danh sách. Danh sách course chỉ
    // lấy bài app (mục ngoài app ở màn "Của tôi").
    return r.data.filter((m) => (m.kind ?? 'course') === 'course');
  }

  private async must(method: 'POST' | 'DELETE', p: string, body?: unknown) {
    const r = await this.call(method, this.path(p), body);
    if (!r.ok) throw new Error(r.message);
  }

  private async newRev(id: string, newId: string): Promise<string> {
    const r = await this.call<{ id: string }>('POST', this.path(`/courses/${enc(id)}/new-rev`), {
      id: newId,
    });
    if (!r.ok) throw new Error(r.message);
    return r.data.id;
  }

  /** Bản đang có: còn gói chưa gửi thì là bản trên máy. Không có bài thì null. */
  private async load(id: string): Promise<Course | null> {
    await this.ready;
    const row = this.rows.get(id);
    if (row) return structuredClone(row.course);
    const r = await this.fetchCourse(id);
    return r?.course ?? null;
  }

  private async fetchCourse(id: string) {
    const r = await this.call<{ course: Course; seq: number; holder: { name: string } | null }>(
      'GET',
      this.path(`/courses/${enc(id)}`),
    );
    if (r.ok) return r.data;
    if (r.status === 404 || r.status === 403) return null;
    throw r.status === 0 ? new OfflineError(r.message) : new Error(r.message);
  }

  /**
   * Ghi bài. Bài đang mở để sửa: thay đổi đã đi theo gói, chỉ chờ gửi hết (mất mạng thì báo
   * `OfflineError`, thay đổi vẫn ở hàng chờ). Bài khác: ghi cả bài (tạo mới, nhân bản, nhập, đổi tên).
   */
  private async save(course: Course): Promise<void> {
    await this.ready;
    if (this.live.get(course.id)?.held || this.rows.has(course.id)) return this.settled(course.id);
    const r = await this.call('PUT', this.path(`/courses/${enc(course.id)}`), {
      client: this.client,
      course,
    });
    if (!r.ok) throw r.status === 0 ? new OfflineError(r.message) : new Error(r.message);
  }

  /** Chờ hàng của bài gửi hết. */
  settled(id: string): Promise<void> {
    if (!this.rows.has(id)) return Promise.resolve();
    if (this.offline) return Promise.reject(new OfflineError('Mất mạng: thay đổi giữ trên máy.'));
    return new Promise((ok, no) => {
      const list = this.waiters.get(id) ?? [];
      list.push({ ok, no });
      this.waiters.set(id, list);
    });
  }
  private settle(id: string, err?: Error) {
    const list = this.waiters.get(id) ?? [];
    this.waiters.delete(id);
    for (const w of list) {
      if (err) w.no(err);
      else w.ok();
    }
  }

  // ---------- mở bài để sửa ----------

  /** Mở bài để soạn: xin khóa; còn hàng chờ thì thử gửi trước, mất mạng thì mở bản trên máy. */
  async open(id: string): Promise<Opened | null> {
    await this.ready;
    if (this.rows.has(id)) await this.drain(id, 4000);
    const row = this.rows.get(id);
    if (row) {
      this.live.set(id, { held: true, client: row.client });
      this.startBeat();
      void this.lock(id);
      return { course: structuredClone(row.course), seq: lastSeq(row), viewOnly: null };
    }
    const got = await this.fetchCourse(id);
    if (!got) return null;
    // Bài Hoàn thành (Kho bài, đợt 7): khóa, không sửa nên không xin khóa sửa; trình soạn tự chặn sửa.
    if (got.course.status === 'done') return { course: got.course, seq: got.seq, viewOnly: null };
    const lk = await this.lock(id);
    return { course: got.course, seq: got.seq, viewOnly: lk.ok ? null : lk.holder };
  }

  /** Chờ hàng của bài gửi hết, tối đa `ms`, hoặc tới khi biết đang mất mạng. */
  private async drain(id: string, ms: number) {
    this.kick();
    const done = this.settled(id).catch(() => undefined);
    await Promise.race([done, new Promise((r) => setTimeout(r, ms))]);
  }

  async lock(id: string): Promise<LockResult> {
    const client = this.clientOf(id);
    const r = await this.call<{ ok: boolean; holder?: { name: string } }>(
      'POST',
      this.path(`/courses/${enc(id)}/lock`),
      { client },
    );
    this.startBeat();
    if (!r.ok) {
      // Mất mạng: cứ cho sửa (gói giữ trên máy); khi gửi được máy chủ mới quyết (K2).
      this.live.set(id, { held: true, client });
      return { ok: true };
    }
    if (r.data.ok) {
      this.live.set(id, { held: true, client });
      return { ok: true };
    }
    const holder = r.data.holder?.name ?? 'Người khác';
    this.live.set(id, { held: false, holder, client });
    return { ok: false, holder };
  }

  async unlock(id: string): Promise<void> {
    const was = this.live.get(id);
    this.live.delete(id);
    if (!this.live.size) this.stopBeat();
    // Còn gói chưa gửi thì giữ khóa (tự hết sau 2 phút nếu không gửi được).
    if (!was?.held || this.rows.has(id)) return;
    await this.call('POST', this.path(`/courses/${enc(id)}/unlock`), { client: was.client });
  }

  /** Rời trang: nhả mọi khóa đang giữ (gửi kiểu keepalive để kịp trước khi trang đóng). */
  unlockAll() {
    for (const [id, l] of this.live) {
      if (!l.held || this.rows.has(id)) continue;
      void fetch(`/api/v1${this.path(`/courses/${enc(id)}/unlock`)}`, {
        method: 'POST',
        credentials: 'same-origin',
        keepalive: true,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ client: l.client }),
      }).catch(() => undefined);
    }
  }

  /** Bài đang mở mà mình chỉ xem (người khác giữ khóa). */
  holderOf(id: string): string | null {
    const l = this.live.get(id);
    return l && !l.held ? (l.holder ?? null) : null;
  }

  private clientOf(id: string) {
    return this.rows.get(id)?.client ?? this.client;
  }

  private startBeat() {
    if (this.beat || typeof setInterval === 'undefined') return;
    this.beat = setInterval(() => void this.heartbeat(), BEAT_MS);
  }
  private stopBeat() {
    if (this.beat) clearInterval(this.beat);
    this.beat = null;
  }

  /** Tín hiệu 30 giây: gia hạn khóa; mất khóa thì báo; bài đang chỉ xem mà khóa đã nhả thì báo. */
  async heartbeat() {
    for (const [id, l] of [...this.live]) {
      const r = await this.call<{ ok: boolean; holder?: { name: string } }>(
        'POST',
        this.path(`/courses/${enc(id)}/lock`),
        { client: l.client },
      );
      if (!r.ok || !this.live.has(id)) continue;
      if (r.data.ok && !l.held) {
        this.live.set(id, { held: true, client: l.client });
        this.events.regained?.(id);
      } else if (!r.data.ok && l.held) {
        const holder = r.data.holder?.name ?? 'Người khác';
        this.live.set(id, { held: false, holder, client: l.client });
        this.events.lost?.(id, holder);
      }
    }
  }

  // ---------- hàng chờ gửi ----------

  private push(pack: CoursePack, after?: Course) {
    const id = pack.courseId;
    let row = this.rows.get(id);
    if (!row) {
      if (!after) return;
      row = {
        key: outboxKey(this.school, id),
        school: this.school,
        courseId: id,
        title: after.title,
        client: this.client,
        base: pack.seq - 1,
        packs: [],
        course: after,
        at: Date.now(),
      };
      this.rows.set(id, row);
    }
    row.packs.push(pack);
    if (after) {
      row.course = after;
      row.title = after.title;
    }
    row.at = Date.now();
    this.persist(row);
    this.events.status?.(id, this.offline ? 'offline' : 'saving');
    this.kick();
  }

  /** Ghi dòng hàng chờ xuống IndexedDB, giữ thứ tự ghi. */
  private persist(row: OutboxRow) {
    const snap = structuredClone(row);
    this.writes = this.writes.then(() => this.outbox.put(snap)).catch(() => undefined);
  }
  private drop(row: OutboxRow) {
    if (this.rows.get(row.courseId) !== row) return;
    this.rows.delete(row.courseId);
    this.writes = this.writes.then(() => this.outbox.remove(row.key)).catch(() => undefined);
    this.settle(row.courseId);
    this.events.status?.(row.courseId, 'saved');
  }
  /** Chờ mọi lần ghi hàng chờ xuống máy xong (kiểm tự động). */
  flushed() {
    return this.writes;
  }
  /** Số gói còn chờ gửi (mọi bài). */
  pending() {
    let n = 0;
    for (const r of this.rows.values()) n += r.packs.length;
    return n;
  }

  /** Thử gửi ngay (có mạng lại, hoặc người dùng bấm). */
  retry() {
    if (this.retryAt) clearTimeout(this.retryAt);
    this.retryAt = null;
    this.kick();
  }

  private kick() {
    if (this.sending) {
      this.again = true;
      return;
    }
    this.sending = true;
    void this.sendAll().finally(() => {
      this.sending = false;
      if (this.again) {
        this.again = false;
        this.kick();
      }
    });
  }

  private goOffline(message: string) {
    this.offline = true;
    for (const id of this.rows.keys()) {
      this.events.status?.(id, 'offline');
      this.settle(id, new OfflineError(message));
    }
    if (this.retryAt || typeof setTimeout === 'undefined') return;
    this.retryAt = setTimeout(() => {
      this.retryAt = null;
      this.kick();
    }, this.wait);
    this.wait = Math.min(this.wait * 2, RETRY_MAX);
  }

  private async sendAll() {
    for (const row of [...this.rows.values()]) {
      if (this.rows.get(row.courseId) !== row) continue;
      if (row.fork) {
        if (!(await this.fork(row))) return;
        continue;
      }
      while (row.packs.length) {
        const p = row.packs[0];
        const r = await this.call<{ ok: true; seq: number }>(
          'POST',
          this.path(`/courses/${enc(row.courseId)}/packs`),
          { client: row.client, base: row.base, seq: p.seq, label: p.label, patches: p.patches },
        );
        if (r.ok) {
          this.offline = false;
          this.wait = RETRY_MIN;
          if (row.packs[0] === p) row.packs.shift();
          row.base = p.seq;
          row.error = undefined;
          this.persist(row);
          continue;
        }
        if (r.status === 0 || r.status >= 500) return this.goOffline(r.message);
        this.offline = false;
        if (r.error === 'seq' && r.extra.foreign === false && (await this.rebase(row))) continue;
        // `done`: bài đã bị Hoàn thành trong lúc mình mất mạng: phần của mình thành bản nháp mới (K2).
        if (['seq', 'lock', 'course', 'trash', 'done'].includes(r.error) || r.status === 404) {
          if (!(await this.fork(row))) return;
          break;
        }
        row.error = r.message;
        this.persist(row);
        this.events.status?.(row.courseId, 'error');
        this.events.error?.(`Chưa lưu được lên máy chủ: ${r.message}`);
        this.settle(row.courseId, new Error(r.message));
        break;
      }
      if (!row.packs.length && !row.fork) this.drop(row);
    }
  }

  /** Lệch nhưng không có ai khác sửa: tải bản mới, áp lại các gói máy chủ chưa có, đánh số lại. */
  private async rebase(row: OutboxRow): Promise<boolean> {
    let got;
    try {
      got = await this.fetchCourse(row.courseId);
    } catch {
      return false;
    }
    if (!got) return false;
    // Không còn `await` từ đây: gói mới sinh trong lúc này không lọt ra ngoài phép đánh số.
    const unsent = row.packs.filter((p) => p.seq > got.seq);
    let course = got.course;
    const packs: CoursePack[] = [];
    try {
      for (const [i, p] of unsent.entries()) {
        course = replayPacks(course, [p]);
        packs.push({ ...p, seq: got.seq + 1 + i });
      }
    } catch {
      return false;
    }
    if (!validateCourse(course).ok) return false;
    row.packs = packs;
    row.base = got.seq;
    row.course = course;
    this.persist(row);
    this.events.rebased?.(row.courseId, course, got.seq + packs.length);
    return true;
  }

  /** K2: lưu bản trên máy thành bài mới. Trả false nếu mất mạng (thử lại sau). */
  private async fork(row: OutboxRow): Promise<boolean> {
    if (!row.fork) {
      row.fork = newId('c');
      this.persist(row);
      this.events.conflict?.(row.courseId);
    }
    const title = `${row.title} (bản của ${this.userName})`;
    const course: Course = { ...row.course, id: row.fork, title, status: 'draft', doneAt: null };
    const r = await this.call('PUT', this.path(`/courses/${enc(row.fork)}`), {
      client: this.client,
      course,
    });
    if (!r.ok && (r.status === 0 || r.status >= 500)) {
      this.goOffline(r.message);
      return false;
    }
    if (!r.ok) {
      // Giữ trên máy (không mất phần của mình), báo lỗi; lần gửi sau thử lại.
      row.error = r.message;
      this.persist(row);
      this.events.status?.(row.courseId, 'error');
      this.events.error?.(`Không lưu được bản của bạn: ${r.message}`);
      return true;
    }
    const to = row.fork;
    row.packs = [];
    row.fork = undefined;
    this.drop(row);
    this.events.forked?.(row.courseId, to, title);
    return true;
  }
}

const enc = encodeURIComponent;
