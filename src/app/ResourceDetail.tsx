// Chi tiết một tài nguyên (màn 2 bản phác; SPEC §11.3, §11.6 bản 3.2): trái là xem trước, thông tin, "Đang dùng
// ở" (lesson của giáo trình, lớp; chỉ là con trỏ); phải là chế độ hiển thị và thao tác. Chủ bài chỉ "Trình
// duyệt công khai"; Học vụ / Admin đổi chế độ trực tiếp. Máy chủ chỉ trả tên trường và lớp (K4), không có buổi.
import { useCallback, useEffect, useState } from 'react';
import { allSlides } from '../core/courseOps';
import {
  KIND_NAME,
  REVIEW_ON,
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
import { toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { Shell } from './AccountShell';
import { go } from './accountRoutes';
import { canAuthor, libApi } from './ctx';
import { NeedSchool, teach } from './KhoBai';
import { trashEntry } from './libActions';
import { LockButton } from './LibParts';
import { Badge, Card, ChoiceCards, MoreMenu } from './OpsKit';
import type { Picked } from './ResourcePicker';
import {
  cloneCourse,
  editCourse,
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
  /** Bài chính của lesson hay một mục trong set lesson. */
  how: 'main' | 'set';
}

/** Mọi chỗ trong giáo trình trỏ tới dòng bài (bài chính hoặc một mục trong set). */
export function lessonPlaces(list: Curriculum[], originId: string): Place[] {
  const out: Place[] = [];
  for (const c of list)
    for (const u of c.units)
      u.lessons.forEach((ref, li) => {
        const code = u.codes?.[li] || `Lesson ${li + 1}`;
        const add = (how: Place['how'], n: number) =>
          out.push({
            key: `${c.id}:${u.id}:${li}:${n}`,
            how,
            text: `${c.name} › ${u.name} › ${code}`,
            href: `#/giao-trinh?gt=${encodeURIComponent(c.id)}&muc=l.${encodeURIComponent(u.id)}.${li}`,
          });
        if (ref === originId) add('main', 0);
        (u.sets?.[li] ?? []).forEach((x, i) => x.ref === originId && add('set', i + 1));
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
  const [pickVis, setPickVis] = useState<Visibility | ''>('');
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
        <a href="#/kho">Về Thư viện</a>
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
      setPickVis('');
      load();
    });
  const entry = { ...item, visibility };
  const remove = () =>
    guard(async () => {
      if (await trashEntry(lib, entry)) go('#/kho/cua-toi');
    });

  const chosen: Visibility = pickVis || visibility;
  const sessions = usage?.sessions ?? [];
  const use = () =>
    setUsing({
      kind: item.kind === 'course' ? 'lesson' : 'item',
      ref: item.id,
      title: item.title,
      itemKind: item.kind,
    });
  const canClone = item.kind === 'course' && !mine && author;
  const canOpen = item.kind === 'course' && mine;
  const canRev = item.kind === 'course' && mine && author && item.libStatus === 'approved';
  const canDelete = mine && (author || manager);
  const facts = [extra?.grade, extra?.topic, extra?.minutes ? `${extra.minutes} phút` : null]
    .filter(Boolean)
    .join(' · ');
  const description = extra?.description || facts;

  return (
    <Shell title={item.title}>
      {/* 0.12.44: hàng đầu trang có đường dẫn, chip trạng thái và các nút (bỏ thẻ "Thao tác"). */}
      <div className="ops-pagehead" data-testid="res-head">
        <p className="ops-crumbs">
          <a href="#/kho">Thư viện</a>
          <span aria-hidden="true">›</span>
          <span>{KIND_NAME[item.kind]}</span>
          <Badge tone="info">{VISIBILITY_NAME[visibility]}</Badge>
          {REVIEW_ON && item.libStatus === 'pending' && <Badge tone="warn">Chờ duyệt</Badge>}
          {REVIEW_ON && item.libStatus === 'needs_fix' && <Badge tone="bad">Cần sửa</Badge>}
          {item.kind === 'course' && <Badge>bản {item.rev}</Badge>}
        </p>
        <span className="ops-pagehead__acts">
          {canClone && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="kho-clone"
              onClick={() => void guard(() => cloneCourse(item))}
            >
              Nhân bản về Của tôi
            </button>
          )}
          {canOpen && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() => void guard(() => editCourse(item.id))}
            >
              {draft ? 'Sửa' : 'Mở soạn'}
            </button>
          )}
          {teacher && (
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              data-testid="kho-use"
              onClick={use}
            >
              Dùng cho buổi…
            </button>
          )}
          {(canRev || canDelete) && (
            <MoreMenu label={`Thao tác khác: ${item.title}`}>
              {canRev && (
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => void guard(() => newRevision(item))}
                >
                  Bản mới
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  className="ui-btn ui-btn--danger-line"
                  data-testid="res-delete"
                  onClick={() => void remove()}
                >
                  Xóa…
                </button>
              )}
            </MoreMenu>
          )}
        </span>
      </div>
      <div className="res-two" data-testid="resource-detail">
        <div className="res-main">
          <section className="acc-card res-preview" data-testid="res-preview">
            {item.kind === 'course' && course && slide ? (
              <SlideThumb course={course} slide={slide} width={560} />
            ) : item.kind === 'pdf' && item.fileUrl ? (
              <iframe className="res-frame" src={item.fileUrl} title={item.title} />
            ) : item.kind === 'image' && item.fileUrl ? (
              <img className="res-media res-media--img" src={item.fileUrl} alt={item.title} />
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
            <p className={description ? undefined : 'acc-muted'} data-testid="res-desc">
              {description || 'Chưa có mô tả.'}
            </p>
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
              {extra?.description && facts && (
                <>
                  <dt>Khối · chủ đề</dt>
                  <dd>{facts}</dd>
                </>
              )}
            </dl>
          </Card>
          <Card title="Đang dùng ở" testId="res-usage">
            <p className="acc-muted">
              Lesson và buổi chỉ trỏ tới mục này: sửa mục thì mọi nơi thấy bản mới.
            </p>
            <h3 className="acc-h3">Lesson của giáo trình ({places?.length ?? '…'})</h3>
            <ul className="ops-uses">
              {(places ?? []).map((p) => (
                <li key={p.key} data-testid="res-lesson">
                  <a href={p.href}>{p.text}</a>
                  <Badge tone={p.how === 'main' ? 'info' : 'muted'}>
                    {p.how === 'main' ? 'bài chính' : 'trong set lesson'}
                  </Badge>
                </li>
              ))}
              {places && !places.length && <li className="acc-muted">Chưa lesson nào trỏ tới.</li>}
            </ul>
            <h3 className="acc-h3">Buổi đã thêm ({usage ? sessions.length : '…'})</h3>
            <ul className="ops-uses" data-testid="res-sessions">
              {sessions.map((x) => (
                <li key={`${x.schoolId}:${x.id}`} data-testid="res-session">
                  <a
                    href={`#/truong/${x.schoolId}/lop/${x.classId}?buoi=${encodeURIComponent(x.id)}`}
                  >
                    {x.klass} · {x.at ? day(x.at) : 'chưa xếp ngày'}
                    <span className="acc-muted"> · {x.school}</span>
                  </a>
                  <Badge tone={x.group === 'curriculum' ? 'info' : 'muted'}>
                    {x.group === 'curriculum' ? 'trong set lesson' : 'thêm vào buổi'}
                  </Badge>
                </li>
              ))}
              {usage && !sessions.length && (
                <li className="acc-muted">Chưa buổi nào thêm mục này.</li>
              )}
            </ul>
            <h3 className="acc-h3">Lớp ({usage?.classes.length ?? '…'})</h3>
            <ul className="ops-uses">
              {(usage?.classes ?? []).map((k, i) => (
                <li key={i}>
                  <span>
                    {k.name} <span className="acc-muted">· {k.school}</span>
                  </span>
                </li>
              ))}
              {usage && !usage.classes.length && <li className="acc-muted">Chưa lớp nào dùng.</li>}
            </ul>
          </Card>
        </div>
        <aside className="res-side">
          <Card title="Chế độ hiển thị" testId="res-visibility">
            <p className="acc-row">
              <LockButton lib={lib} me={me} item={entry} onChanged={load} />
              <span className="acc-muted">Icon khóa: chia sẻ hoặc khóa mục.</span>
            </p>
            <ChoiceCards
              name="res-visibility"
              legend="Chế độ hiển thị"
              testId="res-vis"
              disabled={!manager}
              value={chosen}
              onChange={setPickVis}
              options={(Object.keys(VISIBILITY_NAME) as Visibility[]).map((v) => ({
                value: v,
                label: VISIBILITY_NAME[v],
                hint: VISIBILITY_HINT[v],
                current: v === visibility,
              }))}
            />
            {manager ? (
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                data-testid="res-vis-apply"
                disabled={chosen === visibility}
                onClick={() => void setVisibility(chosen)}
              >
                {chosen === visibility
                  ? 'Đang dùng chế độ này'
                  : `Đổi sang "${VISIBILITY_NAME[chosen]}"`}
              </button>
            ) : (
              <p className="acc-muted">
                Chủ mục đổi bằng icon khóa; chọn chế độ là việc của Học vụ.
              </p>
            )}
            {REVIEW_ON && item.libStatus === 'pending' && <Badge tone="warn">Chờ duyệt</Badge>}
            {REVIEW_ON && mine && !manager && draft && (
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                data-testid="res-submit"
                onClick={() => void submit()}
              >
                Trình duyệt công khai
              </button>
            )}
            {REVIEW_ON && mine && item.libStatus === 'pending' && (
              <button type="button" className="ui-btn ui-btn--line" onClick={() => void withdraw()}>
                Rút lại
              </button>
            )}
          </Card>
          {(manager || (REVIEW_ON && item.reviewNote)) && (
            <Card title="Học vụ" testId="res-academic">
              {REVIEW_ON && (
                <p>
                  Trạng thái duyệt: <b>{STATUS_NAME[item.libStatus]}</b>
                </p>
              )}
              {REVIEW_ON && item.reviewNote && <p>Ghi chú lần duyệt trước: {item.reviewNote}</p>}
              {REVIEW_ON && manager && item.libStatus === 'pending' && (
                <a className="ui-btn ui-btn--line" href="#/cho-duyet">
                  Mở màn Duyệt bài
                </a>
              )}
              {manager && item.libStatus === 'approved' && (
                <span className="acc-row">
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
                  {REVIEW_ON && (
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
                  )}
                </span>
              )}
            </Card>
          )}
        </aside>
      </div>
      {using && me && <UseForSession me={me} item={using} onClose={() => setUsing(null)} />}
    </Shell>
  );
}

const VISIBILITY_HINT: Record<Visibility, string> = {
  private: 'chỉ chủ bài, cho lớp mình dạy',
  curriculum: 'lớp được gán giáo trình chứa bài',
  public: 'mọi giáo viên',
};
