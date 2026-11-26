// Trang buổi, tab Thông tin: hình thức và chế độ buổi (một hàng), mã vào buổi khi là chế độ Live; thể loại,
// giáo trình, Unit, "Buổi n/m" (một hàng); nội dung (gõ `@` chọn lesson, viết thêm); Lesson Plan; "Buổi trước".
// Không có danh sách học sinh ở tab này.
import { useEffect, useState, type ReactNode } from 'react';
import { api } from '../core/apiClient';
import { sessionLink } from '../core/rosterRules';
import { MODE_NAME, MODES, type SessionMode } from '../core/schedule';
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
  const [pickedBranch, setBranch] = useState('');
  const [pickedUnit, setUnit] = useState('');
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
  const branch =
    branches.find((b) => b.id === pickedBranch) ??
    branches.find((b) => b.id === mains[0]?.branch) ??
    branches[0];
  const gt = cur.find((c) => c.id === branch?.curriculumId);
  const main = s.lesson.items.find((i) => i.branch === branch?.id);
  const unit =
    gt?.units.find((u) => u.id === pickedUnit) ??
    gt?.units.find((u) => u.lessons.includes(main?.ref ?? '')) ??
    gt?.units[0];
  /** Tên, mã, ba ô của một lesson trong các giáo trình đã gán. */
  const lessonOf = (ref: string) => {
    for (const c of cur)
      for (const u of c.units) {
        const i = u.lessons.indexOf(ref);
        if (i >= 0)
          return { code: u.codes?.[i] ?? '', info: u.infos?.[i] ?? null, item: c.items[ref] };
      }
    return null;
  };
  const needle = foldName(at.replace(/^.*@/, '').trim());
  const asking = at.includes('@');
  // Chưa gõ gì sau `@`: lesson của Unit đang chọn; gõ thêm: tìm trong cả giáo trình.
  const options = (needle ? (gt?.units ?? []) : unit ? [unit] : []).flatMap((u) =>
    u.lessons
      .map((ref, i) => ({
        ref,
        code: u.codes?.[i] ?? '',
        title: gt?.items[ref]?.title ?? 'Thiếu bài',
      }))
      .filter((l) => !needle || foldName(`${l.code} ${l.title}`).includes(needle)),
  );
  const pickLesson = async (ref: string) => {
    if (!branch) return;
    const items = [
      ...mains
        .filter((m) => m.branch !== branch.id)
        .map((m) => ({ branch: m.branch, ref: m.ref! })),
      { branch: branch.id, ref },
    ];
    setAt('');
    await call('PATCH', base, { lesson: { items } });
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
    toast('Đã lưu Lesson Plan.');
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
        <div className="sb-row">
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
        <div className="sb-row sb-row--lesson">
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
          {kind === 'auto' && (
            <>
              <label className="ops-field">
                <span className="ops-field__label">Giáo trình</span>
                <select
                  className="ui-input"
                  value={branch?.id ?? ''}
                  data-testid="sb-branch"
                  onChange={(e) => {
                    setBranch(e.target.value);
                    setUnit('');
                  }}
                >
                  {!branches.length && <option value="">Lớp chưa có giáo trình</option>}
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ops-field">
                <span className="ops-field__label">Unit</span>
                <select
                  className="ui-input"
                  value={unit?.id ?? ''}
                  data-testid="sb-unit"
                  onChange={(e) => setUnit(e.target.value)}
                >
                  {(gt?.units ?? []).map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </label>
              {main?.unit && (
                <span
                  className={main.unit.over ? 'sb-count acc-warn' : 'sb-count'}
                  data-testid="prep-unit"
                  title={main.unit.unitName}
                >
                  Buổi {main.unit.n}/{main.unit.quota ?? DEFAULT_QUOTA}
                </span>
              )}
            </>
          )}
        </div>

        {kind === 'auto' && (
          <>
            {mains.map((m) => {
              const l = lessonOf(m.ref!);
              return (
                <article key={m.branch} className="sb-lesson" data-testid="sb-lesson">
                  <div className="acc-row acc-row--between">
                    <b>
                      {l?.code ? `${l.code} · ` : ''}
                      {m.title ?? l?.item?.title ?? 'Thiếu bài (chưa duyệt)'}
                    </b>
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
                  {(
                    [
                      ['Mục tiêu', l?.info?.objective],
                      ['Nội dung', l?.info?.content],
                      ['Hoạt động', l?.info?.activities],
                    ] as const
                  ).map(
                    ([name, text]) =>
                      text && (
                        <div key={name}>
                          <span className="acc-muted">{name}</span>
                          <p className="pre-line">{text}</p>
                        </div>
                      ),
                  )}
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
            {planned && (
              <label className="ops-field">
                <span className="ops-field__label">Chọn lesson</span>
                <input
                  className="ui-input"
                  value={at}
                  placeholder="Gõ @ để chọn lesson"
                  data-testid="lesson-at"
                  onChange={(e) => setAt(e.target.value)}
                />
              </label>
            )}
            {planned && asking && (
              <ul className="mention-list" data-testid="lesson-at-list">
                {options.slice(0, 12).map((l) => (
                  <li key={l.ref}>
                    <button type="button" onClick={() => void pickLesson(l.ref)}>
                      <span className="gt-node__code">{l.code}</span>
                      {l.title}
                    </button>
                  </li>
                ))}
                {!options.length && <li className="acc-muted">Không có lesson khớp.</li>}
              </ul>
            )}
            {planned && s.lesson.kind === 'lesson' && (
              <button
                type="button"
                className="acc-link"
                onClick={() => void call('PATCH', base, { lesson: 'auto' })}
              >
                Về lesson theo kế hoạch
              </button>
            )}
          </>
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
