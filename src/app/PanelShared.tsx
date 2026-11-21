// Panel của Task: Ký hiệu, Task chung, Liên kết Task chung, Từ khóa, Gán bằng chứng (mốc 10 đợt 9–10;
// `docs/DE-XUAT-KE-HOACH-MOC-10.md` mục 4.1–4.3). Mọi thay đổi đi qua `taskOps` (store.edit, SPEC §1.4).
import { useState, useSyncExternalStore } from 'react';
import { contentAt } from '../lecture/style';
import {
  evidenceLinks,
  keywordsOf,
  linkRole,
  MARK_ICONS,
  MAX_SHARED,
  roleLabel,
  SHARED_MODES,
  SHARED_ROLES,
  sharedFor,
  sharedTasksOf,
  sentenceSpans,
  taskMarks,
  type SharedMode,
} from '../core/sharedTask';
import { htmlToPlain } from '../core/templateSlots';
import type { Layer, Obj, Slide } from '../core/types';
import { quizDataOf } from '../lecture/card/quiz';
import { LectureIcon } from '../lecture/icons';
import { indexText } from '../lecture/textMarks';
import { NumberField, revealSection, Row, Section, Segmented, Switch } from '../ui/fields';
import { toast } from '../ui/overlay';
import { store } from './ctx';
import { hintObject } from './panelHint';
import {
  addSharedTask,
  setEvidenceOf,
  setKeywordList,
  setLinkRole,
  setMark,
  setSharedOpts,
  toggleShared,
} from './taskOps';

// ---------- Câu hỏi và câu chữ ----------

/** Một câu hỏi của bài học có thể gán bằng chứng: Task chứa nó, khóa `q`, nhãn. */
export interface LessonQuestion {
  task: string;
  q: string;
  label: string;
}
const plain = (html: unknown) =>
  htmlToPlain(String(html ?? ''))
    .replace(/\s+/g, ' ')
    .trim();

/** Câu hỏi của các Task thường trong bài học (Quiz Card, FreeQuiz, quiz đối tượng). */
export function lessonQuestions(slide: Slide, lessonId: string): LessonQuestion[] {
  const out: LessonQuestion[] = [];
  const tasks = slide.layers.filter((l) => l.parent === lessonId && l.kind === 'task');
  const marks = taskMarks(tasks);
  tasks.forEach((t, ti) => {
    if (t.task?.shared) return;
    const m = marks[ti];
    const tag = m.kind === 'num' ? `Task ${m.n}` : m.label;
    for (const o of t.objects) {
      const quiz = quizDataOf(o, t.objects);
      quiz?.questions?.forEach((q, i) => {
        const text = plain((q as { prompt?: unknown }).prompt);
        out.push({
          task: t.id,
          q: `${o.id}:${q.id}`,
          label: `${tag} · Câu ${i + 1}${text ? `: ${text.slice(0, 48)}` : ''}`,
        });
      });
    }
  });
  return out;
}

/** Text của Task chung và các câu của nó (đếm như khi dạy). */
function textsOf(layer: Layer): { obj: Obj; sentences: string[] }[] {
  return layer.objects
    .filter((o) => o.type === 'text')
    .map((o) => {
      const t = htmlToPlain(String(contentAt(o, 0) ?? ''));
      return { obj: o, sentences: sentenceSpans(t).map(([a, b]) => t.slice(a, b)) };
    })
    .filter((x) => x.sentences.length);
}

/**
 * Câu đang bôi chọn trên màn thao tác (trong một Text của Task chung): đích `<id>#<n>` của mọi câu chạm vào
 * vùng chọn. Không có vùng chọn trong Text thì [].
 */
export function selectionTargets(layer: Layer): string[] {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) return [];
  const r = sel.getRangeAt(0);
  const host = (r.startContainer.parentElement ?? null)?.closest<HTMLElement>('[data-oid]');
  const id = host?.dataset.oid;
  if (!host || !id || !layer.objects.some((o) => o.id === id && o.type === 'text')) return [];
  const inner = host.querySelector<HTMLElement>('.lt-text__inner') ?? host;
  const idx = indexText(inner);
  const pos = (node: Node, off: number) => {
    const n = idx.nodes.find((x) => x.node === node);
    return n ? n.start + off : node === inner ? 0 : -1;
  };
  const a = pos(r.startContainer, r.startOffset);
  let b = pos(r.endContainer, r.endOffset);
  if (a < 0) return [];
  if (b < 0) b = idx.text.length;
  return sentenceSpans(idx.text).flatMap(([s, e], n) => (s < b && e > a ? [`${id}#${n}`] : []));
}

/** Câu đang chọn để gán bằng chứng (giữ khi chuyển từ Panel của Task sang Panel của Task chung). */
let pickQ: string | null = null;
const pickSubs = new Set<() => void>();
const pickStore = {
  get: () => pickQ,
  set: (q: string | null) => {
    pickQ = q;
    pickSubs.forEach((f) => f());
  },
  subscribe: (f: () => void) => {
    pickSubs.add(f);
    return () => void pickSubs.delete(f);
  },
};

// ---------- Các mục ----------

type MarkKind = 'auto' | 'num' | 'icon';

/** Ký hiệu ở menu Task: số tự đánh, số tay, hoặc icon (mục 4.2). */
export function MarkSection({ layer }: { layer: Layer }) {
  const m = layer.task?.mark;
  const kind: MarkKind = !m ? 'auto' : m.kind === 'icon' ? 'icon' : 'num';
  const tasks = store.slide.layers.filter((l) => l.parent === layer.parent && l.kind === 'task');
  const now = taskMarks(tasks)[tasks.findIndex((t) => t.id === layer.id)];
  return (
    <Section title="Ký hiệu">
      <Segmented<MarkKind>
        label="Ký hiệu ở menu Task"
        value={kind}
        options={[
          { value: 'auto', label: 'Số tự đánh' },
          { value: 'num', label: 'Số tay' },
          { value: 'icon', label: 'Icon' },
        ]}
        onChange={(v) =>
          setMark(
            layer.id,
            v === 'auto'
              ? undefined
              : v === 'num'
                ? { kind: 'num', n: now?.kind === 'num' ? now.n : 1 }
                : { kind: 'icon', icon: MARK_ICONS[0].id },
          )
        }
      />
      {m?.kind === 'num' && (
        <Row label="Số">
          <NumberField
            label="Số của Task"
            value={m.n ?? 1}
            min={0}
            max={99}
            onChange={(v) => setMark(layer.id, { kind: 'num', n: Math.round(v) })}
          />
        </Row>
      )}
      {m?.kind === 'icon' && (
        <div className="pn-marks" role="radiogroup" aria-label="Icon của Task">
          {MARK_ICONS.map((it) => (
            <button
              key={it.id}
              type="button"
              role="radio"
              className="ui-btn ui-btn--line pn-mark"
              data-testid="mark-icon"
              data-icon={it.id}
              aria-checked={m.icon === it.id}
              title={it.label}
              onClick={() => setMark(layer.id, { kind: 'icon', icon: it.id })}
            >
              <span className="pn-mark__ico" aria-hidden="true">
                <LectureIcon name={it.icon} />
              </span>
              <span className="pn-mark__label">{it.label}</span>
            </button>
          ))}
        </div>
      )}
      <p className="empty">
        Số tự đánh chỉ đếm Task mang số, nên thêm Task icon (Warm up, Recap…) không làm lệch số. Số
        tay đặt lại số đếm cho các Task sau
        {now ? ` (đang hiện: ${now.kind === 'num' ? now.n : now.label})` : ''}.
      </p>
    </Section>
  );
}

/** Task chung: bật / tắt, chế độ hiện, vai trò; khi là Task chung thì thêm Từ khóa và Gán bằng chứng. */
export function SharedSections({ layer }: { layer: Layer }) {
  const sh = layer.task?.shared;
  return (
    <>
      <Section title="Task chung">
        <Row label="Là Task chung">
          <Switch
            label="Là Task chung"
            checked={!!sh}
            disabled={store.locked}
            onChange={(v) => toggleShared(layer.id, v)}
          />
        </Row>
        {sh && (
          <>
            <Row label="Chế độ">
              <Segmented<SharedMode>
                label="Chế độ hiện của Task chung"
                value={sh.mode}
                options={SHARED_MODES.map((x) => ({ value: x.id, label: x.label }))}
                onChange={(v) => setSharedOpts(layer.id, { mode: v })}
              />
            </Row>
            <Row label="Vai trò">
              <select
                className="ui-input"
                aria-label="Vai trò của Task chung"
                value={sh.role ?? ''}
                onChange={(e) => setSharedOpts(layer.id, { role: e.target.value || null })}
              >
                <option value="">Không đặt</option>
                {SHARED_ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </Row>
          </>
        )}
        <p className="empty">
          {sh
            ? 'Khi dạy, bấm nút của Task chung ở menu phải để mở: Khung nổi (đè lên Task, đổi Task thì đóng), Ghim cạnh (nằm cạnh Task, giữ khi đổi Task; màn hẹp thành Khung nổi), Thay khung (thay cả khung, bài làm của Task giữ nguyên).'
            : `Task chung chứa bài đọc, bài nghe, tranh… dùng chung cho các Task khác; tối đa ${MAX_SHARED} Task chung mỗi bài học.`}
        </p>
      </Section>
      {sh ? (
        <>
          <KeywordsSection layer={layer} />
          <EvidenceSection layer={layer} />
        </>
      ) : (
        <LinkSection layer={layer} />
      )}
    </>
  );
}

/** Từ khóa của Task chung (mỗi dòng hoặc cách nhau dấu phẩy). */
function KeywordsSection({ layer }: { layer: Layer }) {
  const words = keywordsOf(layer);
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Section title="Từ khóa" defaultOpen={words.length > 0}>
      <textarea
        className="ui-input pn-area"
        aria-label="Từ khóa"
        data-testid="shared-keywords-input"
        rows={3}
        placeholder="Mỗi dòng một từ khóa"
        value={draft ?? words.join('\n')}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft === null) return;
          setKeywordList(layer.id, draft.split(/[\n,]/));
          setDraft(null);
        }}
      />
      <p className="empty">Khi dạy, nút "Tô từ khóa" làm nổi các từ này (chiến lược Scan).</p>
    </Section>
  );
}

/**
 * Gán bằng chứng (mục 4.3): chọn câu hỏi rồi bấm câu / cả đoạn trong Task chung, hoặc bôi chọn trên màn thao
 * tác rồi bấm "Gán phần đang bôi chọn". Bằng chứng lưu ở Task chứa câu hỏi (`links`).
 */
function EvidenceSection({ layer }: { layer: Layer }) {
  const slide = store.slide;
  const qs = lessonQuestions(slide, layer.parent ?? '');
  const picked = useSyncExternalStore(pickStore.subscribe, pickStore.get);
  const cur = qs.find((x) => x.q === picked) ?? qs[0] ?? null;
  const owner = cur ? slide.layers.find((l) => l.id === cur.task) : null;
  const targets = owner?.task?.links?.find((l) => l.q === cur?.q)?.target ?? [];
  const texts = textsOf(layer);
  const toggle = (t: string) => {
    if (!cur) return;
    setEvidenceOf(
      cur.task,
      cur.q,
      targets.includes(t) ? targets.filter((x) => x !== t) : [...targets, t],
    );
  };
  return (
    <Section title="Gán bằng chứng" defaultOpen={!!picked}>
      {qs.length === 0 ? (
        <p className="empty">Bài học chưa có câu hỏi ở Task khác để gán bằng chứng.</p>
      ) : (
        <>
          <Row label="Câu hỏi">
            <select
              className="ui-input"
              aria-label="Câu hỏi cần gán bằng chứng"
              data-testid="evidence-question"
              value={cur?.q ?? ''}
              onChange={(e) => pickStore.set(e.target.value)}
            >
              {qs.map((x) => (
                <option key={x.q} value={x.q}>
                  {x.label}
                </option>
              ))}
            </select>
          </Row>
          {texts.length === 0 && (
            <p className="empty">Task chung chưa có Text để làm bằng chứng.</p>
          )}
          {texts.map(({ obj, sentences }) => (
            <div key={obj.id} className="pn-evid" data-testid="evidence-text" data-obj={obj.id}>
              <div className="pn-evid__head">
                <span className="pn-static">{obj.name}</span>
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  data-testid="evidence-para"
                  aria-pressed={targets.includes(obj.id)}
                  title="Cả đoạn làm bằng chứng (ví dụ câu Not Given)"
                  onMouseEnter={() => hintObject(obj.id)}
                  onMouseLeave={() => hintObject(null)}
                  onFocus={() => hintObject(obj.id)}
                  onBlur={() => hintObject(null)}
                  onClick={() => toggle(obj.id)}
                >
                  Cả đoạn
                </button>
              </div>
              <div className="pn-evid__list">
                {sentences.map((s, n) => (
                  <button
                    key={n}
                    type="button"
                    className="pn-evid__s"
                    data-testid="evidence-sentence"
                    data-n={n}
                    aria-pressed={targets.includes(`${obj.id}#${n}`)}
                    onMouseEnter={() => hintObject(obj.id)}
                    onMouseLeave={() => hintObject(null)}
                    onFocus={() => hintObject(obj.id)}
                    onBlur={() => hintObject(null)}
                    onClick={() => toggle(`${obj.id}#${n}`)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button
            type="button"
            className="ui-btn ui-btn--line pn-wide"
            data-testid="evidence-selection"
            // Giữ vùng bôi chọn trên màn thao tác khi bấm nút.
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => {
              const add = selectionTargets(layer);
              if (!add.length) {
                toast(
                  'Bôi chọn câu trong một Text của Task chung trên màn thao tác trước.',
                  'warn',
                );
                return;
              }
              if (cur) setEvidenceOf(cur.task, cur.q, [...new Set([...targets, ...add])]);
            }}
          >
            Gán phần đang bôi chọn
          </button>
          <p className="empty">
            Khi dạy, "Hiện đáp án" và "Xem bằng chứng" của Task chứa câu hỏi mở Task chung và tô
            đúng chỗ này.
          </p>
        </>
      )}
    </Section>
  );
}

/** Task thường: trỏ Task chung theo vai trò (T8), xem số bằng chứng, đi tới chỗ gán. */
function LinkSection({ layer }: { layer: Layer }) {
  const slide = store.slide;
  const lessonId = layer.parent ?? '';
  const role = linkRole(layer);
  const all = sharedTasksOf(slide, lessonId);
  const target = sharedFor(slide, layer);
  const missing = !!role && !all.some((s) => s.task?.shared?.role === role);
  const qs = lessonQuestions(slide, lessonId).filter((x) => x.task === layer.id);
  const ev = evidenceLinks(layer);
  return (
    <Section title="Liên kết Task chung" defaultOpen={all.length > 0 || !!role}>
      <Row label="Trỏ tới">
        <select
          className="ui-input"
          aria-label="Vai trò Task chung mà Task này trỏ tới"
          data-testid="link-role"
          value={role ?? ''}
          onChange={(e) => setLinkRole(layer.id, e.target.value || null)}
        >
          <option value="">Tự chọn (Task chung đầu tiên)</option>
          {SHARED_ROLES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
      </Row>
      {missing && (
        <div className="pn-note" data-testid="link-missing">
          <p className="empty">Bài học chưa có Task chung "{roleLabel(role!)}".</p>
          <button
            type="button"
            className="ui-btn ui-btn--line pn-wide"
            data-testid="link-create-shared"
            disabled={store.locked}
            onClick={() => addSharedTask(lessonId, role!)}
          >
            Tạo Task chung trống
          </button>
        </div>
      )}
      {target && qs.length > 0 && (
        <>
          <p className="empty">
            {ev.length
              ? `${ev.length} / ${qs.length} câu đã có bằng chứng trong "${target.name}".`
              : `Chưa gán bằng chứng trong "${target.name}".`}
          </p>
          <button
            type="button"
            className="ui-btn ui-btn--line pn-wide"
            data-testid="link-goto-evidence"
            onClick={() => {
              pickStore.set(qs.find((x) => !ev.some((l) => l.q === x.q))?.q ?? qs[0].q);
              store.gotoLayer(target.id);
              revealSection('Gán bằng chứng');
            }}
          >
            Gán bằng chứng…
          </button>
        </>
      )}
      {!all.length && !missing && (
        <p className="empty">
          Bài học chưa có Task chung. Bật "Là Task chung" ở Task chứa bài đọc / bài nghe.
        </p>
      )}
    </Section>
  );
}
