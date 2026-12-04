// Trang buổi, tab Thông tin (bản phác `docs/ban-phac/mo-13a/trang-buoi-thong-tin.html`): "Thông tin chung" (ngày giờ,
// giáo viên; hình thức và chế độ buổi một hàng; mã vào buổi khi Live; tên buổi học; nội dung buổi học, gõ `@` lấy
// Thông tin của lesson) rồi Lesson Plan. Không có danh sách học sinh.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api } from '../core/apiClient';
import { sessionLink } from '../core/rosterRules';
import { MODE_NAME, MODES, type SessionMode } from '../core/schedule';
import { unitEntries } from '../core/curriculumData';
import type { Curriculum } from '../core/serverLib';
import { cleanHtml, isEmptyRich } from '../core/richText';
import { confirmDialog, toast } from '../ui/overlay';
import { whenText, type SessionView } from './ClassSchedule';
import { libApi } from './ctx';
import { foldName, type Person } from './MentionArea';
import { ContentEditor, type LessonOption } from './ContentEditor';
import { PlanEditor } from './PlanEditor';
import { Qr } from './QrCode';

export const LIVE_MODE_NAME = {
  present: 'Trình chiếu',
  live_course: 'Live Course',
  live_quiz: 'Live Quiz',
} as const;
export type LiveMode = keyof typeof LIVE_MODE_NAME;

interface InfoRef {
  curriculumId: string;
  lessonId: string;
  code: string;
  name: string;
  curriculum: string;
  /** Nội dung của lesson (HTML đã lọc). */
  info: string | null;
  /** Lesson Plan của lesson (HTML đã lọc). */
  plan: string | null;
  gone: boolean;
}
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
  teachers = [],
  call,
  onChanged,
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
  /** Giáo viên của trường, để gõ `@` chèn thẻ giáo viên. */
  teachers?: Person[];
  /** Không còn dùng ở tab này (khối "Buổi trước" đã bỏ); giữ để nơi gọi không phải đổi. */
  previous?: PrevReport | null;
  call: (method: 'PATCH', path: string, body: unknown) => Promise<unknown>;
  /** Báo nơi gọi đọc lại buổi (tên buổi, bài của buổi đổi). */
  onChanged?: () => void;
  /** Phần của Vận hành (dạy thay, nghỉ). */
  children?: ReactNode;
}) {
  const [cur, setCur] = useState<Curriculum[]>([]);
  const [branches, setBranches] = useState<{ id: string; curriculumId: string; name: string }[]>(
    [],
  );
  const [refs, setRefs] = useState<InfoRef[]>([]);
  const [prep, setPrep] = useState<{ html: string; content: string; title: string } | null>(null);
  const [title, setTitle] = useState('');
  const titleBox = useRef<HTMLInputElement>(null);
  const [atQ, setAtQ] = useState<string | null>(null);
  /** Đổi sau mỗi lần hệ thống điền hai ô từ lesson, để hai ô soạn nạp lại nội dung. */
  const [fill, setFill] = useState(0);
  useEffect(() => {
    void libApi()
      ?.curricula()
      .then(setCur, () => setCur([]));
    void api<{ branches: { id: string; curriculumId: string; name: string }[] }>(
      'GET',
      `/schools/${sid}/classes/${cid}/schedules`,
    ).then((r) => r.ok && setBranches(r.data.branches));
    void api<InfoRef[]>('GET', `${base}/info-refs`).then((r) => r.ok && setRefs(r.data));
    void api<{ html: string; content: string; title: string }>('GET', `${base}/prep`).then((r) => {
      const v = r.ok ? r.data : { html: '', content: '', title: '' };
      setPrep(v);
      setTitle(v.title);
    });
  }, [sid, cid, base]);

  const live = s.status === 'live';
  const mode = s.liveMode ?? 'present';
  const planned = canTeach && s.status === 'planned';
  const writable = canTeach && s.status !== 'cancelled';
  const options: (LessonOption & { curriculumId: string; lessonId: string })[] = branches
    .flatMap((b) => {
      const c = cur.find((x) => x.id === b.curriculumId);
      return (c?.units ?? []).flatMap((u) =>
        unitEntries(u).map((k) => ({
          key: `${c!.id}~${k.id}`,
          code: k.code,
          name: k.name,
          curriculum: c!.name,
          curriculumId: c!.id,
          lessonId: k.id,
        })),
      );
    })
    .filter((o, i, all) => all.findIndex((x) => x.key === o.key) === i);
  const saveRefs = async (next: { curriculumId: string; lessonId: string }[]) => {
    const r = await api('PUT', `${base}/info-refs`, {
      refs: next.map(({ curriculumId, lessonId }) => ({ curriculumId, lessonId })),
    });
    if (!r.ok) return toast(r.message, 'error');
    const got = await api<InfoRef[]>('GET', `${base}/info-refs`);
    if (got.ok) setRefs(got.data);
  };
  /** Chọn lesson bằng `@`: nhớ lesson, lấy thông tin của lesson (Nội dung, Lesson Plan) để chèn vào ô đang gõ. */
  const fetchRef = async (o: LessonOption) => {
    const opt = options.find((x) => x.key === o.key);
    if (!opt) return null;
    if (!refs.some((r) => r.curriculumId === opt.curriculumId && r.lessonId === opt.lessonId))
      await saveRefs([...refs, { curriculumId: opt.curriculumId, lessonId: opt.lessonId }]);
    const got = await api<InfoRef[]>('GET', `${base}/info-refs`);
    return got.ok
      ? (got.data.find((r) => r.curriculumId === opt.curriculumId && r.lessonId === opt.lessonId) ??
          null)
      : null;
  };
  const fetchInfo = async (o: LessonOption) => (await fetchRef(o))?.info ?? null;
  const fetchPlan = async (o: LessonOption) => (await fetchRef(o))?.plan ?? null;
  const saveContent = async (html: string) => {
    const r = await api('PUT', `${base}/prep`, { content: html });
    if (!r.ok) return toast(r.message, 'error');
    setPrep((p) => p && { ...p, content: html });
    toast('Đã lưu nội dung.');
  };
  const saveTitle = async (text: string) => {
    if (!prep || text.trim() === prep.title.trim()) return;
    const r = await api('PUT', `${base}/prep`, { title: text });
    if (!r.ok) return toast(r.message, 'error');
    setPrep((p) => p && { ...p, title: text.trim() });
    toast('Đã lưu tên buổi học.');
    onChanged?.();
  };
  const onTitle = (v: string, caret: number) => {
    setTitle(v);
    const m = /@([^@]{0,40})$/.exec(v.slice(0, caret));
    setAtQ(writable && m ? m[1] : null);
  };
  const needle = foldName(atQ ?? '');
  const pickList = options
    .filter((o) => !needle || foldName(`${o.code} ${o.name}`).includes(needle))
    .slice(0, 8);
  /**
   * Chọn `@bài` ở Tên buổi học: chữ `@…` thành tên bài, bài thành bài của buổi, rồi điền Nội dung buổi học và
   * Lesson Plan từ lesson. Hai ô đã có chữ thì hỏi Thay / Thêm vào cuối / Giữ nguyên.
   */
  const pickLesson = async (o: (typeof options)[number]) => {
    if (!prep) return;
    const caret = titleBox.current?.selectionStart ?? title.length;
    const head = title.slice(0, caret).replace(/@[^@]{0,40}$/, '');
    const next = `${head}${o.name}${title.slice(caret)}`.slice(0, 200);
    setAtQ(null);
    setTitle(next);
    const named = await api('PUT', `${base}/prep`, { title: next });
    if (!named.ok) return toast(named.message, 'error');
    const branch = branches.find((b) => b.curriculumId === o.curriculumId)?.id;
    if (planned && branch)
      await call('PATCH', base, { lesson: { items: [{ branch, ref: o.lessonId }] } });
    if (!refs.some((r) => r.curriculumId === o.curriculumId && r.lessonId === o.lessonId))
      await saveRefs([...refs, { curriculumId: o.curriculumId, lessonId: o.lessonId }]);
    const got = await api<InfoRef[]>('GET', `${base}/info-refs`);
    const src = got.ok
      ? got.data.find((r) => r.curriculumId === o.curriculumId && r.lessonId === o.lessonId)
      : undefined;
    const info = src?.info ?? '';
    const plan = src?.plan ?? '';
    let content = prep.content;
    let html = prep.html;
    if (!isEmptyRich(info) || !isEmptyRich(plan)) {
      let how: 'replace' | 'append' | 'keep' = 'replace';
      if (!isEmptyRich(prep.content) || !isEmptyRich(prep.html)) {
        const d = await confirmDialog({
          title: 'Buổi đã có nội dung',
          body: `Nội dung buổi học và Lesson Plan đã có chữ. Điền thông tin của "${o.name}" thế nào?`,
          confirmLabel: 'Thay',
          extraLabel: 'Thêm vào cuối',
          cancelLabel: 'Giữ nguyên',
        });
        how = d.ok ? 'replace' : d.extra ? 'append' : 'keep';
      }
      if (how !== 'keep') {
        const mix = (old: string, add: string) =>
          isEmptyRich(add) ? old : how === 'append' ? cleanHtml(`${old}${add}`) : add;
        content = mix(prep.content, info);
        html = mix(prep.html, plan);
      }
    }
    const r = await api('PUT', `${base}/prep`, { content, html });
    if (!r.ok) return toast(r.message, 'error');
    setPrep((p) => p && { ...p, title: next.trim(), content, html });
    setFill((n) => n + 1);
    toast('Đã điền thông tin buổi học từ bài.');
    onChanged?.();
  };
  const savePlan = async (html: string) => {
    const r = await api('PUT', `${base}/prep`, { html });
    if (!r.ok) return toast(r.message, 'error');
    setPrep((p) => p && { ...p, html });
    toast('Đã lưu Lesson Plan.');
  };

  return (
    <div className="sb-tab" data-testid="tab-info">
      <section className="acc-card" data-testid="prep-part1">
        <h3 className="ses-h">Thông tin chung</h3>
        <div className="ses-line">
          <span className="ses-kv">
            <span className="acc-muted">Ngày giờ</span>
            <b>
              {whenText(s.scheduledAt)} · {s.minutes} phút
            </b>
          </span>
          <span className="ses-kv">
            <span className="acc-muted">Giáo viên</span>
            <b>{teacherName}</b>
          </span>
          {s.meetLink && (
            <a href={s.meetLink} target="_blank" rel="noopener noreferrer">
              Link học trực tuyến
            </a>
          )}
        </div>
        <div className="ses-line">
          <label className="ses-kv">
            <span className="acc-muted">Hình thức</span>
            <select
              className="ui-input ses-select"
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
          <label className="ses-kv">
            <span className="acc-muted">Chế độ buổi</span>
            <select
              className="ui-input ses-select"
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
        <div className="ops-field ses-title">
          <label className="ops-field__label" htmlFor="sb-title">
            Tên buổi học · gõ @ để chọn bài trong giáo trình
          </label>
          <input
            id="sb-title"
            ref={titleBox}
            className="ui-input"
            value={title}
            maxLength={200}
            disabled={!writable || !prep}
            placeholder="Tên buổi học"
            data-testid="sb-title"
            onChange={(e) =>
              onTitle(e.target.value, e.target.selectionStart ?? e.target.value.length)
            }
            onBlur={() => {
              setAtQ(null);
              void saveTitle(title);
            }}
          />
          {atQ !== null && (
            <ul className="mention-list" data-testid="title-at-list">
              {pickList.map((o) => (
                <li key={o.key}>
                  <button
                    type="button"
                    // Giữ con trỏ trong ô đang gõ.
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => void pickLesson(o)}
                  >
                    <span className="gt-node__code">{o.code}</span>
                    {o.name} <span className="acc-muted">{o.curriculum}</span>
                  </button>
                </li>
              ))}
              {!pickList.length && <li className="acc-muted">Không có lesson khớp.</li>}
            </ul>
          )}
        </div>
        <div className="ops-field">
          <span className="ops-field__label">Nội dung buổi học</span>
          {prep ? (
            <ContentEditor
              key={`c${fill}`}
              value={prep.content}
              editable={writable}
              options={options}
              roster={roster}
              teachers={teachers}
              fetchInfo={fetchInfo}
              onSave={(html) => void saveContent(html)}
            />
          ) : (
            <p className="acc-muted">Đang tải…</p>
          )}
        </div>
      </section>

      <section className="acc-card">
        {prep ? (
          <PlanEditor
            key={`p${fill}`}
            sid={sid}
            cid={cid}
            value={prep.html}
            editable={writable}
            roster={roster}
            teachers={teachers}
            options={options}
            fetchPlan={fetchPlan}
            onSave={(html) => void savePlan(html)}
          />
        ) : (
          <p className="acc-muted">Đang tải…</p>
        )}
      </section>

      {children}
    </div>
  );
}
