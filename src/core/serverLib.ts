// Mốc 11 đợt 7: Kho bài, Giáo trình, Mẫu, Take note, bài Storyline của một trường trên máy chủ (API v1).
// `ServerTemplates` thực thi `TemplateStorage`, `ServerNotes` thực thi `NoteStorage` (SPEC §11.1: lớp lưu
// thay được, phần còn lại của app không đổi). Không import app (KIEN-TRUC 3).
import { api, type ApiResult } from './apiClient';
import type { NoteKey, NoteStorage, TemplateStorage } from './storage';
import type { StorylineFile } from './storyline';
import type { Template } from './types';

type CallApi = typeof api;
const enc = encodeURIComponent;

function must<T>(r: ApiResult<T>): T {
  if (!r.ok) throw new Error(r.message);
  return r.data;
}

// ---------- Kho bài, Giáo trình, Storyline ----------

export interface KhoItem {
  kind: 'course' | 'storyline';
  id: string;
  title: string;
  rev: number;
  ratio?: string;
  /** Ngày Hoàn thành (bài) hoặc ngày tải lên (Storyline). */
  doneAt: number;
  ownerId: string;
  ownerName: string;
  originId?: string;
  size?: number;
}

export interface Unit {
  id: string;
  name: string;
  lessons: string[];
}
export interface Curriculum {
  id: string;
  name: string;
  units: Unit[];
  updatedAt: number;
}

export interface StorylineInfo {
  id: string;
  title: string;
  entry: string;
  size: number;
  ownerName: string;
  /** Đường chiếu bài (cùng gốc với app, có mã riêng của bài). */
  url: string;
}

export class SchoolLib {
  constructor(
    readonly school: string,
    private call: CallApi = api,
  ) {}
  private p = (x: string) => `/schools/${enc(this.school)}${x}`;

  async kho(): Promise<KhoItem[]> {
    return must(await this.call<KhoItem[]>('GET', this.p('/kho')));
  }
  async curricula(): Promise<Curriculum[]> {
    return must(await this.call<Curriculum[]>('GET', this.p('/curricula')));
  }
  async createCurriculum(name: string): Promise<Curriculum> {
    return must(await this.call<Curriculum>('POST', this.p('/curricula'), { name }));
  }
  async saveCurriculum(c: Pick<Curriculum, 'id' | 'name' | 'units'>): Promise<Curriculum> {
    return must(
      await this.call<Curriculum>('PUT', this.p(`/curricula/${enc(c.id)}`), {
        name: c.name,
        units: c.units,
      }),
    );
  }
  async deleteCurriculum(id: string) {
    must(await this.call('DELETE', this.p(`/curricula/${enc(id)}`)));
  }
  async storyline(id: string): Promise<StorylineInfo> {
    return must(await this.call<StorylineInfo>('GET', this.p(`/storylines/${enc(id)}`)));
  }
  async deleteStoryline(id: string) {
    must(await this.call('DELETE', this.p(`/storylines/${enc(id)}`)));
  }
  /** Băm nào máy chủ chưa có. */
  async missing(hashes: string[]): Promise<string[]> {
    return must(await this.call<{ missing: string[] }>('POST', this.p('/blobs/check'), { hashes }))
      .missing;
  }
  /** Tải một tệp lên (dữ liệu thô). */
  async putBlob(hash: string, bytes: Uint8Array): Promise<void> {
    let r: Response;
    try {
      r = await fetch(`/api/v1${this.p(`/blobs/${hash}`)}`, {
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
  async createStoryline(title: string, files: StorylineFile[]) {
    return must(
      await this.call<{ id: string; entry: string; url: string }>('POST', this.p('/storylines'), {
        title,
        files: files.map(({ path, hash, size }) => ({ path, hash, size })),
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

/** Mẫu của tôi + mẫu của trường trên máy chủ. Ghi chỉ mẫu của mình (máy chủ kiểm lại). */
export class ServerTemplates implements TemplateStorage {
  readonly persistent = true;
  private meta = new Map<string, TemplateMeta>();
  constructor(
    readonly school: string,
    private call: CallApi = api,
  ) {}
  private p = (x: string) => `/schools/${enc(this.school)}${x}`;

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

/** Take note theo tài khoản trên máy chủ (bảng 7.1: chỉ chủ note). `account` của khóa là id người dùng. */
export class ServerNotes implements NoteStorage {
  readonly persistent = true;
  constructor(
    readonly school: string,
    private call: CallApi = api,
  ) {}
  private p = (x: string) => `/schools/${enc(this.school)}${x}`;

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
