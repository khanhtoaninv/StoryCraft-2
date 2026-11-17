// Panel của Quiz Freedom (phiên 19): cách Submit, các câu, đáp án chọn bằng ô thả có cây nhóm.
import type { ReactNode } from 'react';
import { childrenOf } from '../core/courseOps';
import { newId } from '../core/ids';
import type { Layer, Obj } from '../core/types';
import {
  canBeAnswer,
  F_KINDS,
  freedomOf,
  newFQuestion,
  refKey,
  refLabel,
  withFKind,
  type FKind,
  type FQuestion,
  type FRef,
  blanksOfObj,
  setBlankAnswers,
} from '../lecture/card/freedomLogic';
import { NumberField, Row, Section, Segmented, Switch, TextField } from '../ui/fields';
import { IconButton } from '../ui/IconButton';
import { confirmDialog } from '../ui/overlay';
import { editFQuestion, editFreedom, editObj } from './commands';
import { store, useEditor } from './ctx';

/** Kiểu câu đã làm được. */
const KINDS_ON: FKind[] = ['pickOne', 'pickMany', 'fill'];

async function askRemove(what: string): Promise<boolean> {
  const r = await confirmDialog({
    title: `Xóa ${what}?`,
    body: 'Có thể hoàn tác bằng Ctrl Z.',
    confirmLabel: 'Xóa',
    danger: true,
  });
  return r.ok;
}

/**
 * Danh sách chọn đáp án dạng cây: đối tượng theo Block cha (thụt lề), nhóm đứng trước các thành viên
 * (chọn được cả nhóm hoặc đích danh một thành viên). Bỏ card, quiz và mục đã có trong câu.
 */
function answerChoices(
  layer: Layer,
  skip: Set<string>,
): { key: string; ref: FRef; label: string }[] {
  const out: { key: string; ref: FRef; label: string }[] = [];
  const seenGroup = new Set<string>();
  const walk = (parent: string | null, depth: number) => {
    for (const o of childrenOf(layer, parent)) {
      const pad = '\u00a0\u00a0'.repeat(depth * 2);
      if (o.group && !seenGroup.has(o.group)) {
        seenGroup.add(o.group);
        const members = layer.objects.filter((x) => x.group === o.group);
        const ref = { group: o.group };
        if (!skip.has(refKey(ref)) && members.some(canBeAnswer))
          out.push({ key: refKey(ref), ref, label: `${pad}▣ Nhóm ${o.groupName || ''}`.trimEnd() });
        for (const m of members) {
          if (canBeAnswer(m) && !skip.has(m.id))
            out.push({
              key: m.id,
              ref: { obj: m.id },
              label: `${pad}\u00a0\u00a0\u00a0↳ ${m.name}`,
            });
          if (m.type === 'block') walk(m.id, depth + 2);
        }
        continue;
      }
      if (o.group) continue;
      if (canBeAnswer(o) && !skip.has(o.id))
        out.push({ key: o.id, ref: { obj: o.id }, label: `${pad}${o.name}` });
      if (o.type === 'block') walk(o.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

/** Ô thả "+ Đáp án": chọn một đối tượng / nhóm của layer. */
export function RefPicker({
  label,
  layer,
  skip,
  onPick,
  filter,
}: {
  label: string;
  layer: Layer;
  skip: FRef[];
  onPick: (ref: FRef) => void;
  filter?: (o: Obj) => boolean;
}) {
  const list = answerChoices(layer, new Set(skip.map(refKey))).filter(
    (c) => !filter || !c.ref.obj || filter(layer.objects.find((o) => o.id === c.ref.obj)!),
  );
  return (
    <select
      className="ui-input"
      aria-label={label}
      value=""
      data-testid="freedom-add"
      onChange={(e) => {
        const c = list.find((x) => x.key === e.target.value);
        if (c) onPick(c.ref);
      }}
    >
      <option value="">{label}</option>
      {list.map((c) => (
        <option key={c.key} value={c.key}>
          {c.label}
        </option>
      ))}
    </select>
  );
}

/** Đáp án có trigger "khi bấm" (nhắc, không chặn): trigger chạy trước khi chọn đáp án. */
function triggerHint(refs: FRef[], layer: Layer): string[] {
  const triggers = store.slide.triggers;
  return refs.flatMap((r) => {
    const ids = r.group
      ? layer.objects.filter((o) => o.group === r.group).map((o) => o.id)
      : r.obj
        ? [r.obj]
        : [];
    return triggers.some((t) => t.event === 'click' && t.source && ids.includes(t.source))
      ? [`Đáp án ${refLabel(r, layer.objects)} có trigger khi bấm`]
      : [];
  });
}

/** Một dòng đáp án: tên, ô Đúng (tùy kiểu), nút xóa. */
function RefLine({
  r,
  layer,
  children,
  onRemove,
  testId,
}: {
  r: FRef;
  layer: Layer;
  children?: ReactNode;
  onRemove: () => void;
  testId?: string;
}) {
  const name = refLabel(r, layer.objects);
  return (
    <div className="pc-line" data-testid={testId}>
      <span className="pc-part__name">{name}</span>
      {children}
      <IconButton
        icon="close"
        label={`Bỏ ${name} khỏi câu`}
        onClick={async () => {
          if (await askRemove(`"${name}" khỏi câu`)) onRemove();
        }}
      />
    </div>
  );
}

function PickFields({ o, q, layer }: { o: Obj; q: FQuestion; layer: Layer }) {
  const options = q.options ?? [];
  const correct = q.correct ?? [];
  const one = q.kind === 'pickOne';
  const edit = (label: string, fn: (x: FQuestion) => void) => editFQuestion(o.id, q.id, label, fn);
  return (
    <div role="group" aria-label="Đáp án">
      {options.map((r, i) => (
        <RefLine
          key={refKey(r)}
          r={r}
          layer={layer}
          testId="freedom-option"
          onRemove={() =>
            edit('Bỏ đáp án', (x) => {
              x.options = (x.options ?? []).filter((_, j) => j !== i);
              x.correct = (x.correct ?? []).filter((j) => j !== i).map((j) => (j > i ? j - 1 : j));
            })
          }
        >
          <label className="pc-check">
            <input
              type={one ? 'radio' : 'checkbox'}
              name={`fd-${q.id}`}
              aria-label={`${refLabel(r, layer.objects)} là đáp án đúng`}
              checked={correct.includes(i)}
              onChange={(e) =>
                edit('Đáp án đúng', (x) => {
                  const cur = x.correct ?? [];
                  x.correct = one
                    ? [i]
                    : e.target.checked
                      ? [...cur, i].sort((a, b) => a - b)
                      : cur.filter((j) => j !== i);
                })
              }
            />
            Đúng
          </label>
        </RefLine>
      ))}
      <RefPicker
        label="+ Đáp án"
        layer={layer}
        skip={options}
        onPick={(ref) => edit('Thêm đáp án', (x) => void (x.options = [...(x.options ?? []), ref]))}
      />
    </div>
  );
}

/** Đặt đáp án khác của một ô trống (sửa nội dung của Text chứa ô đó). */
function setAnswers(textId: string, blank: string, extra: string[]) {
  editObj(textId, 'Đáp án ô trống', (t) => {
    const map = (v: unknown) => setBlankAnswers(String(v ?? ''), blank, extra);
    t.text = Array.isArray(t.text) ? t.text.map(map) : map(t.text);
  });
}

/** Kiểu Điền: các ô trống (trong Text của layer), đáp án khác, phân biệt hoa / thường. */
function FillFields({ o, q, layer }: { o: Obj; q: FQuestion; layer: Layer }) {
  const blanks = q.blanks ?? [];
  const edit = (label: string, fn: (x: FQuestion) => void) => editFQuestion(o.id, q.id, label, fn);
  const used = new Set(blanks.map(refKey));
  const free = layer.objects.flatMap((t) =>
    blanksOfObj(t)
      .map((b) => ({ ref: { obj: t.id, blank: b.id } as FRef, label: `${t.name} › [${b.text}]` }))
      .filter((x) => !used.has(refKey(x.ref))),
  );
  return (
    <div role="group" aria-label="Ô trống">
      {blanks.map((r, i) => {
        const t = layer.objects.find((x) => x.id === r.obj);
        const b = t ? blanksOfObj(t).find((x) => x.id === r.blank) : undefined;
        return (
          <div key={refKey(r)}>
            <RefLine
              r={r}
              layer={layer}
              testId="freedom-blank-row"
              onRemove={() =>
                edit('Bỏ ô trống', (x) => {
                  x.blanks = (x.blanks ?? []).filter((_, j) => j !== i);
                })
              }
            />
            {b && t && (
              <Row label="Đáp án khác">
                <TextField
                  label={`Đáp án khác của ô ${i + 1} (phân cách bằng |)`}
                  placeholder="ví dụ: kitten | Kitty"
                  value={b.answers.slice(1).join(' | ')}
                  onChange={(v) => setAnswers(t.id, b.id, v.split('|'))}
                />
              </Row>
            )}
          </div>
        );
      })}
      {free.length === 0 && (
        <p className="pfd-hint">
          Bôi chữ trong một Text rồi bấm "[ ]" (Ô trống) trên thanh định dạng chữ để tạo ô trống.
        </p>
      )}
      {free.length > 0 && (
        <select
          className="ui-input"
          aria-label="+ Ô trống"
          value=""
          data-testid="freedom-add-blank"
          onChange={(e) => {
            const c = free.find((x) => refKey(x.ref) === e.target.value);
            if (c) edit('Thêm ô trống', (x) => void (x.blanks = [...(x.blanks ?? []), c.ref]));
          }}
        >
          <option value="">+ Ô trống</option>
          {free.map((c) => (
            <option key={refKey(c.ref)} value={refKey(c.ref)}>
              {c.label}
            </option>
          ))}
        </select>
      )}
      <Row label="Phân biệt hoa / thường">
        <Switch
          label="Phân biệt hoa / thường"
          checked={!!q.caseSensitive}
          onChange={(v) => edit('Phân biệt hoa / thường', (x) => void (x.caseSensitive = v))}
        />
      </Row>
    </div>
  );
}

/** Ô nhập riêng của từng kiểu câu. */
function KindFields({ o, q, layer }: { o: Obj; q: FQuestion; layer: Layer }) {
  switch (q.kind) {
    case 'pickOne':
    case 'pickMany':
      return <PickFields o={o} q={q} layer={layer} />;
    case 'fill':
      return <FillFields o={o} q={q} layer={layer} />;
    default:
      return null;
  }
}

function QuestionBlock({ o, q, n, layer }: { o: Obj; q: FQuestion; n: number; layer: Layer }) {
  const edit = (label: string, fn: (x: FQuestion) => void, merge?: string) =>
    editFQuestion(o.id, q.id, label, fn, merge);
  const hints = triggerHint(
    [
      ...(q.options ?? []),
      ...(q.items ?? []),
      ...(q.pairs ?? []).flatMap((p) => [p.left, p.right]),
    ],
    layer,
  );
  return (
    <div className="pfd-q" data-testid="freedom-question" data-kind={q.kind}>
      <div className="pfd-q__head">
        <strong>Câu {n}</strong>
        <select
          className="ui-input"
          aria-label={`Kiểu câu ${n}`}
          value={q.kind}
          onChange={(e) =>
            edit('Đổi kiểu câu', (x) => Object.assign(x, withFKind(x, e.target.value as FKind)))
          }
        >
          {F_KINDS.filter((k) => KINDS_ON.includes(k.id) || k.id === q.kind).map((k) => (
            <option key={k.id} value={k.id}>
              {k.label}
            </option>
          ))}
        </select>
        <IconButton
          icon="trash"
          label={`Xóa câu ${n}`}
          onClick={async () => {
            if (await askRemove(`câu ${n}`))
              editFreedom(o.id, 'Xóa câu', (c) => {
                c.questions = c.questions.filter((x) => x.id !== q.id);
              });
          }}
        />
      </div>
      <KindFields o={o} q={q} layer={layer} />
      {hints.map((h) => (
        <p key={h} className="pfd-hint" role="note">
          {h}
        </p>
      ))}
      {q.kind !== 'fill' && (
        <Row label="Đảo vị trí">
          <Switch
            label={`Đảo vị trí đáp án câu ${n}`}
            checked={!!q.shuffle}
            onChange={(v) => edit('Đảo vị trí', (x) => void (x.shuffle = v))}
          />
        </Row>
      )}
      <Row label="Lượt thử">
        <NumberField
          label={`Lượt thử câu ${n}`}
          value={typeof q.tries === 'number' ? q.tries : 2}
          min={0}
          max={10}
          onChange={(v) =>
            edit('Lượt thử', (x) => void (x.tries = Math.round(v)), `fq:${q.id}:tries`)
          }
        />
      </Row>
      <Row label="Điểm">
        <NumberField
          label={`Điểm câu ${n}`}
          value={typeof q.points === 'number' ? q.points : 1}
          min={0}
          max={100}
          onChange={(v) =>
            edit('Điểm', (x) => void (x.points = Math.round(v)), `fq:${q.id}:points`)
          }
        />
      </Row>
      {q.btn && (
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          onClick={() => edit('Nút Submit về chỗ mặc định', (x) => void (x.btn = null))}
        >
          Nút Submit về chỗ mặc định
        </button>
      )}
    </div>
  );
}

export function FreedomPanel({ o }: { o: Obj }) {
  useEditor((s) => s.course);
  const layer = store.layer;
  const cfg = freedomOf(o);
  return (
    <Section title="Quiz Freedom">
      <div data-testid="freedom-panel" className="pfd">
        <Row label="Submit">
          <Segmented
            label="Cách Submit"
            value={cfg.submit}
            options={[
              { value: 'question', label: 'Theo câu' },
              { value: 'page', label: 'Toàn trang' },
            ]}
            onChange={(v) => editFreedom(o.id, 'Cách Submit', (c) => void (c.submit = v))}
          />
        </Row>
        {cfg.questions.length === 0 && (
          <p className="empty">
            Chưa có câu. Thêm câu rồi chọn đáp án là các đối tượng trên layer (mọi loại trừ card,
            quiz).
          </p>
        )}
        {cfg.questions.map((q, i) => (
          <QuestionBlock key={q.id} o={o} q={q} n={i + 1} layer={layer} />
        ))}
        <select
          className="ui-input"
          aria-label="Thêm câu"
          value=""
          data-testid="freedom-add-question"
          onChange={(e) => {
            const kind = e.target.value as FKind;
            if (kind)
              editFreedom(o.id, 'Thêm câu', (c) => {
                c.questions = [...c.questions, newFQuestion(kind, newId('fq'))];
              });
          }}
        >
          <option value="">+ Câu</option>
          {F_KINDS.filter((k) => KINDS_ON.includes(k.id)).map((k) => (
            <option key={k.id} value={k.id}>
              {k.label}
            </option>
          ))}
        </select>
      </div>
    </Section>
  );
}
