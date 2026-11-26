// Chi tiết một tài nguyên (màn 2 bản phác; SPEC §11.3, §11.6 bản 3.2): trái là xem trước, thông tin, "Đang dùng
// ở" (lesson của giáo trình, lớp; chỉ là con trỏ); phải là chế độ hiển thị và thao tác. Chủ bài chỉ "Trình
// duyệt công khai"; Học vụ / Admin đổi chế độ trực tiếp. Máy chủ chỉ trả tên trường và lớp (K4), không có buổi.
import { useCallback, useEffect, useState } from 'react';
import { allSlides } from '../core/courseOps';
import {
  KIND_NAME,
  STATUS_NAME,
  VISIBILITY_NAME,
  type Curriculum,
  type ItemInfo,
  type ItemUsage,
  type KhoItem,
  type Visibility,
} from '../core/serverLib';
import type { Course } from '../core/types';
import { SlideThumb } from '../lecture/SlideView';
import { confirmDialog, toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { Shell } from './AccountShell';
import { go } from './accountRoutes';
import { canAuthor, libApi } from './ctx';
import { NeedSchool, teach } from './KhoBai';
import { Badge, Card } from './OpsKit';
import type { Picked } from './ResourcePicker';
import {
  cloneCourse,
  editItemInfo,
  guard,
  KindCover,
  newRevision,
  unpublishItem,
} from './resourceActions';
import { UseForSession } from './UseForSession';
import './ops.css';

const day = (t: number) => new Date(t).toLocaleDateString('vi-VN');
const size = (n: number) =>
  n >= 1_048_576 ? `${(n / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;

interface Place {
  key: string;
  text: string;
  href: string;
}

/** Mọi chỗ trong giáo trình trỏ tới dòng bài (bài chính hoặc một mục trong set). */
export function lessonPlaces(list: Curriculum[], originId: string): Place[] {
  const out: Place[] = [];
  for (const c of list)
    for (const u of c.units)
      u.lessons.forEach((ref, li) => {
        const code = u.codes?.[li] || `Lesson ${li + 1}`;
        const add = (how: string, n: number) =>
          out.push({
            key: `${c.id}:${u.id}:${li}:${n}`,
            text: `${c.name} › ${u.name} › ${code} · ${how}`,
            href: `#/giao-trinh?gt=${encodeURIComponent(c.id)}&muc=l.${encodeURIComponent(u.id)}.${li}`,
          });
        if (ref === originId) add('bài chính', 0);
        (u.sets?.[li] ?? []).forEach((x, i) => x.ref === originId && add('trong set', i + 1));
      });
  return out;
}

export function ResourceDetail({ id }: { id: string }) {
  const lib = libApi();
  const account = useAccount();
  const me = account.status === 'in' ? account.me : null;
  const [item, setItem] = useState<ItemInfo | null>(null);
  const [extra, setExtra] = useState<KhoItem | null>(null);
  const [usage, setUsage] = useState<ItemUsage | null>(null);
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [using, setUsing] = useState<Picked | null>(null);
  const load = useCallback(() => {
    if (!lib) return;
    void lib.item(id).then(
      (it) => {
        setItem(it);
        setError(null);
        void lib.library().then(
          (all) => setExtra(all.find((x) => x.originId === it.originId) ?? null),
          () => setExtra(null),
        );
        void lib.curricula().then(
          (cs) => setPlaces(lessonPlaces(cs, it.originId)),
          () => setPlaces([]),
        );
        void lib.usage(it.id).then(setUsage, () => setUsage({ curricula: [], classes: [] }));
        if (it.kind === 'course') void lib.course(it.id).then(setCourse, () => setCourse(null));
      },
      (e: Error) => setError(e.message),
    );
  }, [lib, id]);
  useEffect(load, [load]);

  if (!lib) return <NeedSchool title="Tài nguyên" />;
  if (error || !item)
    return (
      <Shell title="Tài nguyên">
        {error ? (
          <p className="acc-warn" role="alert">
            {error}
          </p>
        ) : (
          <p className="acc-muted">Đang tải…</p>
        )}
        <a href="#/kho">Về Thư viện chung</a>
      </Shell>
    );

  const manager = !!me && (me.user.academic || me.user.sysAdmin);
  const author = canAuthor(me);
  const teacher = !!me && me.schools.some((x) => x.roles.includes('teacher'));
  const mine = item.ownerId === me?.user.id;
  const draft = item.libStatus === 'my' || item.libStatus === 'needs_fix';
  const visibility: Visibility = item.visibility ?? 'private';
  const playable = item.kind === 'course' || item.kind === 'storyline';
  const slide = course ? allSlides(course)[0] : undefined;
  const href = item.url ?? item.fileUrl;

  const submit = () =>
    guard(async () => {
      await lib.submit(item.id);
      toast('Đã trình duyệt công khai. Trong lúc chờ, bạn vẫn dùng được cho lớp mình.');
      load();
    });
  const withdraw = () =>
    guard(async () => {
      await lib.withdraw(item.id);
      toast('Đã rút lại.');
      load();
    });
  const setVisibility = (v: Visibility) =>
    guard(async () => {
      if (v === visibility) return;
      await lib.setVisibility(item.id, v);
      toast(`"${item.title}": ${VISIBILITY_NAME[v]}.`);
      load();
    });
  const remove = () =>
    guard(async () => {
      const r = await confirmDialog({
        title: `Xóa "${item.title}"?`,
        body: 'Mục bị xóa khỏi Của tôi, không khôi phục được.',
        confirmLabel: 'Xóa',
        danger: true,
      });
      if (!r.ok) return;
      await lib.deleteItem(item.id);
      toast('Đã xóa.');
      go('#/kho');
    });

  return (
    <Shell title={item.title}>
      <p>
        <a href="#/kho">← Thư viện chung</a>
      </p>
      <div className="res-two" data-testid="resource-detail">
        <div className="res-main">
          <section className="acc-card res-preview" data-testid="res-preview">
            {item.kind === 'course' && course && slide ? (
              <SlideThumb course={course} slide={slide} width={560} />
            ) : item.kind === 'pdf' && item.fileUrl ? (
              <iframe className="res-frame" src={item.fileUrl} title={item.title} />
            ) : item.kind === 'video' && item.fileUrl ? (
              <video className="res-media" src={item.fileUrl} controls />
            ) : item.kind === 'audio' && item.fileUrl ? (
              <audio className="res-media" src={item.fileUrl} controls />
            ) : (
              <KindCover kind={item.kind} />
            )}
            {item.kind === 'link' && item.url && <p className="res-url">{item.url}</p>}
            <div className="acc-row">
              {playable ? (
                <button type="button" className="ui-btn ui-btn--line" onClick={() => teach(item)}>
                  Xem
                </button>
              ) : (
                href && (
                  <a
                    className="ui-btn ui-btn--line"
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Mở thẻ mới
                  </a>
                )
              )}
            </div>
          </section>
          <Card title="Thông tin">
            <dl className="ops-kv" data-testid="res-info">
              <dt>Loại</dt>
              <dd>
                {KIND_NAME[item.kind]}
                {item.kind === 'course' ? ` · bản ${item.rev}` : ''}
              </dd>
              <dt>Chủ bài</dt>
              <dd>{item.ownerName || 'không rõ'}</dd>
              <dt>Sửa lần cuối</dt>
              <dd>{day(item.updatedAt)}</dd>
              {item.size > 0 && (
                <>
                  <dt>Dung lượng</dt>
                  <dd>{size(item.size)}</dd>
                </>
              )}
              {extra && (extra.grade || extra.topic || extra.minutes) && (
                <>
                  <dt>Mô tả</dt>
                  <dd>
                    {[extra.grade, extra.topic, extra.minutes ? `${extra.minutes} phút` : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </dd>
                </>
              )}
            </dl>
            {extra?.description && <p>{extra.description}</p>}
          </Card>
          <Card title="Đang dùng ở" testId="res-usage">
            <h3 className="acc-h3">Lesson của giáo trình ({places?.length ?? '…'})</h3>
            <ul className="acc-list">
              {(places ?? []).map((p) => (
                <li key={p.key} data-testid="res-lesson">
                  <a href={p.href}>{p.text}</a>
                </li>
              ))}
              {places && !places.length && <li className="acc-muted">Chưa lesson nào trỏ tới.</li>}
            </ul>
            <h3 className="acc-h3">Lớp ({usage?.classes.length ?? '…'})</h3>
            <ul className="acc-list">
              {(usage?.classes ?? []).map((k, i) => (
                <li key={i}>
                  {k.school} · {k.name}
                </li>
              ))}
              {usage && !usage.classes.length && <li className="acc-muted">Chưa lớp nào dùng.</li>}
            </ul>
          </Card>
        </div>
        <aside className="res-side">
          <Card title="Chế độ hiển thị" testId="res-visibility">
            <fieldset className="enroll-classes">
              <legend className="ui-sr">Chế độ hiển thị</legend>
              {(Object.keys(VISIBILITY_NAME) as Visibility[]).map((v) => (
                <label key={v} className="enroll-pick">
                  <input
                    type="radio"
                    name="res-visibility"
                    checked={visibility === v}
                    disabled={!manager}
                    onChange={() => void setVisibility(v)}
                    data-testid={`res-vis-${v}`}
                  />
                  <span className="enroll-pick__name">{VISIBILITY_NAME[v]}</span>
                  <span className="acc-muted">{VISIBILITY_HINT[v]}</span>
                </label>
              ))}
            </fieldset>
            {item.libStatus === 'pending' && <Badge tone="warn">Chờ duyệt</Badge>}
            {mine && !manager && draft && (
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                data-testid="res-submit"
                onClick={() => void submit()}
              >
                Trình duyệt công khai
              </button>
            )}
            {mine && item.libStatus === 'pending' && (
              <button type="button" className="ui-btn ui-btn--line" onClick={() => void withdraw()}>
                Rút lại
              </button>
            )}
          </Card>
          {(manager || item.reviewNote) && (
            <Card title="Học vụ" testId="res-academic">
              <p>
                Trạng thái duyệt: <b>{STATUS_NAME[item.libStatus]}</b>
              </p>
              {item.reviewNote && <p>Ghi chú lần duyệt trước: {item.reviewNote}</p>}
              {manager && item.libStatus === 'pending' && (
                <a className="ui-btn ui-btn--line" href="#/cho-duyet">
                  Mở màn Duyệt bài
                </a>
              )}
              {manager && item.libStatus === 'approved' && (
                <>
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    data-testid="kho-info"
                    onClick={() =>
                      void guard(async () => {
                        if (await editItemInfo(lib, { ...item, ...extra, id: item.id })) load();
                      })
                    }
                  >
                    Sửa mô tả
                  </button>
                  <button
                    type="button"
                    className="ui-btn ui-btn--danger-line"
                    onClick={() =>
                      void guard(async () => {
                        if (await unpublishItem(lib, item)) go('#/kho');
                      })
                    }
                  >
                    Gỡ khỏi thư viện…
                  </button>
                </>
              )}
            </Card>
          )}
          <Card title="Thao tác">
            {teacher && (
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                data-testid="kho-use"
                onClick={() =>
                  setUsing({
                    kind: item.kind === 'course' ? 'lesson' : 'item',
                    ref: item.id,
                    title: item.title,
                    itemKind: item.kind,
                  })
                }
              >
                Dùng cho buổi…
              </button>
            )}
            {item.kind === 'course' && !mine && author && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid="kho-clone"
                onClick={() => void guard(() => cloneCourse(item))}
              >
                Nhân bản về Của tôi
              </button>
            )}
            {item.kind === 'course' && mine && (
              <a className="ui-btn ui-btn--line" href={`#/c/${encodeURIComponent(item.id)}`}>
                {draft ? 'Sửa' : 'Mở'}
              </a>
            )}
            {item.kind === 'course' && mine && author && item.libStatus === 'approved' && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                onClick={() => void guard(() => newRevision(item))}
              >
                Bản mới
              </button>
            )}
            {mine && draft && item.kind !== 'course' && (
              <button
                type="button"
                className="ui-btn ui-btn--danger-line"
                data-testid="res-delete"
                onClick={() => void remove()}
              >
                Xóa…
              </button>
            )}
          </Card>
        </aside>
      </div>
      {using && me && <UseForSession me={me} item={using} onClose={() => setUsing(null)} />}
    </Shell>
  );
}

const VISIBILITY_HINT: Record<Visibility, string> = {
  private: 'chỉ chủ bài, cho lớp mình dạy',
  curriculum: 'lớp được gán giáo trình chứa bài',
  public: 'mọi giáo viên (Học vụ duyệt)',
};
