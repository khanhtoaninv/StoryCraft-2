// Panel của FreeQuiz (phiên 19, sắp lại phiên 20): mục Cấu hình (Submit, nút làm lại, ẩn đáp án) và mục
// Câu hỏi (các câu, đáp án chọn bằng ô thả có cây nhóm).
import { useState, type ReactNode } from 'react';
import { childrenOf } from '../core/courseOps';
import { newId } from '../core/ids';
import type { Layer, Obj } from '../core/types';
import {
  canBeAnswer,
  F_KINDS,
  freeQuizOf,
  newFQuestion,
  refKey,
  refLabel,
  withFKind,
  type FKind,
  type FQuestion,
  type FRef,
  blanksOfObj,
  setBlankAnswers,
  setBlankKind,
} from '../lecture/card/freeQuizLogic';
import { AnswerCheck } from './PanelGrade';
import { CheckField, NumberField, Row, Section, Segmented, Switch, TextField } from '../ui/fields';
import { IconButton } from '../ui/IconButton';
import { confirmDialog } from '../ui/overlay';
import { editFQuestion, editFreeQuiz, editObj } from './commands';
import { store, useEditor } from './ctx';

/** Kiểu câu đã làm được. */
const KINDS_ON: FKind[] = ['pickOne', 'pickMany', 'fill', 'match', 'order', 'sort'];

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
      data-testid="freequiz-add"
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

/** Một dòng đáp án: (ô tích đúng ở đầu), tên, ô riêng của kiểu, nút xóa. */
function RefLine({
  r,
  layer,
  lead,
  children,
  onRemove,
  testId,
}: {
  r: FRef;
  layer: Layer;
  lead?: ReactNode;
  children?: ReactNode;
  onRemove: () => void;
  testId?: string;
}) {
  const name = refLabel(r, layer.objects);
  return (
    <div className="pc-line" data-testid={testId}>
      {lead}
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
          testId="freequiz-option"
          onRemove={() =>
            edit('Bỏ đáp án', (x) => {
              x.options = (x.options ?? []).filter((_, j) => j !== i);
              x.correct = (x.correct ?? []).filter((j) => j !== i).map((j) => (j > i ? j - 1 : j));
            })
          }
          lead={
            <input
              className="pfd-tick"
              type={one ? 'radio' : 'checkbox'}
              name={`fd-${q.id}`}
              aria-label={`${refLabel(r, layer.objects)} là đáp án đúng`}
              title="Đáp án đúng"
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
          }
        />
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

/** Đặt kiểu ô trống (bản 10) và lựa chọn sai / từ sai (sửa nội dung của Text chứa ô đó). */
function setKind(textId: string, blank: string, kind: 'type' | 'choose' | 'fix', opts: string[]) {
  editObj(textId, 'Kiểu ô trống', (t) => {
    const map = (v: unknown) => setBlankKind(String(v ?? ''), blank, kind, opts);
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
              testId="freequiz-blank-row"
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
            {b && t && (
              <Row label="Kiểu ô">
                <Segmented<'type' | 'choose' | 'fix'>
                  label={`Kiểu ô ${i + 1}`}
                  value={b.kind ?? 'type'}
                  options={[
                    { value: 'type', label: 'Gõ' },
                    { value: 'choose', label: 'Chọn' },
                    { value: 'fix', label: 'Sửa lỗi' },
                  ]}
                  onChange={(v) => setKind(t.id, b.id, v, b.opts ?? [])}
                />
              </Row>
            )}
            {b && t && b.kind && (
              <Row label={b.kind === 'choose' ? 'Lựa chọn sai' : 'Từ sai'}>
                <TextField
                  label={
                    b.kind === 'choose'
                      ? `Lựa chọn sai của ô ${i + 1} (phân cách bằng |)`
                      : `Từ sai hiện ra ở ô ${i + 1}`
                  }
                  placeholder={b.kind === 'choose' ? 'ví dụ: goed | goes' : 'ví dụ: goed'}
                  value={(b.opts ?? []).join(' | ')}
                  onChange={(v) => setKind(t.id, b.id, b.kind!, v.split('|'))}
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
          data-testid="freequiz-add-blank"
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
      <AnswerCheck
        grade={q.grade}
        caseSensitive={q.caseSensitive}
        onChange={(g) =>
          edit('Chấm', (x) => {
            if (g?.ignore) x.grade = { ignore: g.ignore };
            else delete x.grade;
          })
        }
      />
    </div>
  );
}

/** Ghép cặp: mỗi cặp một vế trái, một vế phải; thêm cặp = chọn vế trái rồi vế phải. */
function MatchFields({ o, q, layer }: { o: Obj; q: FQuestion; layer: Layer }) {
  const pairs = q.pairs ?? [];
  const [left, setLeft] = useState<FRef | null>(null);
  const edit = (label: string, fn: (x: FQuestion) => void) => editFQuestion(o.id, q.id, label, fn);
  const used = [...pairs.flatMap((p) => [p.left, p.right]), ...(left ? [left] : [])];
  const name = (r: FRef) => refLabel(r, layer.objects);
  return (
    <div role="group" aria-label="Các cặp">
      {pairs.map((p, i) => (
        <div key={i} className="pc-line" data-testid="freequiz-pair">
          <span className="pc-part__name">
            {name(p.left)} ↔ {name(p.right)}
          </span>
          <IconButton
            icon="close"
            label={`Bỏ cặp ${i + 1}`}
            onClick={async () => {
              if (await askRemove(`cặp ${i + 1}`))
                edit('Bỏ cặp', (x) => void (x.pairs = (x.pairs ?? []).filter((_, j) => j !== i)));
            }}
          />
        </div>
      ))}
      {left ? (
        <div className="pc-line">
          <span className="pc-part__name">{name(left)} ↔</span>
          <RefPicker
            label="Vế phải"
            layer={layer}
            skip={used}
            onPick={(right) => {
              edit('Thêm cặp', (x) => void (x.pairs = [...(x.pairs ?? []), { left, right }]));
              setLeft(null);
            }}
          />
          <IconButton icon="close" label="Thôi thêm cặp" onClick={() => setLeft(null)} />
        </div>
      ) : (
        <RefPicker label="+ Cặp: vế trái" layer={layer} skip={used} onPick={setLeft} />
      )}
    </div>
  );
}

/** Sắp xếp: danh sách theo thứ tự đúng (↑ ↓ để đổi). */
function OrderFields({ o, q, layer }: { o: Obj; q: FQuestion; layer: Layer }) {
  const items = q.items ?? [];
  const edit = (label: string, fn: (x: FQuestion) => void) => editFQuestion(o.id, q.id, label, fn);
  const swap = (i: number, j: number) =>
    edit('Đổi thứ tự đúng', (x) => {
      const list = [...(x.items ?? [])];
      [list[i], list[j]] = [list[j], list[i]];
      x.items = list;
    });
  const texts = layer.objects.filter((t) => t.type === 'text');
  const unitRow = (
    <Row label="Sắp">
      <Segmented<'obj' | 'word' | 'char' | 'line'>
        label="Đơn vị sắp xếp"
        value={q.unit ?? 'obj'}
        options={[
          { value: 'obj', label: 'Đối tượng' },
          { value: 'word', label: 'Từ' },
          { value: 'char', label: 'Ký tự' },
          { value: 'line', label: 'Dòng' },
        ]}
        onChange={(v) =>
          edit('Đơn vị sắp xếp', (x) => {
            if (v === 'obj') {
              delete x.unit;
              return;
            }
            // Theo từ / ký tự: một Text duy nhất; giữ Text đầu đang có nếu có.
            const keep = (x.items ?? []).find((r) => texts.some((t) => t.id === r.obj && !r.blank));
            x.unit = v;
            x.items = keep ? [keep] : [];
          })
        }
      />
    </Row>
  );
  if (q.unit)
    return (
      <div role="group" aria-label="Thứ tự đúng">
        {unitRow}
        <Row label="Text">
          <select
            className="ui-input"
            aria-label="Text chứa câu / từ đúng"
            value={items[0]?.obj ?? ''}
            onChange={(e) =>
              edit(
                'Chọn Text',
                (x) => void (x.items = e.target.value ? [{ obj: e.target.value }] : []),
              )
            }
          >
            <option value="">Chọn Text…</option>
            {texts.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </Row>
        <p className="pfd-hint">
          Chữ của Text là đáp án; khi dạy app xẻ thành thẻ theo{' '}
          {q.unit === 'char' ? 'ký tự' : q.unit === 'line' ? 'dòng (mỗi dòng một câu)' : 'từ'} và
          xáo.
        </p>
      </div>
    );
  return (
    <div role="group" aria-label="Thứ tự đúng">
      {unitRow}
      {items.map((r, i) => (
        <RefLine
          key={refKey(r)}
          r={r}
          layer={layer}
          testId="freequiz-item"
          onRemove={() =>
            edit('Bỏ đáp án', (x) => void (x.items = (x.items ?? []).filter((_, j) => j !== i)))
          }
        >
          <span className="pfd-num">{i + 1}</span>
          <IconButton
            icon="chevronUp"
            label={`Đưa ${refLabel(r, layer.objects)} lên`}
            disabled={i === 0}
            onClick={() => swap(i, i - 1)}
          />
          <IconButton
            icon="chevronDown"
            label={`Đưa ${refLabel(r, layer.objects)} xuống`}
            disabled={i === items.length - 1}
            onClick={() => swap(i, i + 1)}
          />
        </RefLine>
      ))}
      <RefPicker
        label="+ Đáp án"
        layer={layer}
        skip={items}
        onPick={(ref) => edit('Thêm đáp án', (x) => void (x.items = [...(x.items ?? []), ref]))}
      />
    </div>
  );
}

/** Phân loại: vùng đích, vật kéo và vùng đúng của từng vật. */
function SortFields({ o, q, layer }: { o: Obj; q: FQuestion; layer: Layer }) {
  const zones = q.zones ?? [];
  const items = q.items ?? [];
  const answer = q.answer ?? [];
  const edit = (label: string, fn: (x: FQuestion) => void) => editFQuestion(o.id, q.id, label, fn);
  const skip = [...zones, ...items];
  return (
    <>
      <div role="group" aria-label="Vùng đích">
        {zones.map((r, i) => (
          <RefLine
            key={refKey(r)}
            r={r}
            layer={layer}
            testId="freequiz-zone"
            onRemove={() =>
              edit('Bỏ vùng', (x) => {
                x.zones = (x.zones ?? []).filter((_, j) => j !== i);
                x.answer = (x.answer ?? []).map((z) => (z === i ? -1 : z > i ? z - 1 : z));
              })
            }
          >
            <span className="pfd-num">Vùng {i + 1}</span>
          </RefLine>
        ))}
        <RefPicker
          label="+ Vùng"
          layer={layer}
          skip={skip}
          onPick={(ref) => edit('Thêm vùng', (x) => void (x.zones = [...(x.zones ?? []), ref]))}
        />
      </div>
      <div role="group" aria-label="Vật kéo">
        {items.map((r, i) => (
          <RefLine
            key={refKey(r)}
            r={r}
            layer={layer}
            testId="freequiz-item"
            onRemove={() =>
              edit('Bỏ vật', (x) => {
                x.items = (x.items ?? []).filter((_, j) => j !== i);
                x.answer = (x.answer ?? []).filter((_, j) => j !== i);
              })
            }
          >
            <select
              className="ui-input"
              aria-label={`Vùng đúng của ${refLabel(r, layer.objects)}`}
              value={String(answer[i] ?? -1)}
              onChange={(e) =>
                edit('Vùng đúng', (x) => {
                  const a = (x.items ?? []).map((_, j) => (x.answer ?? [])[j] ?? -1);
                  a[i] = Number(e.target.value);
                  x.answer = a;
                })
              }
            >
              <option value="-1">(không vùng nào)</option>
              {zones.map((_, zi) => (
                <option key={zi} value={zi}>
                  Vùng {zi + 1}
                </option>
              ))}
            </select>
          </RefLine>
        ))}
        <RefPicker
          label="+ Vật kéo"
          layer={layer}
          skip={skip}
          onPick={(ref) =>
            edit('Thêm vật', (x) => {
              x.items = [...(x.items ?? []), ref];
              x.answer = [...(x.answer ?? []), -1];
            })
          }
        />
      </div>
    </>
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
    case 'match':
      return <MatchFields o={o} q={q} layer={layer} />;
    case 'order':
      return <OrderFields o={o} q={q} layer={layer} />;
    case 'sort':
      return <SortFields o={o} q={q} layer={layer} />;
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
    <div className="pfd-q" data-testid="freequiz-question" data-kind={q.kind} data-fq={q.id}>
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
              editFreeQuiz(o.id, 'Xóa câu', (c) => {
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

export function FreeQuizPanel({ o }: { o: Obj }) {
  useEditor((s) => s.course);
  const layer = store.layer;
  const cfg = freeQuizOf(o);
  return (
    <div data-testid="freequiz-panel" className="pfd-wrap">
      <Section title="Cấu hình">
        <div className="pfd" data-testid="freequiz-config">
          <Row label="Submit">
            <Segmented
              label="Cách Submit"
              value={cfg.submit}
              options={[
                { value: 'question', label: 'Theo câu' },
                { value: 'page', label: 'Toàn trang' },
              ]}
              onChange={(v) => editFreeQuiz(o.id, 'Cách Submit', (c) => void (c.submit = v))}
            />
          </Row>
          {/* 0.7.32: hai ô tích cùng một hàng, như "Ẩn lúc đầu · Khóa" (SPEC §5.3). */}
          <div className="pn-checks" data-testid="freequiz-checks">
            <CheckField
              label="Hiện nút Làm lại sau mỗi lần Submit"
              text="Nút làm lại"
              checked={cfg.retry}
              onChange={(v) => editFreeQuiz(o.id, 'Nút làm lại', (c) => void (c.retry = v))}
            />
            <CheckField
              label="Ẩn đáp án (không có biểu tượng bóng đèn Mở đáp án)"
              text="Ẩn đáp án"
              checked={cfg.hideAnswer}
              onChange={(v) => editFreeQuiz(o.id, 'Ẩn đáp án', (c) => void (c.hideAnswer = v))}
            />
          </div>
        </div>
      </Section>
      <Section title="Câu hỏi">
        <div className="pfd" data-testid="freequiz-questions">
          {cfg.questions.length === 0 && (
            <p className="empty">
              Chưa có câu. Thêm câu rồi chọn đáp án là các đối tượng trên layer (mọi loại trừ quiz).
            </p>
          )}
          {cfg.questions.map((q, i) => (
            <QuestionBlock key={q.id} o={o} q={q} n={i + 1} layer={layer} />
          ))}
          <select
            className="ui-input"
            aria-label="Thêm câu"
            value=""
            data-testid="freequiz-add-question"
            onChange={(e) => {
              const kind = e.target.value as FKind;
              if (kind)
                editFreeQuiz(o.id, 'Thêm câu', (c) => {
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
    </div>
  );
}
