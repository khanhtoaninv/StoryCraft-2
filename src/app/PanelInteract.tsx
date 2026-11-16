// Panel phần tương tác (SPEC §2.6, §2.7, §8.5): Trigger, Biến, Trạng thái, Hiệu ứng, âm khi bấm, media của layer.
import type { ReactNode } from 'react';
import { allSlides, lessonOf, tasksOf, typeName } from '../core/courseOps';
import { layerKind } from '../core/layerKinds';
import type { Layer, Obj, Slide, Trigger } from '../core/types';
import { EMPHASIS_FX, ENTER_FX, playEmphasis, PRESS_FX } from '../lecture/fx';
import { mediaBox } from '../lecture/LayerMedia';
import { inLessonSafe } from '../lecture/lessonLayout';
import { EXTERNAL_EVENTS, itemCount, mediaBadges } from '../player/runtime';
import { NumberField, Row, Section, Segmented, Switch, TextField } from '../ui/fields';
import { IconButton } from '../ui/IconButton';
import { confirmDialog } from '../ui/overlay';
import { importAsset } from './commands';
import { store, useEditor } from './ctx';
import {
  addGalleryImage,
  addTrigger,
  addVar,
  addAudioFile,
  maxAudios,
  clearState,
  createOwnedLayer,
  deleteTrigger,
  deleteVar,
  MAX_GALLERY,
  removeGalleryImage,
  removeAudioAt,
  setConfig,
  setFx,
  setAudioFileAt,
  setLayerBox,
  setLayerMedia,
  setLayerMediaFile,
  setSlideTool,
  setZoomOnClick,
  updateTrigger,
  updateVar,
} from './interact';
import { assetName, FileButton, useCtx } from './panelKit';
import { ScriptSection } from './PanelScript';
import { SpeechSection } from './PanelSpeech';

// ---------- Bảng sự kiện và hành động ----------

import { isQuizType } from '../lecture/card/quiz';

const EVENT_LABEL: Record<string, string> = {
  click: 'Bấm',
  dblclick: 'Bấm đúp',
  hold: 'Nhấn giữ',
  correct: 'Trả lời đúng',
  wrong: 'Trả lời sai',
  complete: 'Hoàn thành',
  mediaEnd: 'Media kết thúc',
  varChange: 'Biến thay đổi',
  enterSlide: 'Vào slide',
  leaveSlide: 'Rời slide',
  key: 'Nhấn phím',
  enterTask: 'Vào Task',
  leaveTask: 'Rời Task',
};
export const SLIDE_EVENTS = ['enterSlide', 'leaveSlide', 'varChange', 'key'];

/** Sự kiện dùng được với nguồn là một đối tượng. */
export function objectEvents(o: Obj): string[] {
  const ev = ['click', 'dblclick', 'hold'];
  if (o.type === 'image' && itemCount(o) > 1) ev.push('complete');
  if (o.type === 'audio' || o.type === 'video') ev.push('mediaEnd');
  if (isQuizType(o.type)) ev.push('correct', 'wrong', 'complete');
  return ev;
}

type TargetKind = 'layer' | 'task' | 'obj' | 'multi' | 'image' | 'slide' | 'var' | 'audio' | 'none';
type ValueKind = 'state' | 'url' | 'step' | 'index' | 'var' | 'number' | 'fx' | 'emit' | 'none';
const ACTIONS: Record<string, { label: string; target: TargetKind; value: ValueKind }> = {
  showLayer: { label: 'Hiện layer', target: 'layer', value: 'none' },
  hideLayer: { label: 'Ẩn layer', target: 'layer', value: 'none' },
  toggleLayer: { label: 'Đảo hiện / ẩn layer', target: 'layer', value: 'none' },
  setState: { label: 'Đổi trạng thái', target: 'obj', value: 'state' },
  showObj: { label: 'Hiện đối tượng', target: 'obj', value: 'none' },
  hideObj: { label: 'Ẩn đối tượng', target: 'obj', value: 'none' },
  goSlide: { label: 'Chuyển tới slide', target: 'slide', value: 'none' },
  playAudio: { label: 'Phát âm', target: 'audio', value: 'none' },
  stopAudio: { label: 'Dừng âm', target: 'none', value: 'none' },
  openLink: { label: 'Mở link', target: 'none', value: 'url' },
  nextImage: { label: 'Hình / chữ kế tiếp', target: 'multi', value: 'step' },
  setImage: { label: 'Đổi hình / chữ', target: 'multi', value: 'index' },
  zoomObj: { label: 'Phóng to ảnh', target: 'image', value: 'none' },
  setVar: { label: 'Đặt biến', target: 'var', value: 'var' },
  addVar: { label: 'Cộng biến', target: 'var', value: 'number' },
  toggleVar: { label: 'Đảo biến', target: 'var', value: 'none' },
  openTask: { label: 'Mở Task', target: 'task', value: 'none' },
  fx: { label: 'Hiệu ứng nhấn mạnh', target: 'obj', value: 'fx' },
  emit: { label: 'Phát sự kiện ra ngoài', target: 'none', value: 'emit' },
};
const OPS = ['==', '!=', '>', '>=', '<', '<='];
const STATE_LABEL: Record<string, string> = {
  normal: 'Thường',
  click: 'Click',
  selected: 'Selected',
  disabled: 'Disabled',
};
export const PRESS_LABEL: Record<string, string> = {
  theme: 'Theo theme',
  sink: 'Lún',
  slide: 'Trượt',
  clay: 'Đất sét',
  scale: 'Thu nhỏ',
  none: 'Không',
};
export const ENTER_LABEL: Record<string, string> = {
  none: 'Không',
  fade: 'Mờ dần',
  up: 'Từ dưới lên',
  down: 'Từ trên xuống',
  left: 'Từ phải sang',
  right: 'Từ trái sang',
  zoom: 'Phóng',
  pop: 'Bật ra',
  flip: 'Lật',
};
const EMPH_LABEL: Record<string, string> = {
  theme: 'Theo theme',
  pulse: 'Nhịp',
  shake: 'Lắc',
  bounce: 'Nảy',
  flash: 'Nháy',
  tada: 'Reo',
};

function Pick({
  label,
  value,
  options,
  onChange,
  testId,
}: {
  label: string;
  value: string;
  options: { value: string; label: string; disabled?: boolean }[];
  onChange: (v: string) => void;
  testId?: string;
}) {
  // Giá trị đang lưu không còn trong danh sách (đích đã bị xóa): vẫn hiện để người soạn thấy và sửa.
  const missing = value !== '' && !options.some((o) => o.value === value);
  return (
    <select
      className="ui-input"
      aria-label={label}
      data-testid={testId}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {missing && <option value={value}>(Không còn tồn tại)</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value} disabled={o.disabled}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

const slideObjects = (slide: Slide) =>
  slide.layers.flatMap((l) => l.objects.map((o) => ({ o, l })));

/** Mô tả ngắn một trigger: "Bấm → Hiện layer Hint". */
export function describeTrigger(t: Trigger, slide: Slide): string {
  const a = ACTIONS[t.action]?.label ?? t.action;
  const layer = slide.layers.find((l) => l.id === t.target);
  const obj = slideObjects(slide).find((x) => x.o.id === t.target)?.o;
  const name = layer?.name ?? obj?.name ?? (ACTIONS[t.action]?.target === 'var' ? t.target : '');
  return `${EVENT_LABEL[t.event] ?? t.event} → ${a}${name ? ` ${name}` : ''}`;
}

function TargetField({ t, slide, selfId }: { t: Trigger; slide: Slide; selfId: string | null }) {
  const course = useEditor((s) => s.course)!;
  const kind = ACTIONS[t.action]?.target ?? 'none';
  if (kind === 'none') return null;
  const set = (target: string | null, value?: unknown) =>
    updateTrigger(t.id, value === undefined ? { target } : { target, value });
  if (kind === 'layer') {
    return (
      <Row label="Layer">
        <Pick
          label="Layer đích"
          testId="trig-target"
          value={t.target ?? ''}
          options={[
            ...(t.action === 'hideLayer' ? [{ value: '', label: 'Layer đang mở' }] : []),
            ...(t.action !== 'hideLayer' && !t.target ? [{ value: '', label: 'Chọn layer…' }] : []),
            ...slide.layers.filter((l) => !l.base).map((l) => ({ value: l.id, label: l.name })),
          ]}
          onChange={(v) => set(v || null)}
        />
      </Row>
    );
  }
  if (kind === 'task') {
    // Đích là layer Task của slide; số = thứ tự trên menu phải của bài học (SPEC §6.11).
    const lesson = lessonOf(slide);
    const tasks = lesson ? tasksOf(slide, lesson.id) : [];
    return (
      <Row label="Task">
        <Pick
          label="Task đích"
          testId="trig-target"
          value={t.target ?? ''}
          options={[
            ...(t.target
              ? []
              : [{ value: '', label: tasks.length ? 'Chọn Task…' : 'Chưa có Task' }]),
            ...tasks.map((x, i) => ({ value: x.id, label: `${i + 1} · ${x.name}` })),
          ]}
          onChange={(v) => set(v || null)}
        />
      </Row>
    );
  }
  if (kind === 'slide') {
    const rel = [
      ['next', 'Slide kế'],
      ['prev', 'Slide trước'],
      ['first', 'Slide đầu'],
      ['last', 'Slide cuối'],
    ];
    return (
      <Row label="Slide">
        <Pick
          label="Slide đích"
          testId="trig-target"
          value={t.target ?? `rel:${String(t.value ?? 'next')}`}
          options={[
            ...rel.map(([v, l]) => ({ value: `rel:${v}`, label: l })),
            ...allSlides(course).map((s) => ({ value: s.id, label: s.name })),
          ]}
          onChange={(v) => (v.startsWith('rel:') ? set(null, v.slice(4)) : set(v, null))}
        />
      </Row>
    );
  }
  if (kind === 'var') {
    const vars = slide.vars ?? [];
    return (
      <Row label="Biến">
        <Pick
          label="Biến đích"
          testId="trig-target"
          value={t.target ?? ''}
          options={[
            ...(t.target
              ? []
              : [{ value: '', label: vars.length ? 'Chọn biến…' : 'Chưa có biến' }]),
            ...vars.map((v) => ({ value: v.name, label: v.name })),
          ]}
          onChange={(v) => set(v || null)}
        />
      </Row>
    );
  }
  if (kind === 'audio') {
    // Nguồn âm: một đối tượng Audio trong slide, hoặc một tệp âm trong thư viện của course.
    const audios = slideObjects(slide).filter((x) => x.o.type === 'audio');
    const assets = Object.entries(course.library).filter(([, a]) => a.type === 'audio');
    const cur = t.target ? `obj:${t.target}` : typeof t.value === 'string' ? t.value : '';
    return (
      <>
        <Row label="Âm">
          <Pick
            label="Nguồn âm"
            testId="trig-target"
            value={cur}
            options={[
              ...(cur ? [] : [{ value: '', label: 'Chọn âm…' }]),
              ...audios.map((x) => ({ value: `obj:${x.o.id}`, label: `Audio: ${x.o.name}` })),
              ...assets.map(([id, a]) => ({ value: `asset:${id}`, label: `Tệp: ${a.name}` })),
            ]}
            onChange={(v) => (v.startsWith('obj:') ? set(v.slice(4), null) : set(null, v || null))}
          />
        </Row>
        <FileButton
          label="Tải âm thanh lên…"
          accept="audio/*"
          testId="trig-audio-file"
          onFile={(f) => {
            const { slideId } = store.getState();
            importAsset(f, 'audio', 'Đặt âm của trigger', (d, ref) => {
              for (const sc of d.scenes)
                for (const sl of sc.slides)
                  if (sl.id === slideId) {
                    const x = sl.triggers.find((y) => y.id === t.id);
                    if (x) Object.assign(x, { target: null, value: ref });
                  }
            });
          }}
        />
      </>
    );
  }
  const list = slideObjects(slide).filter(({ o }) =>
    kind === 'multi' ? itemCount(o) > 1 : kind === 'image' ? o.type === 'image' : true,
  );
  return (
    <Row label="Đối tượng">
      <Pick
        label="Đối tượng đích"
        testId="trig-target"
        value={t.target ?? ''}
        options={[
          selfId
            ? { value: '', label: 'Chính đối tượng này' }
            : { value: '', label: 'Chọn đối tượng…' },
          ...list.map(({ o, l }) => ({
            value: o.id,
            label: `${l.name} › ${o.name} (${typeName(o.type)})`,
          })),
        ]}
        onChange={(v) => set(v || null)}
      />
    </Row>
  );
}

function ValueField({ t, slide }: { t: Trigger; slide: Slide }) {
  const kind = ACTIONS[t.action]?.value ?? 'none';
  const set = (value: unknown, merge?: string) => updateTrigger(t.id, { value }, merge);
  switch (kind) {
    case 'state':
      return (
        <Row label="Trạng thái">
          <Pick
            label="Trạng thái đích"
            testId="trig-value"
            value={String(t.value ?? 'normal')}
            options={['normal', 'selected', 'disabled'].map((v) => ({
              value: v,
              label: STATE_LABEL[v],
            }))}
            onChange={set}
          />
        </Row>
      );
    case 'url':
      return (
        <Row label="Link">
          <TextField
            label="Link của trigger"
            placeholder="https://…"
            value={typeof t.value === 'string' ? t.value : ''}
            onChange={(v) => set(v.trim() || null)}
          />
        </Row>
      );
    case 'step':
      return (
        <Row label="Hướng">
          <Segmented
            label="Hướng chuyển"
            value={t.value === 'prev' ? 'prev' : 'next'}
            options={[
              { value: 'next', label: 'Kế tiếp' },
              { value: 'prev', label: 'Lùi lại' },
            ]}
            onChange={(v) => set(v === 'prev' ? 'prev' : null)}
          />
        </Row>
      );
    case 'index':
      return (
        <Row label="Thứ">
          <NumberField
            label="Thứ tự hình / chữ"
            value={(Number(t.value) || 0) + 1}
            min={1}
            max={12}
            onChange={(v) => set(Math.round(v) - 1, 'value')}
          />
        </Row>
      );
    case 'number':
      return (
        <Row label="Cộng">
          <NumberField
            label="Số cộng thêm"
            value={Number(t.value ?? 1) || 0}
            onChange={(v) => set(v, 'value')}
          />
        </Row>
      );
    case 'var': {
      const v = (slide.vars ?? []).find((x) => x.name === t.target);
      return (
        <Row label="Giá trị">
          <VarValueField
            label="Giá trị đặt cho biến"
            type={v?.type ?? 'text'}
            value={t.value}
            onChange={(x) => set(x, 'value')}
          />
        </Row>
      );
    }
    case 'fx':
      return (
        <Row label="Hiệu ứng">
          <Pick
            label="Hiệu ứng nhấn mạnh"
            testId="trig-value"
            value={String(t.value ?? '')}
            options={[
              { value: '', label: 'Theo đối tượng' },
              ...EMPHASIS_FX.map((n) => ({ value: n, label: EMPH_LABEL[n] })),
            ]}
            onChange={(v) => set(v || null)}
          />
        </Row>
      );
    case 'emit':
      return (
        <Row label="Sự kiện">
          <Pick
            label="Sự kiện phát ra ngoài"
            testId="trig-value"
            value={String(t.value ?? '')}
            options={[
              ...(t.value ? [] : [{ value: '', label: 'Chọn sự kiện…' }]),
              ...EXTERNAL_EVENTS.map((n) => ({ value: n, label: n })),
            ]}
            onChange={(v) => set(v || null)}
          />
        </Row>
      );
    default:
      return null;
  }
}

/** Ô nhập giá trị theo kiểu biến: số, chữ, hoặc đúng / sai. */
function VarValueField({
  label,
  type,
  value,
  onChange,
}: {
  label: string;
  type: 'number' | 'text' | 'bool';
  value: unknown;
  onChange: (v: number | string | boolean) => void;
}) {
  if (type === 'number')
    return <NumberField label={label} value={Number(value) || 0} onChange={onChange} />;
  if (type === 'bool')
    return (
      <Segmented
        label={label}
        value={value === true || value === 'true' ? 'true' : 'false'}
        options={[
          { value: 'true', label: 'Đúng' },
          { value: 'false', label: 'Sai' },
        ]}
        onChange={(v) => onChange(v === 'true')}
      />
    );
  return <TextField label={label} value={String(value ?? '')} onChange={onChange} />;
}

function Conds({ t, slide }: { t: Trigger; slide: Slide }) {
  const vars = slide.vars ?? [];
  const conds = t.conds ?? [];
  const put = (next: NonNullable<Trigger['conds']>, merge?: string) =>
    updateTrigger(t.id, { conds: next }, merge);
  return (
    <div className="pn-conds" data-testid="trig-conds">
      {conds.map((c, i) => {
        const v = vars.find((x) => x.name === c.var);
        const patch = (p: Partial<(typeof conds)[number]>, merge?: string) =>
          put(
            conds.map((x, j) => (j === i ? { ...x, ...p } : x)),
            merge,
          );
        return (
          <div key={i} className="pn-cond">
            <span className="pn-cond__if">nếu</span>
            <Pick
              label="Biến của điều kiện"
              value={c.var}
              options={vars.map((x) => ({ value: x.name, label: x.name }))}
              onChange={(name) => {
                const nv = vars.find((x) => x.name === name);
                patch({ var: name, value: nv ? nv.value : c.value });
              }}
            />
            <Pick
              label="Phép so"
              value={c.op}
              options={OPS.map((o) => ({ value: o, label: o }))}
              onChange={(op) => patch({ op })}
            />
            <VarValueField
              label="Giá trị so"
              type={v?.type ?? 'text'}
              value={c.value}
              onChange={(x) => patch({ value: x }, `cond${i}`)}
            />
            <IconButton
              icon="close"
              label="Xóa điều kiện"
              onClick={() =>
                void confirmDialog({
                  title: 'Xóa điều kiện này?',
                  body: 'Hoàn tác được bằng Ctrl Z.',
                  confirmLabel: 'Xóa',
                  danger: true,
                }).then((r) => r.ok && put(conds.filter((_, j) => j !== i)))
              }
            />
          </div>
        );
      })}
      <button
        type="button"
        className="ui-btn ui-btn--line pn-wide"
        disabled={!vars.length}
        title={vars.length ? undefined : 'Khai báo biến ở Panel Slide trước'}
        onClick={() => put([...conds, { var: vars[0].name, op: '==', value: vars[0].value }])}
      >
        + Điều kiện
      </button>
    </div>
  );
}

function TriggerCard({
  t,
  slide,
  events,
  selfId,
  eventLabel,
}: {
  t: Trigger;
  slide: Slide;
  events: string[];
  selfId: string | null;
  eventLabel?: (e: string) => string;
}) {
  const label = (e: string) => eventLabel?.(e) || EVENT_LABEL[e] || e;
  return (
    <div className="pn-trig" data-testid="trigger" data-trigger={t.id}>
      <div className="pn-trig__head">
        <span className="pn-static" title={describeTrigger(t, slide)}>
          {describeTrigger(t, slide)}
        </span>
        <IconButton icon="trash" label="Xóa trigger" onClick={() => void deleteTrigger(t.id)} />
      </div>
      <Row label="Khi">
        <Pick
          label="Sự kiện"
          testId="trig-event"
          value={t.event}
          options={events.map((e) => ({ value: e, label: label(e) }))}
          onChange={(event) =>
            updateTrigger(t.id, {
              event,
              ...(SLIDE_EVENTS.includes(event) ? { source: null } : {}),
            })
          }
        />
      </Row>
      {t.event === 'key' && (
        <Row label="Phím">
          <TextField
            label="Phím của trigger"
            placeholder="Enter, a, Space… (trống = phím bất kỳ)"
            value={t.source ?? ''}
            onChange={(v) => updateTrigger(t.id, { source: v.trim() || null })}
          />
        </Row>
      )}
      {t.event === 'varChange' && (
        <Row label="Biến">
          <Pick
            label="Biến theo dõi"
            value={t.source ?? ''}
            options={[
              { value: '', label: 'Biến bất kỳ' },
              ...(slide.vars ?? []).map((v) => ({ value: v.name, label: v.name })),
            ]}
            onChange={(v) => updateTrigger(t.id, { source: v || null })}
          />
        </Row>
      )}
      <Row label="Thì">
        <Pick
          label="Hành động"
          testId="trig-action"
          value={t.action}
          options={Object.entries(ACTIONS).map(([v, a]) => ({ value: v, label: a.label }))}
          onChange={(action) => updateTrigger(t.id, { action, target: null, value: null })}
        />
      </Row>
      <TargetField t={t} slide={slide} selfId={selfId} />
      <ValueField t={t} slide={slide} />
      <Conds t={t} slide={slide} />
    </div>
  );
}

/** Danh sách trigger có nguồn là một đối tượng hoặc một layer (SPEC §2.6: mục "Tương tác"). */
export function SourceTriggers({
  title,
  sourceId,
  events,
  eventLabel,
  addLabel,
}: {
  title: string;
  sourceId: string;
  events: string[];
  eventLabel?: (e: string) => string;
  addLabel: string;
}) {
  useEditor((s) => s.course);
  const slide = store.slide;
  const list = slide.triggers.filter((t) => t.source === sourceId && events.includes(t.event));
  return (
    <Section title={title}>
      {list.length === 0 && <p className="empty">Chưa có trigger.</p>}
      {list.map((t) => (
        <TriggerCard
          key={t.id}
          t={t}
          slide={slide}
          events={events}
          selfId={sourceId}
          eventLabel={eventLabel}
        />
      ))}
      <button
        type="button"
        className="ui-btn ui-btn--line pn-wide"
        data-testid="add-trigger"
        onClick={() => {
          const layer = slide.layers.find((l) => !l.base);
          addTrigger({
            event: events[0],
            source: sourceId,
            action: 'showLayer',
            target: layer?.id ?? null,
          });
        }}
      >
        {addLabel}
      </button>
    </Section>
  );
}

/** Trigger cấp slide: vào / rời slide, biến thay đổi, nhấn phím (Panel Slide). */
export function SlideTriggers() {
  useEditor((s) => s.course);
  const slide = store.slide;
  const list = slide.triggers.filter((t) => SLIDE_EVENTS.includes(t.event));
  return (
    <Section title="Trigger của slide">
      {list.length === 0 && <p className="empty">Chưa có trigger cấp slide.</p>}
      {list.map((t) => (
        <TriggerCard key={t.id} t={t} slide={slide} events={SLIDE_EVENTS} selfId={null} />
      ))}
      <button
        type="button"
        className="ui-btn ui-btn--line pn-wide"
        data-testid="add-slide-trigger"
        onClick={() =>
          addTrigger({ event: 'enterSlide', source: null, action: 'showLayer', target: null })
        }
      >
        + Trigger của slide
      </button>
    </Section>
  );
}

export function ObjectTriggers({ o }: { o: Obj }) {
  return (
    <SourceTriggers
      title="Trigger"
      sourceId={o.id}
      events={objectEvents(o)}
      eventLabel={(e) => (e === 'complete' && o.type === 'image' ? 'Xem hết các hình' : '')}
      addLabel="+ Trigger khi bấm"
    />
  );
}

// ---------- Biến ----------

export function VarsSection() {
  useEditor((s) => s.course);
  const vars = store.slide.vars ?? [];
  return (
    <Section title="Biến">
      {vars.length === 0 && (
        <p className="empty">Chưa có biến. Chèn vào chữ bằng %tên%, giá trị hiện khi dạy.</p>
      )}
      {vars.map((v, i) => (
        <div key={i} className="pn-var" data-testid="var-row">
          <TextField label="Tên biến" value={v.name} onChange={(name) => updateVar(i, { name })} />
          <Pick
            label="Kiểu biến"
            value={v.type}
            options={[
              { value: 'number', label: 'Số' },
              { value: 'text', label: 'Chữ' },
              { value: 'bool', label: 'Đúng / sai' },
            ]}
            onChange={(type) => updateVar(i, { type: type as typeof v.type })}
          />
          <VarValueField
            label="Giá trị ban đầu"
            type={v.type}
            value={v.value}
            onChange={(value) => updateVar(i, { value })}
          />
          <IconButton icon="trash" label="Xóa biến" onClick={() => void deleteVar(i)} />
        </div>
      ))}
      <button
        type="button"
        className="ui-btn ui-btn--line pn-wide"
        data-testid="add-var"
        onClick={addVar}
      >
        + Biến
      </button>
    </Section>
  );
}

/** Công cụ giáo viên (KHUNG, SPEC §10.3): chỉ lưu cờ của slide. */
export function ToolsSection() {
  useEditor((s) => s.course);
  const tools = store.slide.settings?.tools ?? {};
  const list: [string, string][] = [
    ['pen', 'Bút vẽ'],
    ['spotlight', 'Đèn soi'],
    ['scoring', 'Chấm điểm'],
    ['contest', 'Thi đấu'],
  ];
  return (
    <Section title="Công cụ giáo viên" defaultOpen={false}>
      {list.map(([k, label]) => (
        <Row key={k} label={label}>
          <Switch label={label} checked={!!tools[k]} onChange={(v) => setSlideTool(k, v)} />
        </Row>
      ))}
      <p className="empty">Các công cụ sẽ có ở bản sau; ở đây chỉ bật / tắt cờ của slide.</p>
    </Section>
  );
}

// ---------- Đối tượng ----------

/** Thao tác nhanh (SPEC §8.5 "Thao tác", §2.3.2): tạo layer từ đối tượng, phóng to ảnh khi bấm. */
export function QuickActions({ o }: { o: Obj }) {
  useEditor((s) => s.course);
  const slide = store.slide;
  const owned = slide.layers.filter((l) => l.owner === o.id);
  const hasImage = o.type === 'image' && !!o.img?.items?.some((it) => it.kind === 'image');
  const zoom = slide.triggers.some(
    (t) => t.event === 'click' && t.source === o.id && t.action === 'zoomObj' && !t.target,
  );
  return (
    <Section title="Thao tác">
      {hasImage && (
        <Row label="Bấm để phóng to">
          <Switch
            label="Bấm để phóng to ảnh"
            checked={zoom}
            onChange={(v) => setZoomOnClick(o.id, v)}
          />
        </Row>
      )}
      {owned.map((l) => (
        <Row key={l.id} label="Layer sở hữu">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => store.gotoLayer(l.id)}
          >
            {l.name}
          </button>
        </Row>
      ))}
      <button
        type="button"
        className="ui-btn ui-btn--line pn-wide"
        data-testid="create-layer"
        onClick={() => createOwnedLayer(o.id)}
      >
        Tạo layer (bấm thì hiện)
      </button>
    </Section>
  );
}

/**
 * Âm của đối tượng (tự gán theo thứ tự) và biểu tượng báo trước media (SPEC §10.2).
 * `inContent`: đặt ngay trong mục Nội dung của Hình / Text (tải hình và tải âm cùng một chỗ).
 */
export function SoundSection({ o, inContent }: { o: Obj; inContent?: boolean }) {
  useEditor((s) => s.course);
  const index = useEditor((s) => s.shown[o.id] ?? 0);
  const badge = mediaBadges(store.slide)[o.id];
  if (o.type === 'audio' || o.type === 'video') return null;
  const list = o.audios ?? [];
  const max = maxAudios(o);
  const what = o.type === 'image' ? 'hình' : 'nội dung';
  const filled = list.filter(Boolean).length;
  const body = (
    <>
      {inContent && <h4 className="pn-subhead">Âm thanh</h4>}
      <p className="pn-note" data-testid="audio-note">
        {max > 1
          ? `Một âm: dùng chung cho mọi ${what}. Từ âm thứ hai: âm n đi với ${what} n. `
          : ''}
        Khi dạy, bấm biểu tượng loa ở góc để nghe (bấm lần nữa để dừng).
      </p>
      {list.map((a, i) => (
        <Row key={i} label={`Âm ${i + 1}`}>
          <span
            className="pn-static"
            data-testid="audio-name"
            data-current={max > 1 && (i === index || (i === 0 && !list[index])) ? '1' : undefined}
          >
            {a && typeof a === 'object' ? 'Giọng máy' : a ? assetName(a) : '(trống: dùng âm 1)'}
            {max > 1 && list.length > 1 ? ` → ${what} ${i + 1}` : max > 1 ? ' → dùng chung' : ''}
          </span>
          {a ? (
            <IconButton
              icon="close"
              label={`Gỡ âm ${i + 1}`}
              onClick={() => void removeAudioAt(o.id, i)}
            />
          ) : (
            <FileButton
              label="Tải lên…"
              accept="audio/*"
              testId={`audio-file-${i}`}
              onFile={(f) => setAudioFileAt(o.id, i, f)}
            />
          )}
        </Row>
      ))}
      {list.map((a, i) => (
        // Tạo âm từ chữ cho từng chỗ âm của Hình / Text (0.6.26).
        <SpeechSection
          key={`speech-${i}`}
          o={o}
          src={a}
          tag={`a${i}`}
          target={{ kind: 'audios', index: i }}
        />
      ))}
      {list.map((a, i) =>
        typeof a === 'string' && a.startsWith('asset:') ? (
          <ScriptSection
            key={`script-${i}`}
            src={a}
            title={list.length > 1 ? `Script âm ${i + 1}` : 'Script'}
          />
        ) : null,
      )}
      {filled < max && list.every(Boolean) && (
        <FileButton
          label={list.length ? `Thêm âm ${list.length + 1}…` : 'Tải âm thanh lên…'}
          accept="audio/*"
          testId="audio-file"
          onFile={(f) => addAudioFile(o.id, f)}
        />
      )}
      {filled < max && list.every(Boolean) && (
        <SpeechSection
          key={`speech-new-${list.length}`}
          o={o}
          src={null}
          tag={`a${list.length}`}
          target={{ kind: 'audios', index: list.length }}
        />
      )}
      {badge && (
        <Row label="Biểu tượng media">
          <Segmented
            label="Vị trí biểu tượng media"
            value={String(o.config?.badgePos ?? 'tr')}
            options={[
              { value: 'tl', label: '↖', title: 'Trên trái' },
              { value: 'tr', label: '↗', title: 'Trên phải' },
              { value: 'bl', label: '↙', title: 'Dưới trái' },
              { value: 'br', label: '↘', title: 'Dưới phải' },
            ]}
            onChange={(v) => setConfig(o.id, { badgePos: v })}
          />
        </Row>
      )}
    </>
  );
  return inContent ? body : <Section title="Âm thanh">{body}</Section>;
}

/** Trạng thái Normal / Click / Selected / Disabled (SPEC §2.4): chọn trạng thái đang xem và sửa. */
export function StateSection({ objs }: { objs: Obj[] }) {
  const view = useEditor((s) => s.stateView) ?? 'normal';
  const ids = objs.map((o) => o.id);
  const has = (st: string) =>
    objs.some((o) => o.states?.[st] && Object.keys(o.states[st] as object).length > 0);
  return (
    <Section title="Trạng thái">
      <Segmented
        label="Trạng thái đang sửa"
        value={view}
        options={['normal', 'click', 'selected', 'disabled'].map((st) => ({
          value: st,
          label: `${STATE_LABEL[st]}${st !== 'normal' && has(st) ? ' •' : ''}`,
          title:
            st !== 'normal' && has(st) ? `${STATE_LABEL[st]}: đã chỉnh riêng` : STATE_LABEL[st],
        }))}
        onChange={(v) => store.ui({ stateView: v === 'normal' ? null : v })}
      />
      {view !== 'normal' && (
        <>
          <p className="empty" data-testid="state-note">
            Đang sửa trạng thái {STATE_LABEL[view]}: thay đổi ở mục Định dạng chỉ áp cho trạng thái
            này.
          </p>
          <button
            type="button"
            className="ui-btn ui-btn--line pn-wide"
            disabled={!has(view)}
            onClick={() => void clearState(ids, view)}
          >
            Xóa chỉnh riêng của trạng thái
          </button>
        </>
      )}
    </Section>
  );
}

function fxCommon(objs: Obj[], k: string, fallback: (o: Obj) => string): string {
  const vals = objs.map((o) => String(o.fx?.[k] ?? fallback(o)));
  return vals.every((v) => v === vals[0]) ? vals[0] : '';
}

/** Hiệu ứng: khi bấm, khi hiện, nhấn mạnh, xem thử (SPEC §8.5). */
export function FxSection({ objs }: { objs: Obj[] }) {
  const { theme } = useCtx();
  const ids = objs.map((o) => o.id);
  const press = fxCommon(objs, 'press', (o) => (o.type === 'button' ? 'theme' : 'none'));
  const enter = fxCommon(objs, 'enter', () => 'none');
  const emph = fxCommon(objs, 'emphasis', () => 'theme');
  const delays = objs.map((o) => Number(o.fx?.enterDelay ?? 0));
  const mixed = { value: '', label: '—', disabled: true };
  const opts = (names: readonly string[], labels: Record<string, string>, cur: string) => [
    ...(cur === '' ? [mixed] : []),
    ...names.map((n) => ({ value: n, label: labels[n] })),
  ];
  return (
    <Section title="Hiệu ứng">
      <Row label="Khi bấm">
        <Pick
          label="Hiệu ứng khi bấm"
          testId="fx-press"
          value={press}
          options={opts(PRESS_FX, PRESS_LABEL, press)}
          onChange={(v) => setFx(ids, { press: v })}
        />
      </Row>
      <Row label="Khi hiện">
        <Pick
          label="Hiệu ứng khi hiện"
          testId="fx-enter"
          value={enter}
          options={opts(ENTER_FX, ENTER_LABEL, enter)}
          onChange={(v) => setFx(ids, { enter: v === 'none' ? undefined : v })}
        />
      </Row>
      {enter !== 'none' && (
        <Row label="Trễ">
          <NumberField
            label="Trễ khi hiện"
            suffix="s"
            min={0}
            max={30}
            step={0.1}
            value={delays.every((d) => d === delays[0]) ? delays[0] : null}
            onChange={(v) =>
              setFx(ids, { enterDelay: v ? Math.round(v * 10) / 10 : undefined }, 'fxdelay')
            }
          />
        </Row>
      )}
      <Row label="Nhấn mạnh">
        <Pick
          label="Hiệu ứng nhấn mạnh"
          testId="fx-emphasis"
          value={emph}
          options={opts(EMPHASIS_FX, EMPH_LABEL, emph)}
          onChange={(v) => setFx(ids, { emphasis: v === 'theme' ? undefined : v })}
        />
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="fx-try"
          onClick={() => {
            for (const o of objs) {
              const el = document.querySelector(
                `[data-testid="canvas"] [data-oid="${CSS.escape(o.id)}"]`,
              );
              if (el) playEmphasis(el, String(o.fx?.emphasis ?? 'theme'), theme);
            }
          }}
        >
          Xem thử
        </button>
      </Row>
    </Section>
  );
}

// ---------- Layer ----------

function MediaSwitch({
  layer,
  k,
  label,
  fallback = false,
}: {
  layer: Layer;
  k: string;
  label: string;
  fallback?: boolean;
}) {
  const v = (layer.media as Record<string, unknown> | null)?.[k];
  return (
    <Row label={label}>
      <Switch
        label={label}
        checked={v === undefined ? fallback : !!v}
        onChange={(on) => setLayerMedia(layer.id, { [k]: on })}
      />
    </Row>
  );
}

/** Media theo loại layer (SPEC §2.3.1). */
export function LayerMediaFields({ layer }: { layer: Layer }) {
  const m = (layer.media ?? {}) as Record<string, unknown>;
  let body: ReactNode;
  if (layer.kind === 'audio' || layer.kind === 'video') {
    const src = typeof m.src === 'string' ? m.src : '';
    const isLink = /^https?:/.test(src);
    body = (
      <>
        <Row label="Tệp">
          <span className="pn-static" data-testid="layer-media-name">
            {assetName(src)}
          </span>
        </Row>
        <FileButton
          label={layer.kind === 'audio' ? 'Tải âm thanh lên…' : 'Tải video lên…'}
          accept={`${layer.kind}/*`}
          testId="layer-media-file"
          onFile={(f) => setLayerMediaFile(layer.id, layer.kind as 'audio' | 'video', f)}
        />
        <Row label="Link">
          <TextField
            label="Link media của layer"
            placeholder={layer.kind === 'video' ? 'https://… (kể cả YouTube)' : 'https://…'}
            value={isLink ? src : ''}
            onChange={(v) => setLayerMedia(layer.id, { src: v.trim() || null })}
          />
        </Row>
        <MediaSwitch layer={layer} k="autoplay" label="Tự phát" />
        {layer.kind === 'audio' ? (
          <>
            <MediaSwitch layer={layer} k="timebar" label="Thanh thời gian" fallback />
            <MediaSwitch layer={layer} k="loop" label="Lặp lại" />
          </>
        ) : (
          <MediaSwitch layer={layer} k="controls" label="Nút điều khiển" fallback />
        )}
        <MediaSwitch layer={layer} k="closeOnEnd" label="Đóng khi hết" />
      </>
    );
  } else if (layer.kind === 'gallery') {
    const items = (m.items as string[] | undefined) ?? [];
    body = (
      <>
        <Row label="Kiểu">
          <Segmented
            label="Kiểu xem ảnh"
            value={String(m.mode ?? 'single')}
            options={[
              { value: 'single', label: 'Một ảnh' },
              { value: 'thumbs', label: 'Ảnh nhỏ' },
              { value: 'buttons', label: 'Nút số' },
            ]}
            onChange={(v) => setLayerMedia(layer.id, { mode: v })}
          />
        </Row>
        <MediaSwitch layer={layer} k="loop" label="Xem vòng" />
        {items.map((ref, i) => (
          <Row key={i} label={`Ảnh ${i + 1}`}>
            <span className="pn-static">{assetName(ref)}</span>
            <IconButton
              icon="close"
              label={`Gỡ ảnh ${i + 1}`}
              onClick={() => void removeGalleryImage(layer.id, i)}
            />
          </Row>
        ))}
        {items.length < MAX_GALLERY && (
          <FileButton
            label="+ Ảnh…"
            accept="image/*"
            testId="gallery-file"
            onFile={(f) => addGalleryImage(layer.id, f)}
          />
        )}
      </>
    );
  } else if (layer.kind === 'link') {
    body = (
      <>
        <Row label="Link">
          <TextField
            label="Link trang web"
            placeholder="https://…"
            value={typeof m.url === 'string' ? m.url : ''}
            onChange={(v) => setLayerMedia(layer.id, { url: v.trim() || null })}
          />
        </Row>
        <p className="empty">
          Trang không cho nhúng sẽ hiện trống; khi dạy luôn có nút "Mở trong tab mới".
        </p>
      </>
    );
  } else return null;
  return <Section title="Media">{body}</Section>;
}

/**
 * Khung nội dung của layer (SPEC §2.3 `box`): nơi đặt media và nút ✕; với layer thường,
 * khi dạy đối tượng bị cắt theo khung và dời khung thì đối tượng dời theo.
 */
export function LayerBoxFields({ layer }: { layer: Layer }) {
  const { frame } = useCtx();
  const box = layer.box ?? null;
  const set = (k: 'x' | 'y' | 'w' | 'h', v: number) =>
    box && setLayerBox(layer.id, { ...box, [k]: Math.round(v) }, `box:${layer.id}:${k}`);
  return (
    <Section title="Khung cắt (khung nội dung)" defaultOpen={false}>
      <p className="empty">
        Khung cắt là vùng của slide mà layer này được vẽ: khi dạy, phần đối tượng nằm ngoài khung bị
        cắt. Tắt = dùng cả khung slide.
      </p>
      {(!box || layerKind(layer.kind).box !== 'frame') && (
        <Row label="Khung riêng">
          <Switch
            label="Khung nội dung riêng"
            checked={!!box}
            onChange={(on) => {
              if (!on) return setLayerBox(layer.id, null);
              const b = mediaBox(layer, frame);
              setLayerBox(layer.id, {
                x: Math.round(b.x),
                y: Math.round(b.y),
                w: Math.round(b.w),
                h: Math.round(b.h),
              });
            }}
          />
        </Row>
      )}
      {box && (
        <>
          <Row label="Vị trí">
            <NumberField label="X" value={box.x} onChange={(v) => set('x', v)} />
            <NumberField label="Y" value={box.y} onChange={(v) => set('y', v)} />
          </Row>
          <Row label="Cỡ">
            <NumberField label="W" value={box.w} min={50} onChange={(v) => set('w', v)} />
            <NumberField label="H" value={box.h} min={50} onChange={(v) => set('h', v)} />
          </Row>
        </>
      )}
      {!box && <p className="empty">Đang dùng cả khung slide.</p>}
      {box && layerKind(layer.kind).box === 'clip' && (
        <p className="empty">Khi dạy, phần đối tượng nằm ngoài khung bị cắt.</p>
      )}
      {layerKind(layer.kind).box === 'frame' && (
        <>
          <p className="empty">
            Đây là khung nội dung chung của mọi Task: đổi khung thì Block gốc của các Task đổi theo.
            Khung chỉ đặt được trong vùng an toàn, chừa lề cho menu của bài học.
          </p>
          {box && !inLessonSafe(box, frame) && (
            <p className="empty" data-testid="lesson-box-out">
              Khung đang lấn ra lề của menu (course cũ): khi dạy menu có thể chồng lên khung.
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid="lesson-box-fit"
                onClick={() => setLayerBox(layer.id, box)}
              >
                Đưa vào vùng an toàn
              </button>
            </p>
          )}
        </>
      )}
    </Section>
  );
}
