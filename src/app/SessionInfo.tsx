// Trang buổi, tab Thông tin: hình thức và chế độ buổi (một hàng), mã vào buổi khi là chế độ Live; thể loại,
// "Buổi n/m"; "Bài của buổi" (lesson thêm ở Bài giảng) hoặc "Theo kế hoạch"; gõ `@` lấy Thông tin của lesson (tự
// cập nhật, "Chép vào Lesson Plan"); viết thêm; Lesson Plan; "Buổi trước". Không có danh sách học sinh.
import { useEffect, useState, type ReactNode } from 'react';
import { api } from '../core/apiClient';
import { sessionLink } from '../core/rosterRules';
import { MODE_NAME, MODES, type SessionMode } from '../core/schedule';
import { unitEntries, type LessonInfo } from '../core/curriculumData';
import type { Curriculum, ItemKind } from '../core/serverLib';
import { toast } from '../ui/overlay';
import { whenText, type SessionView } from './ClassSchedule';
import { libApi } from './ctx';
import { teach } from './KhoBai';
import { foldName, type Person } from './MentionArea';
import { Badge, dateText } from './OpsKit';
import { PlanEditor } from './PlanEditor';
import { Qr } from './QrCode';

export const LIVE_MODE_NAME = {
  present: 'Trình chiếu',
  live_course: 'Live Course',
  live_quiz: 'Live Quiz',
} as const;
export type LiveMode = keyof typeof LIVE_MODE_NAME;

/** Chip điền nhanh của buổi tự do. */
const FREE_CHIPS = ['Thuyết trình', 'Vocab', 'Reading', 'Grammar', 'Writing'];
const DEFAULT_QUOTA = 6;
const INFO = [
  ['objective', 'Mục tiêu'],
  ['content', 'Nội dung'],
  ['activities', 'Hoạt động'],
] as const;
interface InfoRef {
  curriculumId: string;
  lessonId: string;
  code: string;
  name: string;
  curriculum: string;
  info: LessonInfo | null;
  gone: boolean;
}
const esc = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
function InfoText({ info }: { info: LessonInfo | null | undefined }) {
  return (
    <>
      {INFO.map(
        ([key, name]) =>
          info?.[key] && (
            <div key={key}>
              <span className="acc-muted">{name}</span>
              <p className="pre-line">{info[key]}</p>
            </div>
          ),
      )}
    </>
  );
}
const KINDS = [
  ['auto', 'Giáo trình'],
  ['free', 'Tự do'],
  ['review', 'Ôn tập'],
  ['test', 'Kiểm tra'],
] as const;

export interface PrevReport {
  id: string;
  at: number | null;
  absentNames: string[];
  summary: string | null;
  homeworkText: string | null;
  issues: string | null;
}

export function SessionInfo({
  sid,
  cid,
  base,
  s,
  canTeach,
  teacherName,
  joinCode,
  roster,
  previous,
  call,
  children,
}: {
  sid: string;
  cid: string;
  /** Đường API của buổi. */
  base: string;
  s: SessionView & { liveMode?: LiveMode };
  canTeach: boolean;
  teacherName: string;
  joinCode: string | null;
  roster: Person[];
  /** Buổi trước: `undefined` đang tải, `null` chưa có. */
  previous: PrevReport | null | undefined;
  call: (method: 'PATCH', path: string, body: unknown) => Promise<unknown>;
  /** Phần của Vận hành (dạy thay, nghỉ). */
  children?: ReactNode;
}) {
  const [cur, setCur] = useState<Curriculum[]>([]);
  const [branches, setBranches] = useState<{ id: string; curriculumId: string; name: string }[]>(
    [],
  );
  const [refs, setRefs] = useState<InfoRef[]>([]);
  /** Đổi để trình soạn Lesson Plan đọc lại chữ vừa chép vào. */
  const [planRev, setPlanRev] = useState(0);
  const [prep, setPrep] = useState<{ html: string; content: string } | null>(null);
  const [content, setContent] = useState('');
  const [at, setAt] = useState('');
  useEffect(() => {
    void libApi()
      ?.curricula()
      .then(setCur, () => setCur([]));
    void api<{ branches: { id: string; curriculumId: string; name: string }[] }>(
      'GET',
      `/schools/${sid}/classes/${cid}/schedules`,
    ).then((r) => r.ok && setBranches(r.data.branches));
    void api<InfoRef[]>('GET', `${base}/info-refs`).then((r) => r.ok && setRefs(r.data));
    void api<{ html: string; content: string }>('GET', `${base}/prep`).then((r) => {
      const v = r.ok ? r.data : { html: '', content: '' };
      setPrep(v);
      setContent(v.content);
    });
  }, [sid, cid, base]);

  const live = s.status === 'live';
  const mode = s.liveMode ?? 'present';
  const planned = canTeach && s.status === 'planned';
  const writable = canTeach && s.status !== 'cancelled';
  const kind = s.lesson.kind === 'lesson' ? 'auto' : s.lesson.kind;
  const mains = s.lesson.items.filter((i) => i.ref);
  const main = s.lesson.items.find((i) => i.unit);
  /** Lesson của giáo trình gán theo nhánh. */
  const lessonOf = (branch: string, ref: string) => {
    const c = cur.find((x) => x.id === branches.find((b) => b.id === branch)?.curriculumId);
    return c?.units.flatMap((u) => unitEntries(u)).find((k) => k.id === ref) ?? null;
  };
  const needle = foldName(at.replace(/^.*@/, '').trim());
  const asking = at.includes('@');
  const options = branches
    .flatMap((b) => {
      const c = cur.find((x) => x.id === b.curriculumId);
      return (c?.units ?? []).flatMap((u) =>
        unitEntries(u).map((k) => ({ curriculumId: c!.id, curriculum: c!.name, k })),
      );
    })
    .filter(
      (o) =>
        !refs.some((r) => r.curriculumId === o.curriculumId && r.lessonId === o.k.id) &&
        (!needle || foldName(`${o.k.code} ${o.k.name}`).includes(needle)),
    );
  const saveRefs = async (next: { curriculumId: string; lessonId: string }[]) => {
    const r = await api('PUT', `${base}/info-refs`, {
      refs: next.map(({ curriculumId, lessonId }) => ({ curriculumId, lessonId })),
    });
    if (!r.ok) return toast(r.message, 'error');
    const got = await api<InfoRef[]>('GET', `${base}/info-refs`);
    if (got.ok) setRefs(got.data);
  };
  const saveContent = async (text: string) => {
    if (!prep || text.trim() === prep.content.trim()) return;
    const r = await api('PUT', `${base}/prep`, { content: text });
    if (!r.ok) return toast(r.message, 'error');
    setPrep((p) => p && { ...p, content: text });
    toast('Đã lưu nội dung.');
  };
  const savePlan = async (html: string) => {
    const r = await api('PUT', `${base}/prep`, { html });
    if (!r.ok) return toast(r.message, 'error');
    setPrep((p) => p && { ...p, html });
    toast('Đã lưu Lesson Plan.');
  };
  /** Chép Thông tin vào Lesson Plan: bản đã chép giữ nguyên, sửa được (GT-17). */
  const copyToPlan = async (r: InfoRef) => {
    if (!prep) return;
    const block = [
      `<p><b>${esc(`${r.code} · ${r.name}`)}</b></p>`,
      ...INFO.flatMap(([key, name]) =>
        r.info?.[key] ? [`<p><b>${name}:</b> ${esc(r.info[key])}</p>`] : [],
      ),
    ].join('');
    await savePlan(prep.html + block);
    setPlanRev((n) => n + 1);
  };

  return (
    <div className="sb-tab" data-testid="tab-info">
      <section className="acc-card" data-testid="prep-part1">
        <dl className="ops-kv">
          <dt>Ngày giờ</dt>
          <dd>
            {whenText(s.scheduledAt)} · {s.minutes} phút
          </dd>
          <dt>Giáo viên</dt>
          <dd>{teacherName}</dd>
          {s.meetLink && (
            <>
              <dt>Trực tuyến</dt>
              <dd>
                <a href={s.meetLink} target="_blank" rel="noopener noreferrer">
                  Link học trực tuyến
                </a>
              </dd>
            </>
          )}
        </dl>
        <div className="ses-row">
          <label className="ops-field">
            <span className="ops-field__label">Hình thức</span>
            <select
              className="ui-input"
              value={s.mode}
              disabled={!planned}
              data-testid="sb-mode"
              onChange={(e) => void call('PATCH', base, { mode: e.target.value as SessionMode })}
            >
              {MODES.map((m) => (
                <option key={m} value={m}>
                  {MODE_NAME[m]}
                </option>
              ))}
            </select>
          </label>
          <label className="ops-field">
            <span className="ops-field__label">Chế độ buổi</span>
            <select
              className="ui-input"
              value={mode}
              disabled={!writable || s.status === 'done'}
              data-testid="prep-live-mode"
              onChange={(e) => void call('PATCH', base, { liveMode: e.target.value as LiveMode })}
            >
              {(Object.keys(LIVE_MODE_NAME) as LiveMode[]).map((m) => (
                <option key={m} value={m}>
                  {LIVE_MODE_NAME[m]}
                </option>
              ))}
            </select>
          </label>
        </div>
        {live && joinCode && (
          <div className="acc-row" data-testid="panel-join">
            <Qr text={sessionLink(location.origin, joinCode)} width={150} testId="session-qr" />
            <div className="acc-group">
              <span className="acc-muted">Mã buổi</span>
              <b className="acc-code ops-stat__value" data-testid="session-code">
                {joinCode}
              </b>
              <span className="acc-muted">
                Học sinh mở {location.origin}/#/hoc, nhập mã (hoặc quét QR), chọn tên.
              </span>
            </div>
          </div>
        )}
        {mode !== 'present' && s.status === 'planned' && (
          <p className="acc-muted" data-testid="sb-code-later">
            Mã vào buổi có khi bắt đầu buổi.
          </p>
        )}
        <a className="acc-link" href={`#/truong/${sid}/lop/${cid}`} data-testid="prep-class-link">
          Xem trang lớp
        </a>
      </section>

      <section className="acc-card" data-testid="sb-content">
        <div className="ses-row ses-row--lesson">
          <label className="ops-field">
            <span className="ops-field__label">Thể loại</span>
            <select
              className="ui-input"
              value={kind}
              disabled={!planned}
              data-testid="sb-kind"
              onChange={(e) => void call('PATCH', base, { lesson: e.target.value })}
            >
              {KINDS.map(([v, name]) => (
                <option key={v} value={v}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {kind === 'auto' && main?.unit && (
            <span
              className={main.unit.over ? 'ses-count acc-warn' : 'ses-count'}
              data-testid="prep-unit"
              title={main.unit.unitName}
            >
              {main.unit.unitName} · Buổi {main.unit.n}/{main.unit.quota ?? DEFAULT_QUOTA}
            </span>
          )}
        </div>

        {kind === 'auto' && (
          <>
            {mains.map((m) => {
              const l = lessonOf(m.branch, m.ref!);
              return (
                <article key={`${m.branch}~${m.ref}`} className="sb-lesson" data-testid="sb-lesson">
                  <div className="acc-row acc-row--between">
                    <span>
                      <Badge tone={s.lesson.kind === 'lesson' ? 'info' : 'muted'}>
                        {s.lesson.kind === 'lesson' ? 'Bài của buổi' : 'Theo kế hoạch'}
                      </Badge>{' '}
                      <b>
                        {l?.code ? `${l.code} · ` : ''}
                        {m.title ?? l?.name ?? 'Lesson không còn'}
                      </b>
                    </span>
                    {m.itemId && (
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        onClick={() => teach({ kind: m.kind as ItemKind, id: m.itemId! })}
                      >
                        Mở bài
                      </button>
                    )}
                  </div>
                  <InfoText info={l?.info} />
                </article>
              );
            })}
            {s.lesson.items.some((i) => !i.ref) && (
              <p>
                <Badge tone="warn">Hết bài của nhánh</Badge>{' '}
                <span className="acc-muted">
                  Học vụ bổ sung giáo trình, hoặc đổi thể loại buổi.
                </span>
              </p>
            )}
          </>
        )}
        {refs.map((r) => (
          <article
            key={`${r.curriculumId}~${r.lessonId}`}
            className="sb-lesson"
            data-testid="sb-info-ref"
          >
            <div className="acc-row acc-row--between">
              <span>
                <b>
                  @{r.code} · {r.name}
                </b>{' '}
                <span className="acc-muted">{r.curriculum}</span>
              </span>
              {writable && (
                <span className="acc-actions">
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    data-testid="sb-info-copy"
                    disabled={!r.info || !prep}
                    onClick={() => void copyToPlan(r)}
                  >
                    Chép vào Lesson Plan
                  </button>
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    onClick={() => void saveRefs(refs.filter((x) => x !== r))}
                  >
                    Bỏ
                  </button>
                </span>
              )}
            </div>
            <InfoText info={r.info} />
            {!r.info && <p className="acc-muted">Lesson chưa có thông tin.</p>}
          </article>
        ))}
        {writable && (
          <label className="ops-field">
            <span className="ops-field__label">Lấy thông tin lesson</span>
            <input
              className="ui-input"
              value={at}
              placeholder="Gõ @ rồi mã hoặc tên lesson"
              data-testid="lesson-at"
              onChange={(e) => setAt(e.target.value)}
            />
          </label>
        )}
        {writable && asking && (
          <ul className="mention-list" data-testid="lesson-at-list">
            {options.slice(0, 12).map((o) => (
              <li key={`${o.curriculumId}~${o.k.id}`}>
                <button
                  type="button"
                  onClick={() => {
                    setAt('');
                    void saveRefs([...refs, { curriculumId: o.curriculumId, lessonId: o.k.id }]);
                  }}
                >
                  <span className="gt-node__code">{o.k.code}</span>
                  {o.k.name} <span className="acc-muted">{o.curriculum}</span>
                </button>
              </li>
            ))}
            {!options.length && <li className="acc-muted">Không có lesson khớp.</li>}
          </ul>
        )}
        {kind === 'free' && writable && (
          <span className="acc-row" role="group" aria-label="Điền nhanh">
            {FREE_CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                className="ui-btn ui-btn--line"
                onClick={() => {
                  const next = content.trim() ? `${content.trimEnd()}\n${c}: ` : `${c}: `;
                  setContent(next);
                  void saveContent(next);
                }}
              >
                {c}
              </button>
            ))}
          </span>
        )}
        <label className="ops-field">
          <span className="ops-field__label">
            {kind === 'auto' ? 'Viết thêm' : 'Nội dung buổi'}
          </span>
          <textarea
            className="ui-input ops-note-input"
            value={content}
            disabled={!writable || !prep}
            maxLength={4000}
            data-testid="sb-content-note"
            onChange={(e) => setContent(e.target.value)}
            onBlur={() => void saveContent(content)}
          />
        </label>
      </section>

      <section className="acc-card">
        {prep ? (
          <PlanEditor
            key={planRev}
            sid={sid}
            cid={cid}
            value={prep.html}
            editable={writable}
            roster={roster}
            onSave={(html) => void savePlan(html)}
          />
        ) : (
          <p className="acc-muted">Đang tải…</p>
        )}
      </section>

      <section className="acc-card sb-prev" data-testid="prep-box-last">
        <h3 className="acc-h3">Buổi trước{previous?.at ? ` · ${dateText(previous.at)}` : ''}</h3>
        {previous === undefined && <p className="acc-muted">Đang tải…</p>}
        {previous === null && <p className="acc-muted">Chưa có buổi trước đã dạy.</p>}
        {previous && (
          <>
            <b>A. Gửi phụ huynh</b>
            <p className="pre-line">
              Nhận xét chung: {previous.summary || 'chưa viết'}
              {'\n'}Bài tập về nhà: {previous.homeworkText || 'không ghi'}
            </p>
            <b>B. Nội bộ</b>
            <p className="pre-line">Vấn đề và Kiến nghị: {previous.issues || 'không ghi'}</p>
            <span className="acc-muted">Vắng: {previous.absentNames.join(', ') || 'không'}</span>
          </>
        )}
      </section>
      {children}
    </div>
  );
}
