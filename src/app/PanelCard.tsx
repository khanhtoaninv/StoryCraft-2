// Panel của Content Card, Quiz Card và Quiz đối tượng (SPEC §8.5): dạng và mẫu, phần bật / tắt,
// điều khiển riêng của dạng, kiểu ("về theme" từng ô), câu và đáp án, chấm.
// Content Card và Quiz Card chia cấp (SPEC §8.5.1): `CardPanel` là cấp card, `CardSubPanel` là
// Panel riêng của một Phần, một Câu, một Đáp án.
import { stripMarks } from '../core/scriptMask';
import { AiLoginNote, useAiAvailable } from './aiUse';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { CARD_SOUND, QUESTION_LEVEL } from '../core/cardParts';
import { SoundSection } from './PanelInteract';
import { Icon } from '../ui/Icon';
import { newId } from '../core/ids';
import type { Grade } from '../core/gradeText';
import type { Asset, Obj } from '../core/types';
import {
  CARD_FORMS,
  cardPreset,
  DEFAULT_SCALE,
  DIAGRAM_LIMITS,
  FLASH_KINDS,
  diagramCount,
  diagramFrom,
  diagramTexts,
  FORM_LAYOUTS,
  FORM_PARTS,
  IMG_RATIOS,
  LAYOUT_LABEL,
  LOOK_KEYS,
  MAX_SCALE,
  MIN_SCALE,
  partOn,
  presetsOf,
  resolveLook,
  setPath,
  themeLook,
  type CardData,
  type CardForm,
  type CompareData,
  type DiagramData,
  type DiagramKind,
  type FlashData,
  type FlashKind,
  type PartDef,
} from '../lecture/card/model';
import {
  isExam,
  OPT_CONTENTS,
  OPT_MEDIA,
  optColsOf,
  optLayoutOf,
  optNeedsPic,
  Q_KINDS,
  quizDataOf,
  QUIZ_PAGES,
  tfValues,
  tfWant,
  type OptContent,
  type OptLayout,
  type OptMedia,
  type PairSide,
  type QKind,
  type QOption,
  type Question,
  type QuizData,
  type QuizForm,
  type QuizPages,
} from '../lecture/card/quiz';
import {
  newQuestion,
  QUIZ_FORMS,
  QUIZ_PARTS,
  quizPartOn,
  quizPreset,
  quizPresetsOf,
  variantOf,
  withKind,
} from '../lecture/card/quizModel';
import { LECTURE_ICON_NAMES, LectureIcon } from '../lecture/icons';
import { assetSrc } from '../lecture/ObjectView';
import { colorOf } from '../lecture/theme';
import { isRich, plainText } from '../lecture/rich';
import {
  CheckField,
  ColorField,
  NumberField,
  OverrideMark,
  Row,
  Section,
  Segmented,
  Switch,
  TextField as UiTextField,
} from '../ui/fields';
import { IconButton } from '../ui/IconButton';
import { confirmDialog } from '../ui/overlay';
import { type CardLevel } from './cardLevel';
import { PresetThumb } from './CardLibrary';
import { editCard, saveCardTemplate, setCardPath, setCardPreset, showItem } from './commands';
import { store, useEditor } from './ctx';
import { AssetName, assetName, attachAsset, FileButton, useCtx } from './panelKit';
import { Sound } from '../player/media';
import { feedbackSound, sfxList, sfxOf } from '../lecture/sfx';
import { revealPart } from './reveal';
import { ScriptSection } from './PanelScript';
import { confirmReplaceAudio, SpeechSection } from './PanelSpeech';
import {
  cancelRunning,
  generateReadAudio,
  generateScript,
  generateSpeech,
  speechKey,
  useScriptRunning,
} from './scriptOps';
import { TTS_DEFAULT_VOICE, TTS_MAX_CHARS, TTS_VOICES } from '../core/tts';
import {
  alignWords,
  normWord,
  READ_MODES,
  readDoc,
  readModeOf,
  readPlain,
  type ReadVocab,
} from '../lecture/card/readModel';
import { AnswerCheck } from './PanelGrade';

// ---------- Ô dùng chung ----------

const RICH_HINT =
  'Chữ có định dạng trong dòng: sửa ở đây sẽ bỏ định dạng (bấm đúp chữ trên màn thao tác để giữ).';
/** Ô chữ của card: chữ có định dạng trong dòng thì hiện chữ thường; sửa ở đây thì bỏ định dạng. */
function TextField(props: Parameters<typeof UiTextField>[0]) {
  if (!isRich(props.value)) return <UiTextField {...props} />;
  return (
    <span title={RICH_HINT} className="pc-rich">
      <UiTextField {...props} value={plainText(props.value)} />
    </span>
  );
}

function Area({
  label,
  value,
  onCommit,
  rows = 2,
  placeholder,
}: {
  label: string;
  value: string;
  onCommit: (v: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  // Chữ có định dạng trong dòng (sửa tại chỗ trên màn thao tác): ô hiện chữ thường; sửa ở đây thì bỏ định dạng.
  const shown = isRich(value) ? plainText(value) : value;
  return (
    <textarea
      key={value}
      className="ui-input pn-text"
      aria-label={label}
      defaultValue={shown}
      rows={rows}
      placeholder={placeholder}
      title={shown !== value ? RICH_HINT : undefined}
      onBlur={(e) => e.currentTarget.value !== shown && onCommit(e.currentTarget.value)}
      onKeyDown={(e) => e.key === 'Escape' && e.currentTarget.blur()}
    />
  );
}
function Pick<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <select
      className="ui-input"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
    >
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
const lines = (v: string) =>
  v
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
const asList = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(String) : typeof v === 'string' && v ? [v] : [];

async function askRemove(what: string): Promise<boolean> {
  const r = await confirmDialog({
    title: `Xóa ${what}?`,
    body: 'Nội dung của mục này sẽ mất. Có thể hoàn tác bằng Ctrl Z.',
    confirmLabel: 'Xóa',
    danger: true,
  });
  return r.ok;
}

/** Gắn một tệp vào đường dẫn trong dữ liệu card / quiz (nhánh thiếu thì tạo); `partOn` = bật luôn phần đó. */
/** Máy phát để nghe thử âm phản hồi ở Panel (tạo khi bấm lần đầu). */
let fbPreview: Sound | null = null;

/**
 * Âm phản hồi của quiz khi đúng / sai (đợt D–L 4): theo theme, một âm có sẵn của app, tệp tải lên, hoặc
 * tắt. Có nút nghe thử. Dữ liệu cũ `feedback.sound = false` hiện là "Tắt".
 */
function FeedbackSound({
  o,
  kind,
  fb,
}: {
  o: Obj;
  kind: 'correct' | 'wrong';
  fb: NonNullable<QuizData['feedback']>;
}) {
  const { theme } = useCtx();
  const key = kind === 'correct' ? 'soundCorrect' : 'soundWrong';
  const label = kind === 'correct' ? 'Âm khi đúng' : 'Âm khi sai';
  const own = fb[key] ?? (fb.sound === false ? 'off' : 'theme');
  const isFile = own !== 'theme' && own !== 'off' && !own.startsWith('sfx:');
  const tokens = theme.tokens.quiz as Record<string, unknown> | undefined;
  const themeFx = sfxOf((feedbackSound({}, kind, tokens) ?? '').slice(4));
  const set = (v: string) =>
    editCard<QuizData>(o.id, label, (q) => {
      const next = { ...(q.feedback ?? {}) };
      // Đặt lần đầu trên dữ liệu cũ: chuyển công tắc `sound` thành hai ô, giữ ô còn lại như đang nghe.
      if (next.sound === false) {
        next.soundCorrect ??= 'off';
        next.soundWrong ??= 'off';
      }
      delete next.sound;
      if (v === 'theme') delete next[key];
      else next[key] = v;
      q.feedback = next;
    });
  const play = () => {
    const ref = feedbackSound(fb, kind, tokens);
    if (!ref) return;
    fbPreview ??= new Sound();
    if (ref.startsWith('sfx:')) fbPreview.sfx(ref.slice(4));
    else fbPreview.clip(assetSrc(store.course, ref));
  };
  return (
    <>
      <Row label={label}>
        <select
          className="ui-input"
          aria-label={label}
          data-testid={`fb-sound-${kind}`}
          value={isFile ? 'file' : own}
          onChange={(e) => e.target.value !== 'file' && set(e.target.value)}
        >
          <option value="theme">Theo theme{themeFx ? ` (${themeFx.label})` : ''}</option>
          {sfxList(kind).map((s) => (
            <option key={s.id} value={`sfx:${s.id}`}>
              {s.label}
            </option>
          ))}
          {isFile && <option value="file">Tệp: {assetName(own)}</option>}
          <option value="off">Tắt</option>
        </select>
        <IconButton
          icon="play"
          label={`Nghe thử ${label.toLowerCase()}`}
          disabled={own === 'off'}
          onClick={play}
        />
      </Row>
      <FileButton
        label={`Tải ${label.toLowerCase()} lên…`}
        accept="audio/*"
        testId={`fb-sound-file-${kind}`}
        onFile={(f) =>
          attachAsset(f, 'audio', label, o.id, (d, ref) => {
            const q = d.quiz as QuizData | undefined;
            if (!q) return;
            const next = { ...(q.feedback ?? {}) };
            if (next.sound === false) {
              next.soundCorrect ??= 'off';
              next.soundWrong ??= 'off';
            }
            delete next.sound;
            next[key] = ref;
            q.feedback = next;
          })
        }
      />
    </>
  );
}

function attachToPath(
  o: Obj,
  file: File,
  type: Asset['type'],
  label: string,
  path: string,
  partOn?: string,
) {
  attachAsset(file, type, label, o.id, (d, ref) => {
    const data = (
      d.type === 'quizCard' ? d.quiz : d.type === 'contentCard' ? d.card : (d.config ??= {})
    ) as Record<string, unknown>;
    const keys = path.split('.');
    let cur = data;
    keys.slice(0, -1).forEach((k) => {
      if (cur[k] === null || typeof cur[k] !== 'object') cur[k] = {};
      cur = cur[k] as Record<string, unknown>;
    });
    cur[keys[keys.length - 1]] = ref;
    // Tải lên là để thấy: phần đang tắt thì bật luôn.
    if (partOn) data.parts = { ...((data.parts as Record<string, boolean>) ?? {}), [partOn]: true };
  });
}

/** Hình đang dùng của một đáp án "chọn hình": ảnh tải lên > icon > emoji > ô trống. */
function OptionThumb({ op }: { op: QOption }) {
  const url = assetSrc(store.course, op.img ?? null);
  if (url) return <img src={url} alt="" className="pc-optpic__img" />;
  if (op.icon) return <LectureIcon name={op.icon} />;
  if (op.emoji) return <span className="pc-optpic__emoji">{op.emoji}</span>;
  return <LectureIcon name="picture" />;
}

/**
 * Bảng chọn hình cho một đáp án "chọn hình" (Panel và quick menu dùng chung): tải ảnh lên,
 * chọn icon, gõ emoji, về ô trống (có hỏi).
 */
export function OptionPicMenu({
  o,
  base,
  op,
  n,
  close,
}: {
  o: Obj;
  /** Đường dẫn của đáp án trong dữ liệu quiz, ví dụ `questions.0.options.1`. */
  base: string;
  op: QOption;
  n: number;
  close?: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const pick = (patch: Partial<QOption>, label: string) =>
    editCard<Record<string, unknown>>(o.id, label, (d) => {
      // Nhánh thiếu thì tạo (Quiz đối tượng lưu hình đáp án ở `config.optPics`).
      let target = d as Record<string, unknown>;
      for (const k of base.split('.')) {
        if (target[k] === null || typeof target[k] !== 'object') target[k] = {};
        target = target[k] as Record<string, unknown>;
      }
      Object.assign(target, { img: null, icon: null, emoji: null }, patch);
    });
  const has = !!(op.img || op.icon || op.emoji);
  return (
    <div className="pc-optmenu" data-testid={`opt-pic-menu-${n}`}>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        hidden
        data-testid={`opt-img-file-${n}`}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) attachToPath(o, f, 'image', `Gắn hình đáp án ${n}`, `${base}.img`);
          e.target.value = '';
          close?.();
        }}
      />
      <button
        type="button"
        className="ui-btn ui-btn--line pn-wide"
        onClick={() => ref.current?.click()}
      >
        {op.img ? `Đổi ảnh (${assetName(op.img)})…` : 'Tải ảnh lên…'}
      </button>
      {op.img && o.type === 'quizCard' && (
        <Row label="Khung ảnh">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid={`opt-crop-${n}`}
            title="Kéo để dời ảnh, cuộn để phóng"
            onClick={() => {
              store.select([o.id], { cropping: o.id, part: `opt:${op.id}` });
              close?.();
            }}
          >
            Chỉnh khung
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!op.crop}
            onClick={() => setCardPath(o.id, `${base}.crop`, null)}
          >
            Đặt lại
          </button>
        </Row>
      )}
      <div className="pn-icons" role="group" aria-label="Icon" data-lecture="icons">
        {LECTURE_ICON_NAMES.map((name) => (
          <button
            key={name}
            type="button"
            className="pn-iconbtn"
            aria-label={`Icon ${name} cho đáp án ${n}`}
            aria-pressed={!op.img && op.icon === name}
            onClick={() => {
              pick({ icon: name }, `Icon cho đáp án ${n}`);
              close?.();
            }}
          >
            <LectureIcon name={name} />
          </button>
        ))}
      </div>
      <TextField
        label={`Hình (emoji) đáp án ${n}`}
        value={op.img || op.icon ? '' : (op.emoji ?? '')}
        placeholder="Emoji, ví dụ 🐱"
        onChange={(v) => pick({ emoji: v || null }, `Emoji cho đáp án ${n}`)}
      />
      {has && (
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          onClick={() =>
            void askRemove(`hình của đáp án ${n}`).then((ok) => {
              if (!ok) return;
              pick({}, `Gỡ hình đáp án ${n}`);
              close?.();
            })
          }
        >
          Về ô trống
        </button>
      )}
    </div>
  );
}

/** Ô hình của đáp án ở Panel: thumbnail, bấm mở bảng chọn hình. */
function OptionPic({ o, base, op, n }: { o: Obj; base: string; op: QOption; n: number }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) =>
      !box.current?.contains(e.target as Node) &&
      !(e.target as Element).closest?.('.ui-overlay, [role="alertdialog"]') &&
      setOpen(false);
    window.addEventListener('pointerdown', off);
    return () => window.removeEventListener('pointerdown', off);
  }, [open]);
  return (
    <div className="pc-optpic" ref={box}>
      <button
        type="button"
        className="pc-optpic__btn"
        data-lecture="icons"
        aria-label={`Hình đáp án ${n}`}
        aria-expanded={open}
        title="Tải ảnh, chọn icon hoặc emoji"
        onClick={() => setOpen(!open)}
      >
        <OptionThumb op={op} />
      </button>
      {open && (
        <div className="ui-pop pc-optpic__pop">
          <OptionPicMenu o={o} base={base} op={op} n={n} close={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

/** Ô gắn tệp (ảnh / âm / video) vào một đường dẫn trong dữ liệu card. */
function AssetRow({
  o,
  label,
  type,
  path,
  value,
  testId,
  partOn,
}: {
  o: Obj;
  label: string;
  type: Asset['type'];
  path: string;
  value: string | null | undefined;
  testId?: string;
  /** Phần được bật luôn khi tải tệp lên (để thấy ngay trên card). */
  partOn?: string;
}) {
  const accept = type === 'image' ? 'image/*' : type === 'audio' ? 'audio/*' : 'video/*';
  return (
    <>
      <Row label={label}>
        <AssetName value={value} />
        {value && (
          <IconButton
            icon="close"
            label={`Gỡ ${label.toLowerCase()}`}
            onClick={() =>
              void askRemove(label.toLowerCase()).then((ok) => ok && setCardPath(o.id, path, null))
            }
          />
        )}
      </Row>
      <FileButton
        label={`Tải ${label.toLowerCase()} lên…`}
        accept={accept}
        testId={testId}
        onFile={(f) =>
          void (async () => {
            // Một chỗ gán âm chỉ có một âm: đang có âm thì hỏi gỡ trước khi tải lên.
            if (type === 'audio' && !(await confirmReplaceAudio(value, 'upload'))) return;
            attachToPath(o, f, type, `Gắn ${label.toLowerCase()}`, path, partOn);
          })()
        }
      />
      {type === 'audio' && (
        // Tạo âm từ chữ cho đúng chỗ âm này (0.6.26), ngay dưới nút tải lên.
        <SpeechSection
          key={`${o.id}:${path}`}
          o={o}
          src={value}
          tag={path}
          target={{ kind: 'card', path, partOn }}
        />
      )}
      {type === 'audio' && typeof value === 'string' && value.startsWith('asset:') && (
        // Mọi âm trong card đều có Script như âm của khối (kiểm tay 0.6.22 D4), đặt ngay dưới âm đó.
        <ScriptSection src={value} title={`Script ${label.toLowerCase()}`} />
      )}
    </>
  );
}

/** Lưới mẫu của một dạng (ảnh thu nhỏ vẽ theo theme). */
function PresetGrid({
  o,
  kind,
  presets,
  current,
}: {
  o: Obj;
  kind: 'contentCard' | 'quizCard';
  presets: { id: string; name: string; size: [number, number] }[];
  current: string;
}) {
  return (
    <div className="pc-presets" role="group" aria-label="Mẫu">
      {presets.map((p) => (
        <button
          key={p.id}
          type="button"
          className="pc-preset"
          aria-pressed={p.id === current}
          title={p.name}
          data-preset={p.id}
          onClick={() => setCardPreset(o.id, p.id)}
        >
          <PresetThumb kind={kind} presetId={p.id} size={p.size} width={76} />
          <span>{p.name}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * Mục Phần (SPEC §8.5.1): danh sách, mỗi dòng tên phần + công tắc. Bấm tên một phần đang bật → Panel
 * riêng của phần (phần thuộc câu của Quiz Card → cấp Câu đang hiện, mở đúng mục). Phần đang tắt chỉ
 * có công tắc.
 */
/** Mục con của một phần (đồng bộ 10, C2): bật / tắt riêng, lưu trong `parts` (vắng mặt = bật). */
const SUB_TOGGLES: Record<string, { key: string; label: string }[]> = {
  shared: [
    { key: 'sharedImg', label: 'Khung Hình' },
    { key: 'sharedAud', label: 'Nút Audio' },
  ],
};
const subOn = (o: Obj, key: string) =>
  (o.quiz as { parts?: Record<string, boolean> } | undefined)?.parts?.[key] !== false;

function PartSwitches({
  o,
  defs,
  isOn,
}: {
  o: Obj;
  defs: PartDef[];
  isOn: (k: string) => boolean;
}) {
  const part = useEditor((s) => s.part);
  if (!defs.length) return null;
  const enter = (key: string) => {
    store.ui({ part: key });
    revealPart(key);
  };
  return (
    <Section title="Phần">
      <div data-testid="part-list">
        {defs.map((d) => {
          const on = isOn(d.key);
          const subs = SUB_TOGGLES[d.key];
          return (
            <Fragment key={d.key}>
              <div
                className="pc-part"
                data-part-row={d.key}
                data-under={d.under ? '1' : undefined}
                data-current={part === d.key ? '1' : undefined}
              >
                <button
                  type="button"
                  className="pc-part__name"
                  title={on ? 'Mở Panel của phần này' : 'Phần đang tắt: bật để sửa'}
                  disabled={!on}
                  onClick={() => enter(d.key)}
                >
                  {d.label}
                </button>
                <Switch
                  label={`Phần ${d.label}`}
                  checked={on}
                  onChange={(v) =>
                    editCard<{ parts?: Record<string, boolean> }>(o.id, 'Bật / tắt phần', (c) => {
                      c.parts = { ...(c.parts ?? {}), [d.key]: v };
                    })
                  }
                />
                <IconButton
                  icon="chevronRight"
                  label={`Mở phần ${d.label}`}
                  disabled={!on}
                  onClick={() => enter(d.key)}
                />
              </div>
              {/* Mục con bật / tắt riêng (Nội dung chung › Khung Hình, Nút Audio). */}
              {o.type === 'quizCard' &&
                subs?.map((sub) => (
                  <div key={sub.key} className="pc-part" data-part-row={sub.key} data-under="1">
                    <span className="pc-part__name">{sub.label}</span>
                    <Switch
                      label={`${d.label}: ${sub.label}`}
                      checked={on && subOn(o, sub.key)}
                      disabled={!on}
                      onChange={(v) =>
                        editCard<{ parts?: Record<string, boolean> }>(
                          o.id,
                          'Bật / tắt phần',
                          (c) => {
                            c.parts = { ...(c.parts ?? {}), [sub.key]: v };
                          },
                        )
                      }
                    />
                    {/* Giữ chỗ nút ›: công tắc thẳng hàng với các dòng phần ở trên. */}
                    <IconButton
                      icon="chevronRight"
                      label=""
                      aria-hidden="true"
                      tabIndex={-1}
                      disabled
                      style={{ visibility: 'hidden' }}
                    />
                  </div>
                ))}
            </Fragment>
          );
        })}
      </div>
    </Section>
  );
}

/** Đầu Panel của một cấp con: nút lùi về cấp cha, tên cấp, điều khiển kèm (SPEC §8.5.1). */
function SubHead({
  back,
  onBack,
  title,
  level,
  children,
}: {
  back: string;
  onBack: () => void;
  title: string;
  level: CardLevel['level'];
  children?: ReactNode;
}) {
  return (
    <div className="pc-sub" data-testid="sub-head" data-level={level}>
      <button
        type="button"
        className="ui-btn ui-btn--line pc-sub__back"
        title="Lùi một cấp (Esc)"
        data-testid="sub-back"
        onClick={onBack}
      >
        ← {back}
      </button>
      <b className="pc-sub__title" data-testid="sub-title">
        {title}
      </b>
      {children}
    </div>
  );
}

/** Công tắc "Hiện phần" ở đầu Panel phần: tắt thì về cấp card. */
function PartShown({ o, part, label }: { o: Obj; part: string; label: string }) {
  return (
    <Row label="Hiện phần">
      <Switch
        label={`Hiện phần ${label}`}
        checked
        onChange={(v) => {
          if (v) return;
          editCard<{ parts?: Record<string, boolean> }>(o.id, 'Bật / tắt phần', (c) => {
            c.parts = { ...(c.parts ?? {}), [part]: false };
          });
          store.ui({ part: null });
        }}
      />
    </Row>
  );
}

/** Mục Kiểu: mỗi ô có dấu "đã chỉnh riêng" và về theme được (SPEC §7.3). */
function LookSection({ o, group }: { o: Obj; group: 'card' | 'quiz' }) {
  const { theme, swatches } = useCtx();
  const data = (group === 'quiz' ? o.quiz : o.card) as { look?: Record<string, unknown> };
  const look = data.look ?? {};
  const base = themeLook(theme, group);
  const val = (k: string) => look[k] ?? base[k];
  const set = (k: string, v: unknown) =>
    editCard<{ look?: Record<string, unknown> }>(
      o.id,
      'Sửa kiểu card',
      (c) => {
        const next = { ...(c.look ?? {}) };
        if (v === undefined) delete next[k];
        else next[k] = v;
        c.look = next;
      },
      `look:${o.id}:${k}`,
    );
  const row = (k: string, label: string, ctl: ReactNode) => (
    <Row
      key={k}
      label={label}
      mark={
        <OverrideMark on={look[k] !== undefined} name={label} onReset={() => set(k, undefined)} />
      }
    >
      {ctl}
    </Row>
  );
  /** Màu chữ / màu nhấn: chưa chỉnh riêng = Auto (tự đổi cho dễ đọc trên nền, xem `resolveLook`). */
  const autoColor = (k: 'ink' | 'accent' | 'labelColor', label: string) => {
    const l = resolveLook(theme, look, group, 1);
    const shown = k === 'labelColor' ? l.label : l[k];
    return row(
      k,
      label,
      <ColorField
        label={label}
        value={String(k === 'labelColor' ? (look[k] ?? val('accent')) : val(k))}
        shown={shown}
        swatches={swatches}
        auto={{ on: look[k] === undefined, onPick: () => set(k, undefined) }}
        onChange={(ref) => set(k, ref)}
      />,
    );
  };
  const num = (k: string, label: string, max: number) =>
    row(
      k,
      label,
      <NumberField
        label={label}
        value={Number(val(k)) || 0}
        min={0}
        max={max}
        onChange={(v) => set(k, v)}
      />,
    );
  const overridden = LOOK_KEYS.some((k) => look[k] !== undefined);
  /** Ô số tùy chọn của `look` (không thuộc theme): bỏ trống = mặc định. */
  const opt = (k: string, label: string, d: number, lo: number, hi: number, step = 1) => (
    <Row
      key={k}
      label={label}
      mark={
        <OverrideMark on={look[k] !== undefined} name={label} onReset={() => set(k, undefined)} />
      }
    >
      <NumberField
        label={label}
        value={typeof look[k] === 'number' ? (look[k] as number) : d}
        min={lo}
        max={hi}
        step={step}
        onChange={(v) => set(k, v)}
      />
    </Row>
  );
  const card = group === 'card' ? (o.card as unknown as CardData) : null;
  return (
    <Section title="Kiểu">
      {opt('lineH', 'Giãn dòng', 1.35, 1, 2.4, 0.05)}
      {(card?.form === 'media' || card?.form === 'read') &&
        (card.layout ?? 'column') !== 'cover' &&
        opt('mediaPct', 'Khung ảnh (%)', card.layout === 'row' ? 42 : 62, 20, 80)}
      {group === 'quiz' && opt('mediaPct', 'Khung ảnh (%)', 38, 20, 80)}
      {card?.form === 'diagram' && opt('nodeScale', 'Cỡ chữ ô', 1, 0.5, 2.5, 0.1)}
      {card?.form === 'diagram' &&
        card.diagram?.kind === 'flow' &&
        opt('stageScale', 'Cỡ số bước', 1, 0.5, 2.5, 0.1)}
      {row(
        'fill',
        'Nền',
        <ColorField
          label="Nền"
          value={String(val('fill'))}
          shown={colorOf(theme, String(val('fill')))}
          swatches={swatches}
          allowNone
          noneLabel="Không nền"
          noneOn={!!look.noFill}
          onNone={() => set('noFill', true)}
          onChange={(ref) =>
            editCard<{ look?: Record<string, unknown> }>(
              o.id,
              'Sửa kiểu card',
              (c) => {
                const next: Record<string, unknown> = { ...(c.look ?? {}), fill: ref };
                delete next.noFill;
                c.look = next;
              },
              `look:${o.id}:fill`,
            )
          }
          extra={
            card && (
              <AssetRow
                o={o}
                label="Ảnh nền"
                type="image"
                path="look.bgImg"
                value={look.bgImg as string | undefined}
              />
            )
          }
        />,
      )}
      {autoColor('ink', 'Màu chữ')}
      {autoColor('accent', 'Màu nhấn')}
      {autoColor('labelColor', 'Màu nhãn')}
      {num('radius', 'Bo góc', 200)}
      {/* Đồng bộ 10, C2: Viền [ô tích] [số] [màu ▾] như Block. */}
      {row(
        'border',
        'Viền',
        <>
          <CheckField
            label="Có viền"
            checked={Number(val('border')) > 0}
            onChange={(c) => set('border', c ? Number(base.border) || 2 : 0)}
          />
          <NumberField
            label="Viền"
            value={Number(val('border')) || 0}
            min={0}
            max={40}
            disabled={!(Number(val('border')) > 0)}
            onChange={(v) => set('border', v)}
          />
          {Number(val('border')) > 0 && (
            <ColorField
              compact
              label="Màu viền"
              value={String(look.lineColor ?? 'token:color.line')}
              shown={colorOf(theme, String(look.lineColor ?? 'token:color.line'))}
              swatches={swatches}
              onChange={(ref) => set('lineColor', ref)}
            />
          )}
        </>,
      )}
      {num('pad', 'Đệm', 200)}
      {num('gap', 'Khoảng', 200)}
      {row(
        'shadow',
        'Bóng',
        // Đồng bộ 10, C2: cùng cụm 3 icon như khối Hình; bóng đặc có ô màu.
        <>
          <Segmented
            label="Bóng"
            value={String(val('shadow'))}
            options={[
              { value: 'none', label: 'Không', title: 'Không bóng', icon: 'shadowNone' },
              { value: 'soft', label: 'Nhẹ', title: 'Bóng nhẹ', icon: 'shadowSoft' },
              { value: 'solid', label: 'Đặc', title: 'Bóng đặc', icon: 'shadowSolid' },
            ]}
            onChange={(v) => set('shadow', v)}
          />
          {String(val('shadow')) === 'solid' && (
            <ColorField
              compact
              label="Màu bóng"
              value={String(look.shadowColor ?? 'token:color.ink')}
              shown={colorOf(theme, String(look.shadowColor ?? 'token:color.ink'))}
              swatches={swatches}
              onChange={(ref) => set('shadowColor', ref)}
            />
          )}
        </>,
      )}
      {group === 'quiz' && (
        // Đợt dùng thử C2-02: kiểu ô đáp án tách khỏi khung card (bỏ nền / viền card không làm mất
        // nền / viền của ô đáp án).
        <div data-testid="quiz-opt-look">
          <h4 className="pn-subhead">Đáp án</h4>
          {row(
            'optFill',
            'Nền đáp án',
            <ColorField
              label="Nền đáp án"
              value={String(look.optFill ?? base.fill)}
              shown={
                look.optFill === 'none' ? null : colorOf(theme, String(look.optFill ?? base.fill))
              }
              swatches={swatches}
              allowNone
              noneLabel="Không nền"
              onChange={(ref) => set('optFill', ref)}
            />,
          )}
          {row(
            'optBorder',
            'Viền đáp án',
            <>
              <CheckField
                label="Có viền đáp án"
                checked={Number(look.optBorder ?? base.border) > 0}
                onChange={(c) => set('optBorder', c ? Number(base.border) || 2 : 0)}
              />
              <NumberField
                label="Viền đáp án"
                value={Number(look.optBorder ?? base.border) || 0}
                min={0}
                max={40}
                disabled={!(Number(look.optBorder ?? base.border) > 0)}
                onChange={(v) => set('optBorder', v)}
              />
              <ColorField
                compact
                label="Màu viền đáp án"
                value={String(look.optBorderColor ?? 'token:color.line')}
                shown={colorOf(theme, String(look.optBorderColor ?? 'token:color.line'))}
                swatches={swatches}
                onChange={(ref) => set('optBorderColor', ref)}
              />
            </>,
          )}
          {row(
            'optRadius',
            'Bo đáp án',
            <>
              <CheckField
                label="Có bo góc đáp án"
                checked={Number(look.optRadius ?? base.radius) > 0}
                onChange={(c) => set('optRadius', c ? Number(base.radius) || 12 : 0)}
              />
              <NumberField
                label="Bo đáp án"
                value={Number(look.optRadius ?? base.radius) || 0}
                min={0}
                max={200}
                disabled={!(Number(look.optRadius ?? base.radius) > 0)}
                onChange={(v) => set('optRadius', v)}
              />
            </>,
          )}
        </div>
      )}
      <button
        type="button"
        className="ui-btn ui-btn--line pn-wide"
        disabled={!overridden}
        onClick={() =>
          editCard<{ look?: Record<string, unknown> }>(o.id, 'Về theme', (c) => {
            const next = { ...(c.look ?? {}) };
            for (const k of LOOK_KEYS) delete next[k];
            c.look = next;
          })
        }
      >
        ↺ Kiểu về theme
      </button>
    </Section>
  );
}

/** Đợt 21: Cỡ chữ của Content Card / Quiz Card. "Hệ số co" chỉ hiện ở Theo khung. */
const TEXT_SIZES: { id: string; label: string }[] = [
  { id: 'slide', label: 'Theo slide' },
  { id: '1', label: 'A1 (32)' },
  { id: '2', label: 'A2 (40)' },
  { id: '3', label: 'A3 (48)' },
  { id: '4', label: 'A4 (56)' },
  { id: 'frame', label: 'Theo khung' },
];
function TextSizeRows({
  o,
  data,
}: {
  o: Obj;
  data: { scale?: number; textSize?: 'slide' | 1 | 2 | 3 | 4; zoomImage?: boolean };
}) {
  const v = data.textSize === undefined ? 'frame' : String(data.textSize);
  return (
    <>
      <Row label="Cỡ chữ">
        <Pick
          label="Cỡ chữ"
          value={v}
          options={TEXT_SIZES}
          onChange={(id) =>
            editCard<Record<string, unknown>>(o.id, 'Đổi cỡ chữ card', (d) => {
              if (id === 'frame') delete d.textSize;
              else d.textSize = id === 'slide' ? 'slide' : Number(id);
            })
          }
        />
      </Row>
      <p className="empty" data-testid="card-textsize-hint">
        {v === 'frame'
          ? 'Theo khung: kéo góc thì cả card co đều, chữ to nhỏ theo khung.'
          : v === 'slide'
            ? 'Theo slide: chữ thân bằng chữ thân của trang; kéo góc chỉ đổi khung.'
            : 'Cỡ gốc riêng của card; kéo góc chỉ đổi khung.'}
      </p>
      {v === 'frame' && <ScaleRow o={o} scale={data.scale ?? DEFAULT_SCALE} />}
      <Row label="Phóng ảnh">
        <Switch
          label="Bấm ảnh để phóng khi dạy"
          checked={data.zoomImage !== false}
          onChange={(on) =>
            editCard<Record<string, unknown>>(o.id, 'Phóng ảnh của card', (d) => {
              if (on) delete d.zoomImage;
              else d.zoomImage = false;
            })
          }
        />
      </Row>
    </>
  );
}

function ScaleRow({ o, scale }: { o: Obj; scale: number }) {
  return (
    <Row label="Hệ số co">
      <NumberField
        label="Hệ số co"
        value={scale}
        min={MIN_SCALE}
        max={MAX_SCALE}
        step={0.1}
        onChange={(v) => setCardPath(o.id, 'scale', v)}
      />
    </Row>
  );
}
const SaveTemplate = ({ o }: { o: Obj }) => (
  <button
    type="button"
    className="ui-btn ui-btn--line pn-wide"
    onClick={() => void saveCardTemplate(o.id)}
  >
    Lưu vào Mẫu của tôi
  </button>
);

// ---------- Content Card ----------

/** Nội dung của phần đang chọn (Panel cấp Phần, SPEC §8.5.1). */
function CardPartFields({ o, card, part }: { o: Obj; card: CardData; part: string }) {
  const t = card.text ?? {};
  const text = (key: string, label: string, rows = 2) => (
    <Area
      label={label}
      value={typeof t[key] === 'string' ? (t[key] as string) : ''}
      rows={rows}
      onCommit={(v) => setCardPath(o.id, `text.${key}`, v)}
    />
  );
  const def = FORM_PARTS[card.form].find((d) => d.key === part);
  const [kind, index] = part.split(':');
  if (kind === 'col' && card.compare) {
    const i = Number(index);
    const col = card.compare.cols[i];
    if (!col) return null;
    return (
      <Section title="Nội dung">
        <Row label="Tiêu đề cột">
          <TextField
            label="Tiêu đề cột"
            value={col.title}
            onChange={(v) => setCardPath(o.id, `compare.cols.${i}.title`, v)}
          />
        </Row>
        <Area
          label="Các dòng của cột (mỗi dòng một ý)"
          value={(col.items ?? []).join('\n')}
          rows={4}
          onCommit={(v) => setCardPath(o.id, `compare.cols.${i}.items`, lines(v))}
        />
        {card.compare.showImg && (
          <AssetRow o={o} label="Ảnh" type="image" path={`compare.cols.${i}.img`} value={col.img} />
        )}
      </Section>
    );
  }
  if (kind === 'node' && card.diagram) {
    // Ảnh cho từng ô của sơ đồ (tùy chọn): lưu ở `media["node:<chỉ số>"]`.
    return (
      <Section title="Nội dung">
        <AssetRow
          o={o}
          label="Ảnh"
          type="image"
          path={`media.${part}`}
          value={card.media?.[part]}
        />
        <p className="empty">Bấm đúp ô trên sơ đồ để sửa chữ.</p>
      </Section>
    );
  }
  if (!def) return null;
  let body: ReactNode;
  switch (def.kind) {
    case 'img': {
      const crop = (card.look?.imgCrop as { x: number; y: number; zoom: number } | undefined) ?? {
        x: 50,
        y: 50,
        zoom: 1,
      };
      const setCrop = (patch: Partial<typeof crop>) =>
        setCardPath(o.id, 'look.imgCrop', { ...crop, ...patch });
      body = (
        <>
          <AssetRow
            o={o}
            label="Ảnh"
            type="image"
            path="media.img"
            value={card.media?.img}
            testId="card-img-file"
            partOn="img"
          />
          <Row label="Khung cắt">
            <NumberField
              label="X"
              value={crop.x}
              min={0}
              max={100}
              onChange={(x) => setCrop({ x })}
            />
            <NumberField
              label="Y"
              value={crop.y}
              min={0}
              max={100}
              onChange={(y) => setCrop({ y })}
            />
          </Row>
          <Row label="Khung ảnh">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={!card.media?.img}
              title="Kéo ảnh trên màn thao tác để dời, cuộn để phóng"
              onClick={() => store.select([o.id], { cropping: o.id, part: 'img' })}
            >
              Chỉnh khung
            </button>
          </Row>
          <Row label="Phóng ảnh">
            <NumberField
              label="Phóng ảnh"
              value={crop.zoom}
              min={1}
              max={2.5}
              step={0.1}
              onChange={(zoom) => setCrop({ zoom })}
            />
          </Row>
        </>
      );
      break;
    }
    case 'badge':
      body = (
        <div className="pn-icons" role="group" aria-label="Biểu tượng">
          {LECTURE_ICON_NAMES.map((n) => (
            <button
              key={n}
              type="button"
              className="pn-iconbtn"
              aria-label={`Biểu tượng ${n}`}
              aria-pressed={(t.badge ?? 'star') === n}
              onClick={() => setCardPath(o.id, 'text.badge', n)}
            >
              <LectureIcon name={n} />
            </button>
          ))}
        </div>
      );
      break;
    case 'list':
      body = (
        <Area
          label={`${def.label} (mỗi dòng một mục)`}
          value={asList(t[def.key]).join('\n')}
          rows={4}
          onCommit={(v) => setCardPath(o.id, `text.${def.key}`, lines(v))}
        />
      );
      break;
    case 'audio':
      body =
        card.form === 'read' ? (
          <ReadFields o={o} card={card} />
        ) : (
          <>
            <AssetRow
              o={o}
              label="Âm thanh"
              type="audio"
              path="media.aud"
              value={card.media?.aud}
              partOn="aud"
            />
            <p className="empty">Chưa có tệp thì máy đọc Tiêu đề.</p>
          </>
        );
      break;
    case 'progress':
      body = (
        <Row label="Tiến độ">
          <NumberField
            label="Tiến độ"
            value={Number(t.prog) || 0}
            min={0}
            max={100}
            suffix="%"
            onChange={(v) => setCardPath(o.id, 'text.prog', String(v))}
          />
        </Row>
      );
      break;
    case 'person':
      body = (
        <>
          {text('who', 'Tên người', 1)}
          <AssetRow
            o={o}
            label="Ảnh đại diện"
            type="image"
            path="media.who"
            value={card.media?.who}
            partOn="who"
          />
        </>
      );
      break;
    default:
      body =
        def.key === 'play' ? (
          <AssetRow
            o={o}
            label="Video"
            type="video"
            path="media.play"
            value={card.media?.play}
            partOn="play"
          />
        ) : (
          text(
            def.key,
            def.label,
            def.key === 'body' ? 8 : def.key === 'sub' || def.key === 'ex' ? 3 : 2,
          )
        );
  }
  return <Section title="Nội dung">{body}</Section>;
}

function FlashFields({ o, flash }: { o: Obj; flash: FlashData }) {
  const side = flash.side ?? 'front';
  const face = flash[side] ?? {};
  return (
    <>
      <Row label="Mặt đang soạn">
        <Segmented
          label="Mặt đang soạn"
          value={side}
          options={[
            { value: 'front', label: 'Trước' },
            { value: 'back', label: 'Sau' },
          ]}
          onChange={(v) => setCardPath(o.id, 'flash.side', v)}
        />
      </Row>
      <Row label="Kiểu lật">
        <Pick
          label="Kiểu lật"
          value={flash.flip ?? 'horizontal'}
          options={[
            { id: 'horizontal', label: 'Lật ngang' },
            { id: 'vertical', label: 'Lật dọc' },
            { id: 'fade', label: 'Mờ dần' },
          ]}
          onChange={(v) => setCardPath(o.id, 'flash.flip', v)}
        />
      </Row>
      <Row label="Loại thẻ">
        <Pick<FlashKind>
          label="Loại thẻ"
          value={flash.kind ?? 'text'}
          options={FLASH_KINDS}
          onChange={(v) => setCardPath(o.id, 'flash.kind', v)}
        />
      </Row>
      <Area
        label={`Chữ mặt ${side === 'front' ? 'trước' : 'sau'}`}
        value={face.text ?? ''}
        onCommit={(v) => setCardPath(o.id, `flash.${side}.text`, v)}
      />
      <AssetRow o={o} label="Ảnh" type="image" path={`flash.${side}.img`} value={face.img} />
      <AssetRow o={o} label="Video" type="video" path={`flash.${side}.video`} value={face.video} />
      <AssetRow
        o={o}
        label="Âm thanh"
        type="audio"
        path={`flash.${side}.audio`}
        value={face.audio}
      />
    </>
  );
}

function CompareFields({ o, c }: { o: Obj; c: CompareData }) {
  const edit = (fn: (d: CompareData) => void) =>
    editCard<CardData>(o.id, 'Sửa bảng so sánh', (card) => card.compare && fn(card.compare));
  return (
    <>
      <Row label="Số cột">
        <span className="pn-static" data-testid="compare-cols">
          {c.cols.length}
        </span>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={c.cols.length >= 4}
          onClick={() =>
            edit((d) => {
              d.cols.push({ title: `Cột ${d.cols.length + 1}`, img: null, items: ['…'] });
            })
          }
        >
          + Cột
        </button>
      </Row>
      {c.cols.map((col, i) => (
        <div key={i} className="pc-line">
          <button
            type="button"
            className="pc-part__name"
            onClick={() => store.ui({ part: `col:${i}` })}
          >
            {i + 1}. {col.title}
          </button>
          <IconButton
            icon="up"
            label={`Đưa cột ${i + 1} sang trái`}
            disabled={i === 0}
            onClick={() =>
              edit((d) => {
                [d.cols[i - 1], d.cols[i]] = [d.cols[i], d.cols[i - 1]];
              })
            }
          />
          <IconButton
            icon="close"
            label={`Xóa cột ${i + 1}`}
            disabled={c.cols.length <= 2}
            onClick={() =>
              void askRemove(`cột "${col.title}"`).then(
                (ok) =>
                  ok &&
                  edit((d) => {
                    d.cols.splice(i, 1);
                  }),
              )
            }
          />
        </div>
      ))}
      <Row label="Đánh dấu">
        <Pick
          label="Kiểu đánh dấu"
          value={c.mark ?? 'dot'}
          options={[
            { id: 'dot', label: 'Chấm' },
            { id: 'tick', label: 'Tích' },
            { id: 'none', label: 'Không' },
          ]}
          onChange={(v) => edit((d) => void (d.mark = v))}
        />
      </Row>
      <Row label="Đầu cột">
        <Segmented
          label="Kiểu đầu cột"
          value={c.headerStyle ?? 'filled'}
          options={[
            { value: 'filled', label: 'Tô màu' },
            { value: 'plain', label: 'Trơn' },
          ]}
          onChange={(v) => edit((d) => void (d.headerStyle = v))}
        />
      </Row>
      <Row label="Ảnh đầu cột">
        <Switch
          label="Ảnh đầu cột"
          checked={!!c.showImg}
          onChange={(v) => edit((d) => void (d.showImg = v))}
        />
      </Row>
    </>
  );
}

function DiagramFields({ o, d, nav }: { o: Obj; d: DiagramData; nav?: boolean }) {
  const count = diagramCount(d);
  const [lo, hi] = DIAGRAM_LIMITS[d.kind];
  const setCount = async (n: number) => {
    if (n < count && !(await askRemove(`${count - n} ô cuối của sơ đồ`))) return;
    editCard<CardData>(o.id, 'Đổi số ô sơ đồ', (card) => {
      if (card.diagram)
        card.diagram = { ...diagramFrom(d.kind, diagramTexts(d), n), dir: d.dir, step: d.step };
    });
  };
  const unit = { spider: 'Số nhánh', venn: 'Số vòng', tree: 'Số nhánh dưới', flow: 'Số bước' }[
    d.kind
  ];
  return (
    <>
      <Row label="Dạng sơ đồ">
        <Pick<DiagramKind>
          label="Dạng sơ đồ"
          value={d.kind}
          options={[
            { id: 'spider', label: 'Spider' },
            { id: 'venn', label: 'Venn' },
            { id: 'tree', label: 'Tree' },
            { id: 'flow', label: 'Flow' },
          ]}
          onChange={(k) => setCardPreset(o.id, `diagram-${k}`)}
        />
      </Row>
      <Row label={unit}>
        <NumberField
          label={unit}
          value={count}
          min={lo}
          max={hi}
          onChange={(n) => void setCount(n)}
        />
      </Row>
      <Row label="Hiện dần">
        <Switch
          label="Hiện dần khi bấm"
          checked={!!d.step}
          onChange={(v) => setCardPath(o.id, 'diagram.step', v)}
        />
      </Row>
      {d.kind === 'flow' && (
        <Row label="Hướng">
          <Segmented
            label="Hướng"
            value={d.dir ?? 'row'}
            options={[
              { value: 'row', label: 'Ngang' },
              { value: 'column', label: 'Dọc' },
            ]}
            onChange={(v) => setCardPath(o.id, 'diagram.dir', v)}
          />
        </Row>
      )}
      {nav && (
        <div className="pn-list" data-testid="node-list">
          {diagramTexts(d).map((t, i) => (
            <button
              key={i}
              type="button"
              className="pn-list__row"
              title="Mở Panel của ô này"
              onClick={() => store.ui({ part: `node:${i}` })}
            >
              <b className="pn-list__num">{i + 1}</b>
              <span className="pn-static">{d.kind === 'venn' ? `Ô ${i + 1}` : plainText(t)}</span>
              <span className="pn-list__meta">›</span>
            </button>
          ))}
        </div>
      )}
      <p className="empty">Bấm đúp một ô trên sơ đồ để sửa chữ.</p>
    </>
  );
}

/** Panel cấp card (SPEC §8.5.1): dạng và mẫu, danh sách phần, riêng của dạng, kiểu. */
export function CardPanel({ o }: { o: Obj }) {
  if (o.type === 'quizCard') return <QuizPanel o={o} />;
  const card = o.card as unknown as CardData;
  return (
    <>
      <Section title="Dạng và mẫu">
        <Row label="Dạng">
          <Pick<CardForm>
            label="Dạng card"
            value={card.form}
            options={CARD_FORMS}
            onChange={(f) => setCardPreset(o.id, presetsOf(f)[0].id)}
          />
        </Row>
        <PresetGrid o={o} kind="contentCard" presets={presetsOf(card.form)} current={card.preset} />
      </Section>
      <PartSwitches o={o} defs={FORM_PARTS[card.form]} isOn={(k) => partOn(card, k)} />
      <Section title={`Riêng của ${cardPreset(card.preset)?.name ?? 'dạng'}`}>
        <FormFields o={o} card={card} nav />
        <TextSizeRows o={o} data={card} />
      </Section>
      <LookSection o={o} group="card" />
      <SaveTemplate o={o} />
    </>
  );
}

/**
 * Panel của một cấp con của card (SPEC §8.5.1): Phần, Câu n, Đáp án k. Chỉ hiện việc của cấp đó,
 * không kèm mục nào của cả card.
 */
/** Cấp Âm thanh của card (đợt dùng thử C1-03): tệp âm, Tạo âm, Script, Vị trí nút loa ở một chỗ. */
function CardSoundPanel({ o, back, onBack }: { o: Obj; back: string; onBack: () => void }) {
  return (
    <>
      <SubHead back={back} onBack={onBack} title="Âm thanh" level="part" />
      <div data-part-fields={CARD_SOUND} data-testid="card-sound">
        <SoundSection o={o} inContent />
      </div>
    </>
  );
}

export function CardSubPanel({ o, lv }: { o: Obj; lv: Exclude<CardLevel, { level: 'card' }> }) {
  const toCard = () => store.ui({ part: null });
  if (o.type === 'quizCard') {
    const quiz = o.quiz as unknown as QuizData;
    if (lv.level === 'question') return <QuestionPanel o={o} quiz={quiz} at={lv.at} />;
    if (lv.part === CARD_SOUND) return <CardSoundPanel o={o} back="Quiz Card" onBack={toCard} />;
    return (
      <>
        <SubHead back="Quiz Card" onBack={toCard} title={lv.label} level="part" />
        <PartShown o={o} part={lv.part} label={lv.label} />
        <div data-part-fields={lv.part}>
          <QuizPartFields o={o} quiz={quiz} part={lv.part} />
        </div>
      </>
    );
  }
  if (lv.level !== 'part') return null;
  const card = o.card as unknown as CardData;
  if (lv.part === CARD_SOUND) return <CardSoundPanel o={o} back="Card" onBack={toCard} />;
  return (
    <>
      <SubHead back="Card" onBack={toCard} title={lv.label} level="part" />
      {lv.switchable && <PartShown o={o} part={lv.part} label={lv.label} />}
      <div data-part-fields={lv.part}>
        <CardPartFields o={o} card={card} part={lv.part} />
      </div>
    </>
  );
}

/** Ô riêng của từng dạng Content Card (bố cục, tỉ lệ ảnh, đánh dấu, cột, mặt thẻ, sơ đồ). */
function FormFields({ o, card, nav }: { o: Obj; card: CardData; nav?: boolean }) {
  const layouts = FORM_LAYOUTS[card.form];
  return (
    <>
      {layouts.length > 1 && (
        <Row label="Bố cục">
          <Segmented
            label="Bố cục"
            value={card.layout ?? 'column'}
            options={layouts.map((l) => ({ value: l, label: LAYOUT_LABEL[l] }))}
            onChange={(v) => setCardPath(o.id, 'layout', v)}
          />
        </Row>
      )}
      {card.form === 'read' && <ReadModeRow o={o} card={card} />}
      {(card.form === 'media' || card.form === 'read') && (
        <Row label="Tỉ lệ ảnh">
          <Pick
            label="Tỉ lệ ảnh"
            value={card.ratio ?? '16:9'}
            options={IMG_RATIOS.map((r) => ({ id: r, label: r }))}
            onChange={(v) => setCardPath(o.id, 'ratio', v)}
          />
        </Row>
      )}
      {card.form === 'info' && (
        <Row label="Đánh dấu">
          <Pick
            label="Kiểu đánh dấu danh sách"
            value={String(card.look?.listMark ?? 'dot')}
            options={[
              { id: 'dot', label: 'Chấm' },
              { id: 'num', label: 'Số' },
              { id: 'tick', label: 'Tích' },
            ]}
            onChange={(v) => setCardPath(o.id, 'look.listMark', v)}
          />
        </Row>
      )}
      {card.form === 'compare' && card.compare && <CompareFields o={o} c={card.compare} />}
      {card.form === 'flash' && card.flash && <FlashFields o={o} flash={card.flash} />}
      {card.form === 'diagram' && card.diagram && (
        <DiagramFields o={o} d={card.diagram} nav={nav} />
      )}
      {card.form === 'read' && nav && <ReadFields o={o} card={card} />}
    </>
  );
}

// ---------- Card Đọc (0.10.27) ----------

/** Chế độ phát âm của bài đọc (Đoạn / Câu / Từ, loại trừ nhau). */
function ReadModeRow({ o, card }: { o: Obj; card: CardData }) {
  return (
    <Row label="Chế độ">
      <Segmented
        label="Chế độ phát âm"
        value={readModeOf(card.read)}
        options={READ_MODES.map((m) => ({ value: m.id, label: m.label }))}
        onChange={(v) => setCardPath(o.id, 'read.mode', v)}
      />
    </Row>
  );
}
export function QuickReadMode({ o }: { o: Obj }) {
  return (
    <Section title="Chế độ phát âm">
      <ReadModeRow o={o} card={o.card as unknown as CardData} />
    </Section>
  );
}

/** Chữ đang bôi trong trang (khi sửa Nội dung tại chỗ). */
const selectedText = () => (window.getSelection()?.toString() ?? '').replace(/\s+/g, ' ').trim();

/** Đánh dấu một từ / cụm từ của bài đọc là Từ mới (đã có thì thôi). Trả về false nếu chưa có chữ. */
export function markVocab(o: Obj, raw: string): boolean {
  const word = raw
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  if (!word) return false;
  const card = o.card as unknown as CardData;
  const list = card.read?.vocab ?? [];
  if (list.some((v) => normWord(v.word) === normWord(word))) return true;
  const next: ReadVocab[] = [...list, { id: newId('v'), word }];
  setCardPath(o.id, 'read.vocab', next);
  // Từ mới chỉ bấm được ở chế độ Từ: card đang chế độ khác thì chuyển luôn.
  if (readModeOf(card.read) !== 'word') setCardPath(o.id, 'read.mode', 'word');
  return true;
}

/** Âm của bài đọc: tải lên + Tạo mốc thời gian (Whisper), hoặc Gen cả bài một lần; Từ mới. */
function ReadFields({ o, card }: { o: Obj; card: CardData }) {
  const body = typeof card.text?.body === 'string' ? card.text.body : '';
  const audio = card.media?.aud ?? null;
  const aid = typeof audio === 'string' && audio.startsWith('asset:') ? audio.slice(6) : null;
  const asset = useEditor((st) => (aid ? st.course?.library[aid] : undefined));
  const genBusy = useScriptRunning(speechKey(o.id, 'read'));
  const sttBusy = useScriptRunning(aid ?? '');
  const [voice, setVoice] = useState<string>(TTS_DEFAULT_VOICE);
  const plain = readPlain(body);
  const doc = readDoc(body);
  const align = alignWords(
    doc.words.map((w) => w.norm),
    asset?.script?.words,
  );
  const vocab = card.read?.vocab ?? [];
  const [add, setAdd] = useState('');
  const ai = useAiAvailable();
  return (
    <>
      <h4 className="pn-subhead">Âm của bài đọc</h4>
      <Row label="Tệp">
        <AssetName value={audio} />
        {audio && (
          <IconButton
            icon="close"
            label="Gỡ âm của bài đọc"
            onClick={() =>
              void askRemove('âm của bài đọc').then(
                (ok) => ok && setCardPath(o.id, 'media.aud', null),
              )
            }
          />
        )}
      </Row>
      <p className="pn-note" data-testid="read-sync">
        {!audio
          ? 'Chưa có âm: nút loa, đoạn và câu do máy đọc.'
          : !align
            ? 'Âm chưa có thời gian từng từ: bấm "Tạo mốc thời gian" để đọc đúng đoạn / câu.'
            : `Khớp thời gian: ${align.hits}/${align.total} từ.` +
              (align.hits < align.total
                ? ' Từ gạch sóng trên card là chỗ đọc khác chữ (đã ước lượng).'
                : '')}
      </p>
      <FileButton
        label="Tải âm lên…"
        accept="audio/*"
        testId="read-upload"
        onFile={(f) =>
          void (async () => {
            if (!(await confirmReplaceAudio(audio, 'upload'))) return;
            attachToPath(o, f, 'audio', 'Gắn âm bài đọc', 'media.aud', 'aud');
          })()
        }
      />
      {!ai && <AiLoginNote what="tạo âm và mốc thời gian" />}
      {ai && aid && (
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="read-stt"
          disabled={sttBusy}
          onClick={() => void generateScript(aid)}
        >
          {sttBusy ? 'Đang tạo mốc…' : 'Tạo mốc thời gian (script)'}
        </button>
      )}
      {asset?.script?.lines.length ? (
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="read-from-script"
          onClick={() =>
            void (async () => {
              if (plain.trim()) {
                const r = await confirmDialog({
                  title: 'Thay nội dung bằng chữ của script?',
                  body: 'Nội dung hiện có (kể cả định dạng) sẽ bị thay; hoàn tác được bằng Ctrl Z. Sau đó tự ngắt đoạn (Enter) và định dạng chữ.',
                  confirmLabel: 'Thay nội dung',
                });
                if (!r.ok) return;
              }
              const text = stripMarks(asset.script!.lines.map((l) => plainText(l.html)).join(' '));
              setCardPath(o.id, 'text.body', text);
            })()
          }
        >
          Lấy chữ từ script vào Nội dung
        </button>
      ) : null}
      <div className="pn-speech__row">
        <select
          className="ui-input"
          aria-label="Giọng đọc"
          title="Giọng đọc (Voice)"
          value={voice}
          onChange={(e) => setVoice(e.target.value)}
        >
          {TTS_VOICES.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
        <span
          className="pn-speech__count"
          data-over={plain.length > TTS_MAX_CHARS ? '1' : undefined}
        >
          {plain.length} / {TTS_MAX_CHARS}
        </span>
      </div>
      {genBusy ? (
        <div className="pn-speech__row">
          <span className="pn-static" role="status">
            Đang tạo âm…
          </span>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => cancelRunning(speechKey(o.id, 'read'))}
          >
            Hủy
          </button>
        </div>
      ) : !ai ? null : (
        <button
          type="button"
          className="ui-btn ui-btn--primary pn-wide"
          data-testid="read-gen"
          disabled={!plain.trim() || plain.length > TTS_MAX_CHARS}
          onClick={() =>
            void (async () => {
              if (!(await confirmReplaceAudio(audio, 'gen'))) return;
              await generateReadAudio(o.id, plain, voice);
            })()
          }
        >
          Gen âm từ Nội dung
        </button>
      )}
      <p className="pn-note">
        Gen đọc cả bài một lần (một giọng), rồi tự lấy thời gian từng từ; chữ và định dạng của bài
        giữ nguyên.
      </p>

      <h4 className="pn-subhead">Từ mới ({vocab.length})</h4>
      <div className="pn-speech__row">
        <input
          className="ui-input"
          aria-label="Thêm từ mới"
          placeholder="Từ / cụm từ trong bài…"
          data-testid="vocab-add-input"
          value={add}
          onChange={(e) => setAdd(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && markVocab(o, add)) setAdd('');
          }}
        />
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="vocab-add"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            const sel = add.trim() || selectedText();
            if (markVocab(o, sel)) setAdd('');
          }}
        >
          Đánh dấu từ
        </button>
      </div>
      <p className="pn-note">Bôi chữ trong Nội dung rồi bấm "Đánh dấu từ", hoặc gõ từ vào ô.</p>
      {vocab.map((v, i) => (
        <VocabFields key={v.id} o={o} v={v} i={i} list={vocab} />
      ))}
    </>
  );
}

function VocabFields({ o, v, i, list }: { o: Obj; v: ReadVocab; i: number; list: ReadVocab[] }) {
  const base = `read.vocab.${i}`;
  const busy = useScriptRunning(speechKey(o.id, base));
  const ai = useAiAvailable();
  return (
    <div className="pn-speech" data-testid="vocab-item" data-word={v.word}>
      <div className="pn-speech__row">
        <h4 className="pn-subhead">{v.word}</h4>
        <IconButton
          icon="close"
          label={`Bỏ từ mới "${v.word}"`}
          onClick={() =>
            void askRemove(`từ mới "${v.word}"`).then(
              (ok) =>
                ok &&
                setCardPath(
                  o.id,
                  'read.vocab',
                  list.filter((x) => x.id !== v.id),
                ),
            )
          }
        />
      </div>
      <Row label="Từ">
        <TextField
          label="Từ mới"
          value={v.word}
          onChange={(x) => setCardPath(o.id, `${base}.word`, x)}
        />
      </Row>
      <Row label="Phiên âm">
        <TextField
          label="Phiên âm"
          value={v.ipa ?? ''}
          onChange={(x) => setCardPath(o.id, `${base}.ipa`, x)}
        />
      </Row>
      <Area
        label="Diễn giải"
        value={v.def ?? ''}
        rows={2}
        onCommit={(x) => setCardPath(o.id, `${base}.def`, x)}
      />
      <AssetRowLite o={o} label="Ảnh" type="image" path={`${base}.img`} value={v.img} />
      <AssetRowLite o={o} label="Phát âm" type="audio" path={`${base}.audio`} value={v.audio} />
      {ai && (
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          disabled={busy || !v.word.trim()}
          onClick={() =>
            void (async () => {
              if (!(await confirmReplaceAudio(v.audio, 'gen'))) return;
              await generateSpeech(
                o.id,
                v.word,
                TTS_DEFAULT_VOICE,
                { kind: 'card', path: `${base}.audio` },
                base,
              );
            })()
          }
        >
          {busy ? 'Đang tạo âm…' : 'Gen phát âm từ chữ'}
        </button>
      )}
    </div>
  );
}

/** Tệp ảnh / âm của một từ mới: tên tệp, gỡ, tải lên (không kèm Tạo âm / Script như AssetRow). */
function AssetRowLite({
  o,
  label,
  type,
  path,
  value,
}: {
  o: Obj;
  label: string;
  type: 'image' | 'audio';
  path: string;
  value: string | null | undefined;
}) {
  return (
    <>
      <Row label={label}>
        <AssetName value={value} />
        {value && (
          <IconButton
            icon="close"
            label={`Gỡ ${label.toLowerCase()}`}
            onClick={() =>
              void askRemove(label.toLowerCase()).then((ok) => ok && setCardPath(o.id, path, null))
            }
          />
        )}
      </Row>
      <FileButton
        label={`Tải ${label.toLowerCase()} lên…`}
        accept={type === 'image' ? 'image/*' : 'audio/*'}
        onFile={(f) =>
          void (async () => {
            if (type === 'audio' && !(await confirmReplaceAudio(value, 'upload'))) return;
            attachToPath(o, f, type, `Gắn ${label.toLowerCase()}`, path);
          })()
        }
      />
    </>
  );
}

// ---------- Quiz Card ----------

/** Kéo thả: mỗi bên của cặp (mục kéo, ô đích) là chữ hay ảnh; `base` = đường tới câu trong dữ liệu. */
function PairViewFields({ o, base, view }: { o: Obj; base: string; view: Question['pairView'] }) {
  const set = (side: 'item' | 'target', v: PairSide) =>
    editCard<Record<string, unknown>>(o.id, 'Kiểu cặp kéo thả', (d) => {
      let q = d as Record<string, unknown>;
      for (const k of base ? base.split('.') : []) q = q[k] as Record<string, unknown>;
      const next = { ...((q.pairView as object) ?? {}), [side]: v === 'text' ? undefined : v };
      q.pairView = next.item || next.target ? next : undefined;
    });
  const side = (k: 'item' | 'target', label: string) => (
    <Row label={label}>
      <Segmented
        label={label}
        value={view?.[k] ?? 'text'}
        options={[
          { value: 'text', label: 'Chữ' },
          { value: 'img', label: 'Ảnh' },
        ]}
        onChange={(v) => set(k, v as PairSide)}
      />
    </Row>
  );
  return (
    <>
      {side('item', 'Mục kéo là')}
      {side('target', 'Ô đích là')}
    </>
  );
}

/** Ô ảnh của một bên của cặp kéo thả: bấm để tải / đổi ảnh; có ảnh thì có nút gỡ (hỏi). */
function PairPic({
  o,
  path,
  value,
  label,
}: {
  o: Obj;
  path: string;
  value: string | null | undefined;
  label: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const url = assetSrc(store.course, value ?? null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        hidden
        data-testid={`pair-file-${path}`}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) attachToPath(o, f, 'image', `Ảnh ${label.toLowerCase()}`, path);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        className="pc-optpic__btn"
        aria-label={value ? `Đổi ảnh ${label.toLowerCase()}` : `Tải ảnh ${label.toLowerCase()}`}
        title={value ? assetName(value) : 'Tải ảnh lên'}
        onClick={() => ref.current?.click()}
      >
        {url ? <img src={url} alt="" className="pc-optpic__img" /> : <LectureIcon name="picture" />}
      </button>
      {value && (
        <IconButton
          icon="close"
          label={`Gỡ ảnh ${label.toLowerCase()}`}
          onClick={() =>
            void askRemove(`ảnh ${label.toLowerCase()}`).then(
              (ok) =>
                ok &&
                editCard<Record<string, unknown>>(o.id, 'Gỡ ảnh', (d) => setPath(d, path, null)),
            )
          }
        />
      )}
    </>
  );
}

/** Kiểu nội dung và bố cục của đáp án "Chọn một / Chọn nhiều" (Quiz Card và Quiz đối tượng). */
function OptViewFields({
  o,
  view,
  n,
  hideContent,
}: {
  o: Obj;
  view: QuizData['optView'];
  n: number;
  /** Quiz đối tượng đã dùng bảng chọn nội dung mới: ẩn ô "Nội dung đáp án" cũ. */
  hideContent?: boolean;
}) {
  const set = (patch: Partial<NonNullable<QuizData['optView']>>, merge?: string) =>
    editCard<Record<string, unknown>>(
      o.id,
      'Kiểu đáp án',
      (d) => {
        const next: Record<string, unknown> = { ...((d.optView as object) ?? {}), ...patch };
        for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k];
        d.optView = Object.keys(next).length ? next : undefined;
      },
      merge,
    );
  const layout = optLayoutOf(view);
  return (
    <>
      {!hideContent && (
        <Row label="Nội dung đáp án">
          <Pick<OptContent | ''>
            label="Nội dung đáp án"
            value={view?.content ?? ''}
            options={[{ id: '', label: 'Theo mẫu' }, ...OPT_CONTENTS]}
            onChange={(v) => set({ content: v || undefined })}
          />
        </Row>
      )}
      <Row label="Bố cục đáp án">
        <Segmented<OptLayout>
          label="Bố cục đáp án"
          value={layout}
          options={[
            { value: 'preset', label: 'Mẫu', title: 'Theo mẫu' },
            { value: 'col', label: 'Dọc', title: 'Mỗi đáp án một hàng' },
            { value: 'row', label: 'Ngang', title: 'Đáp án xếp ngang, xuống hàng theo số cột' },
          ]}
          onChange={(v) =>
            // Đổi bố cục thì bỏ số cột cũ: Ngang mặc định bằng số đáp án.
            set({ layout: v === 'preset' ? undefined : v, cols: undefined })
          }
        />
      </Row>
      {layout === 'row' && (
        <Row label="Số cột">
          <NumberField
            label="Số cột"
            value={optColsOf(view, n) ?? n}
            min={1}
            max={Math.max(1, n)}
            onChange={(v) =>
              set({ layout: 'row', cols: Math.max(1, Math.round(v)) }, `optcols:${o.id}`)
            }
          />
        </Row>
      )}
    </>
  );
}

type QBlock = 'kind' | 'prompt' | 'answers' | 'media' | 'hint' | 'why' | 'points';
/**
 * Ô của một câu. `only`: chỉ vẽ các khối nêu tên (Panel cấp Câu chia mục); bỏ trống = đủ mọi khối
 * (popover của quick menu). `nav`: dòng đáp án có nút › sang cấp Đáp án.
 */
function QuestionFields({
  o,
  quiz,
  q,
  qi,
  only,
  nav,
}: {
  o: Obj;
  quiz: QuizData;
  q: Question;
  qi: number;
  only?: QBlock[];
  nav?: boolean;
}) {
  const on = (k: QBlock) => !only || only.includes(k);
  const base = `questions.${qi}`;
  const edit = (fn: (d: Question) => void, merge?: string) =>
    editCard<QuizData>(o.id, 'Sửa câu hỏi', (d) => d.questions[qi] && fn(d.questions[qi]), merge);
  const variant = variantOf(quiz);
  const options = q.options ?? [];
  const pairs = q.pairs ?? [];
  const groups = q.groups ?? [];
  const choice = q.kind === 'one' || q.kind === 'many';
  // Bản 10: Đúng / Sai 3 ô (Not Given): mỗi dòng chọn giá trị đúng bằng ô chọn.
  const tf3 = q.kind === 'tf' && tfValues(q).length === 3;
  const tfLabels = tf3
    ? [0, 1, 2].map((k) => q.labels?.[k] ?? ['True', 'False', 'Not Given'][k])
    : [quiz.text?.t ?? 'True', quiz.text?.f ?? 'False'];
  const templated = q.kind === 'underline' || q.kind === 'cloze' || q.kind === 'dnd-words';
  const paired = q.kind === 'dnd-pairs' || q.kind === 'dnd-topbottom' || q.kind === 'link';
  // Bên chữ / ảnh: ghép cặp và thẻ trên–đích dưới (không áp cho "Gắn nhãn lên ảnh", nối dây).
  const picPairs = (q.kind === 'dnd-pairs' || q.kind === 'dnd-topbottom') && !variant.label;
  return (
    <>
      {on('kind') && (
        <Row label="Kiểu câu">
          <Pick<QKind>
            label="Kiểu câu"
            value={q.kind}
            options={Q_KINDS}
            onChange={(k) =>
              editCard<QuizData>(o.id, 'Đổi kiểu câu', (d) => {
                d.questions[qi] = withKind(d.questions[qi], k, d.preset);
              })
            }
          />
        </Row>
      )}
      {on('prompt') && (
        <Area
          label="Câu hỏi"
          value={q.prompt}
          onCommit={(v) => setCardPath(o.id, `${base}.prompt`, v)}
        />
      )}
      {on('answers') && (
        <>
          {choice && <OptViewFields o={o} view={quiz.optView} n={(q.options ?? []).length} />}
          {(choice || q.kind === 'tf') && (
            <div role="group" aria-label="Đáp án">
              {options.map((op, j) => (
                <div key={op.id} className="pc-line" data-opt-row={op.id}>
                  {q.kind === 'tf' && (
                    <TextField
                      label={`Chữ đáp án ${j + 1}`}
                      value={op.text ?? ''}
                      onChange={(v) => setCardPath(o.id, `${base}.options.${j}.text`, v)}
                    />
                  )}
                  {q.kind === 'tf' ? (
                    <select
                      className="ui-input pc-tf3"
                      aria-label={`Dòng ${j + 1} đúng là`}
                      value={tfWant(q, j)}
                      onChange={(e) =>
                        edit((d) => {
                          const v = e.target.value;
                          const cur = (d.answer ?? []).filter(
                            (a) => a !== op.id && a !== `n:${op.id}`,
                          );
                          d.answer =
                            v === 'T' ? [...cur, op.id] : v === 'N' ? [...cur, `n:${op.id}`] : cur;
                        })
                      }
                    >
                      {tfLabels.map((l, k) => (
                        <option key={k} value={['T', 'F', 'N'][k]}>
                          {l}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="checkbox"
                      aria-label={`Đáp án ${j + 1} đúng`}
                      title="Đáp án đúng"
                      checked={(q.answer ?? []).includes(op.id)}
                      onChange={(e) =>
                        edit((d) => {
                          const cur = (d.answer ?? []).filter((a) => a !== op.id);
                          d.answer = e.target.checked
                            ? d.kind === 'one'
                              ? [op.id]
                              : [...cur, op.id]
                            : cur;
                        })
                      }
                    />
                  )}
                  {q.kind !== 'tf' && (
                    <TextField
                      label={`Chữ đáp án ${j + 1}`}
                      value={op.text ?? ''}
                      onChange={(v) => setCardPath(o.id, `${base}.options.${j}.text`, v)}
                    />
                  )}
                  {choice &&
                    (quiz.optView?.content
                      ? optNeedsPic(quiz.optView.content)
                      : variant.opts === 'image') && (
                      <OptionPic o={o} base={`${base}.options.${j}`} op={op} n={j + 1} />
                    )}
                  {nav && choice && (
                    <IconButton
                      icon="chevronRight"
                      label={`Mở đáp án ${j + 1}`}
                      onClick={() => store.ui({ part: `opt:${op.id}` })}
                    />
                  )}
                  <IconButton
                    icon="close"
                    label={`Xóa đáp án ${j + 1}`}
                    disabled={options.length <= (q.kind === 'tf' ? 1 : 2)}
                    onClick={() =>
                      void askRemove(`đáp án "${op.text ?? ''}"`).then(
                        (ok) =>
                          ok &&
                          edit((d) => {
                            d.options = (d.options ?? []).filter((x) => x.id !== op.id);
                            d.answer = (d.answer ?? []).filter((a) => a !== op.id);
                          }),
                      )
                    }
                  />
                </div>
              ))}
              <button
                type="button"
                className="ui-btn ui-btn--line pn-wide"
                disabled={options.length >= 8}
                onClick={() =>
                  edit((d) => {
                    const id = newId('op');
                    d.options = [
                      ...(d.options ?? []),
                      { id, text: 'Đáp án', img: null, emoji: null },
                    ];
                    // Đúng / Sai: dòng mới mặc định là Nhãn ô 1 (D5-05).
                    if (d.kind === 'tf') d.answer = [...(d.answer ?? []), id];
                  })
                }
              >
                + {q.kind === 'tf' ? 'Dòng' : 'Đáp án'}
              </button>
            </div>
          )}
          {q.kind === 'tf' && (
            <>
              <Row label="Số ô">
                <Segmented<'2' | '3'>
                  label="Số ô lựa chọn"
                  value={tf3 ? '3' : '2'}
                  options={[
                    { value: '2', label: '2 ô' },
                    { value: '3', label: '3 ô' },
                  ]}
                  onChange={(v) =>
                    edit((d) => {
                      if (v === '3') d.labels = [...tfLabels.slice(0, 2), 'Not Given'];
                      else {
                        delete d.labels;
                        d.answer = (d.answer ?? []).filter((a) => !a.startsWith('n:') && a !== 'N');
                      }
                    })
                  }
                />
              </Row>
              {tfLabels.map((l, k) => (
                <Row key={k} label={`Nhãn ô ${k + 1}`}>
                  <TextField
                    label={`Nhãn ô ${k + 1}`}
                    value={l}
                    onChange={(v) =>
                      tf3
                        ? edit((d) => {
                            const next = [...tfLabels];
                            next[k] = v;
                            d.labels = next;
                          }, `tf-label-${k}`)
                        : setCardPath(o.id, k === 0 ? 'text.t' : 'text.f', v)
                    }
                  />
                </Row>
              ))}
            </>
          )}
          {templated && (
            <>
              <Area
                label="Câu có đáp án trong [ngoặc vuông]"
                value={q.template ?? ''}
                rows={3}
                onCommit={(v) => setCardPath(o.id, `${base}.template`, v)}
              />
              <p className="empty">
                Đặt đáp án trong [ngoặc vuông]
                {q.kind === 'underline'
                  ? '.'
                  : '; nhiều đáp án cho một chỗ thì cách nhau bằng dấu /.'}
              </p>
            </>
          )}
          {q.kind === 'cloze' && (
            <>
              <Row label="Kiểu chỗ trống">
                <Segmented<'type' | 'choose' | 'fix'>
                  label="Kiểu chỗ trống"
                  value={q.blankKind ?? 'type'}
                  options={[
                    { value: 'type', label: 'Gõ' },
                    { value: 'choose', label: 'Chọn trong câu' },
                    { value: 'fix', label: 'Sửa lỗi' },
                  ]}
                  onChange={(v) =>
                    edit((d) => {
                      if (v === 'type') delete d.blankKind;
                      else d.blankKind = v;
                    })
                  }
                />
              </Row>
              {q.blankKind === 'choose' && (
                <p className="empty">Lựa chọn sai đặt sau dấu |, ví dụ [went|goed|goes].</p>
              )}
              {q.blankKind === 'fix' && (
                <p className="empty">Từ sai hiện ra đặt sau dấu |, ví dụ [went|goed].</p>
              )}
            </>
          )}
          {paired && (
            <>
              <Row label="Tô đoạn đích">
                <Switch
                  label="Tô đoạn đích trong Task chung khi chọn"
                  checked={!!q.highlightTarget}
                  onChange={(v) =>
                    edit((d) => {
                      if (v) d.highlightTarget = 'auto';
                      else delete d.highlightTarget;
                    })
                  }
                />
              </Row>
              {q.highlightTarget && (
                <p className="empty">
                  Khi dạy: đặt một thẻ vào đoạn A, B, C… thì đoạn đó được tô trong Task chung (dạng
                  Nối tiêu đề với đoạn).
                </p>
              )}
            </>
          )}
          {q.kind === 'write' && (
            <Area
              label="Đáp án chấp nhận (mỗi dòng một đáp án)"
              value={(q.accept ?? []).join('\n')}
              rows={3}
              onCommit={(v) => setCardPath(o.id, `${base}.accept`, lines(v))}
            />
          )}
          {(q.kind === 'write' || q.kind === 'cloze') && (
            <AnswerCheck
              grade={q.grade}
              caseSensitive={q.caseSensitive}
              keywords={q.kind === 'write'}
              answers={q.kind === 'write' ? (q.accept ?? []) : undefined}
              onAddAnswer={
                q.kind === 'write'
                  ? (v) => edit((d) => void (d.accept = [...(d.accept ?? []), v]))
                  : undefined
              }
              onChange={(g) =>
                edit((d) => {
                  if (g) d.grade = g;
                  else delete d.grade;
                })
              }
            />
          )}
          {(q.kind === 'write' || q.kind === 'cloze') && (
            <Row label="Phân biệt hoa / thường">
              <Switch
                label="Phân biệt hoa / thường"
                checked={!!q.caseSensitive}
                onChange={(v) => setCardPath(o.id, `${base}.caseSensitive`, v)}
              />
            </Row>
          )}
          {picPairs && <PairViewFields o={o} base={base} view={q.pairView} />}
          {paired && (
            <div role="group" aria-label="Các cặp">
              {pairs.map((p, j) => (
                <div key={j} className="pc-line">
                  <TextField
                    label={`Thẻ ${j + 1}`}
                    value={p.item}
                    onChange={(v) => setCardPath(o.id, `${base}.pairs.${j}.item`, v)}
                  />
                  {picPairs && q.pairView?.item === 'img' && (
                    <PairPic
                      o={o}
                      path={`${base}.pairs.${j}.itemImg`}
                      value={p.itemImg}
                      label={`Thẻ ${j + 1}`}
                    />
                  )}
                  <TextField
                    label={`Đích ${j + 1}`}
                    value={p.target}
                    onChange={(v) => setCardPath(o.id, `${base}.pairs.${j}.target`, v)}
                  />
                  {picPairs && q.pairView?.target === 'img' && (
                    <PairPic
                      o={o}
                      path={`${base}.pairs.${j}.targetImg`}
                      value={p.targetImg}
                      label={`Đích ${j + 1}`}
                    />
                  )}
                  {variant.label && (
                    <>
                      <NumberField
                        label="X"
                        value={p.x ?? 50}
                        min={0}
                        max={100}
                        onChange={(v) => setCardPath(o.id, `${base}.pairs.${j}.x`, v)}
                      />
                      <NumberField
                        label="Y"
                        value={p.y ?? 50}
                        min={0}
                        max={100}
                        onChange={(v) => setCardPath(o.id, `${base}.pairs.${j}.y`, v)}
                      />
                    </>
                  )}
                  <IconButton
                    icon="close"
                    label={`Xóa cặp ${j + 1}`}
                    disabled={pairs.length <= 2}
                    onClick={() =>
                      void askRemove(`cặp "${p.item}"`).then(
                        (ok) =>
                          ok &&
                          edit((d) => {
                            d.pairs = (d.pairs ?? []).filter((_, k) => k !== j);
                          }),
                      )
                    }
                  />
                </div>
              ))}
              <button
                type="button"
                className="ui-btn ui-btn--line pn-wide"
                disabled={pairs.length >= 8}
                onClick={() =>
                  edit((d) => {
                    d.pairs = [...(d.pairs ?? []), { item: 'Thẻ', target: 'Đích' }];
                  })
                }
              >
                + Cặp
              </button>
            </div>
          )}
          {q.kind === 'dnd-sort' && (
            <div role="group" aria-label="Các nhóm">
              {groups.map((g, j) => (
                <div key={j} className="pc-line">
                  <TextField
                    label={`Tên nhóm ${j + 1}`}
                    value={g.name}
                    onChange={(v) => setCardPath(o.id, `${base}.groups.${j}.name`, v)}
                  />
                  <TextField
                    label={`Vật của nhóm ${j + 1} (cách nhau bằng dấu phẩy)`}
                    value={g.items.join(', ')}
                    onChange={(v) =>
                      setCardPath(
                        o.id,
                        `${base}.groups.${j}.items`,
                        v
                          .split(',')
                          .map((x) => x.trim())
                          .filter(Boolean),
                      )
                    }
                  />
                  <IconButton
                    icon="close"
                    label={`Xóa nhóm ${j + 1}`}
                    disabled={groups.length <= 2}
                    onClick={() =>
                      void askRemove(`nhóm "${g.name}"`).then(
                        (ok) =>
                          ok &&
                          edit((d) => {
                            d.groups = (d.groups ?? []).filter((_, k) => k !== j);
                          }),
                      )
                    }
                  />
                </div>
              ))}
              <button
                type="button"
                className="ui-btn ui-btn--line pn-wide"
                disabled={groups.length >= 4}
                onClick={() =>
                  edit((d) => {
                    d.groups = [...(d.groups ?? []), { name: 'Nhóm', items: ['vật'] }];
                  })
                }
              >
                + Nhóm
              </button>
            </div>
          )}
          {choice && variant.opts === 'image' && (
            <p className="empty">
              Hình của từng đáp án: bấm nút tải ở cuối dòng đáp án. Ô "Ảnh câu hỏi" bên dưới là ảnh
              minh họa cho cả câu.
            </p>
          )}
        </>
      )}
      {on('media') && (
        <>
          <AssetRow
            o={o}
            label="Ảnh câu hỏi"
            type="image"
            path={`${base}.media.img`}
            value={q.media?.img}
            partOn="img"
            testId="quiz-img-file"
          />
          {!!q.media?.img && (
            <Row label="Khung ảnh">
              <button
                type="button"
                className="ui-btn ui-btn--line"
                title="Kéo để dời ảnh, cuộn chuột để phóng, Esc để xong (hoặc bấm đúp ảnh trên card)"
                onClick={() => {
                  showItem(o.id, qi);
                  store.select([o.id], { cropping: o.id, part: 'img' });
                }}
              >
                Chỉnh khung
              </button>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={!(q.media as { crop?: unknown }).crop}
                onClick={() => setCardPath(o.id, `${base}.media.crop`, null)}
              >
                Đặt lại
              </button>
            </Row>
          )}
          <AssetRow
            o={o}
            label="Âm thanh câu hỏi"
            type="audio"
            path={`${base}.media.audio`}
            value={q.media?.audio}
            partOn="aud"
          />
        </>
      )}
      {on('hint') && (
        <Row label="Gợi ý">
          <TextField
            label="Gợi ý"
            value={q.hint ?? ''}
            onChange={(v) => setCardPath(o.id, `${base}.hint`, v)}
          />
        </Row>
      )}
      {on('why') && (
        <Row label="Giải thích">
          <TextField
            label="Giải thích"
            value={q.why ?? ''}
            onChange={(v) => setCardPath(o.id, `${base}.why`, v)}
          />
        </Row>
      )}
      {on('points') && (
        <Row label="Điểm">
          <NumberField
            label="Điểm"
            value={q.points ?? 1}
            min={0}
            max={100}
            onChange={(v) => setCardPath(o.id, `${base}.points`, v)}
          />
        </Row>
      )}
    </>
  );
}

/** Đầu câu hỏi rút gọn cho danh sách câu. */
const promptHead = (q: Question) => plainText(q.prompt ?? '').trim() || '(chưa có câu hỏi)';
const kindLabel = (k: QKind) => Q_KINDS.find((x) => x.id === k)?.label ?? k;

/** Đổi chỗ câu `from` tới vị trí `to` (một bước hoàn tác); câu đang hiện đi theo. */
function moveQuestion(o: Obj, from: number, to: number) {
  const quiz = o.quiz as unknown as QuizData;
  const n = quiz.questions.length;
  if (from === to || from < 0 || to < 0 || from >= n || to >= n) return;
  const cur = store.getState().shown[o.id] ?? 0;
  const curId = quiz.questions[Math.min(n - 1, Math.max(0, cur))]?.id;
  editCard<QuizData>(o.id, 'Đổi thứ tự câu', (d) => {
    const [x] = d.questions.splice(from, 1);
    d.questions.splice(to, 0, x);
  });
  const next = (store.layer.objects.find((x) => x.id === o.id)?.quiz as unknown as QuizData)
    ?.questions;
  const i = next ? next.findIndex((x) => x.id === curId) : -1;
  if (i >= 0) showItem(o.id, i);
}
function addQuestion(o: Obj): void {
  const n = (o.quiz as unknown as QuizData).questions.length;
  editCard<QuizData>(o.id, 'Thêm câu', (d) => {
    d.questions.push(newQuestion(quizPreset(d.preset)?.kinds[0] ?? 'one', d.preset));
  });
  showItem(o.id, n);
}
async function removeQuestion(o: Obj, i: number) {
  const n = (o.quiz as unknown as QuizData).questions.length;
  if (n <= 1 || !(await askRemove(`câu ${i + 1}`))) return;
  const at = store.getState().shown[o.id] ?? 0;
  editCard<QuizData>(o.id, 'Xóa câu', (d) => {
    d.questions.splice(i, 1);
  });
  showItem(o.id, Math.max(0, Math.min(at > i ? at - 1 : at, n - 2)));
}

/** Mục Câu ở cấp Quiz Card (SPEC §8.5.1): danh sách, bấm → cấp Câu; kéo đổi thứ tự. */
function QuestionList({ o, quiz, at }: { o: Obj; quiz: QuizData; at: number }) {
  const n = quiz.questions.length;
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  return (
    <Section title="Câu">
      <div className="pn-list" data-testid="question-list" role="group" aria-label="Câu">
        {quiz.questions.map((x, i) => (
          <button
            key={x.id}
            type="button"
            className="pn-list__row pc-qrow"
            data-question={i}
            aria-current={i === at ? 'true' : undefined}
            data-over={over === i && drag !== null && drag !== i ? '1' : undefined}
            title="Mở Panel của câu này (kéo để đổi thứ tự)"
            draggable={n > 1}
            onDragStart={(e) => {
              setDrag(i);
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', String(i));
            }}
            onDragOver={(e) => {
              if (drag === null) return;
              e.preventDefault();
              setOver(i);
            }}
            onDragEnd={() => {
              setDrag(null);
              setOver(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (drag !== null) moveQuestion(o, drag, i);
              setDrag(null);
              setOver(null);
            }}
            onClick={() => {
              showItem(o.id, i);
              store.ui({ part: QUESTION_LEVEL });
            }}
          >
            <b className="pn-list__num">{i + 1}</b>
            <span className="pn-static">{promptHead(x)}</span>
            <span className="pn-list__meta">{kindLabel(x.kind)} ›</span>
          </button>
        ))}
      </div>
      <button
        type="button"
        className="ui-btn ui-btn--line pn-wide"
        data-testid="add-question"
        disabled={n >= 20}
        onClick={() => addQuestion(o)}
      >
        + Câu
      </button>
    </Section>
  );
}

/** Panel cấp Quiz Card (SPEC §8.5.1): dạng và mẫu, danh sách phần, danh sách câu, chấm, kiểu. */
function QuizPanel({ o }: { o: Obj }) {
  const quiz = o.quiz as unknown as QuizData;
  const shown = useEditor((s) => s.shown);
  const n = quiz.questions.length;
  const at = Math.min(n - 1, Math.max(0, shown[o.id] ?? 0));
  const fb = quiz.feedback ?? {};
  const set = (path: string, v: unknown) => setCardPath(o.id, path, v);
  return (
    <>
      <Section title="Dạng và mẫu">
        <Row label="Dạng">
          <Pick<QuizForm>
            label="Dạng quiz"
            value={quiz.form}
            options={QUIZ_FORMS}
            onChange={(f) => setCardPreset(o.id, quizPresetsOf(f)[0].id)}
          />
        </Row>
        <PresetGrid
          o={o}
          kind="quizCard"
          presets={quizPresetsOf(quiz.form)}
          current={quiz.preset}
        />
      </Section>
      <PartSwitches o={o} defs={QUIZ_PARTS} isOn={(k) => quizPartOn(quiz, k)} />
      <QuestionList o={o} quiz={quiz} at={at} />
      {quiz.questions.length > 1 && <PagesFields o={o} quiz={quiz} />}
      <Section title="Chấm">
        <GradeFields o={o} quiz={quiz} />
        <Row label="Phản hồi">
          <Segmented
            label="Kiểu phản hồi"
            value={fb.mode ?? 'bar'}
            options={[
              { value: 'bar', label: 'Thanh' },
              { value: 'text', label: 'Dòng chữ' },
            ]}
            onChange={(v) => set('feedback.mode', v)}
          />
        </Row>
        <FeedbackSound o={o} kind="correct" fb={fb} />
        <FeedbackSound o={o} kind="wrong" fb={fb} />
        <Row label="Pháo giấy">
          <Switch
            label="Pháo giấy khi đúng"
            checked={!!fb.confetti}
            onChange={(v) => set('feedback.confetti', v)}
          />
        </Row>
        <Row label="Giảm điểm theo lượt">
          <Switch
            label="Giảm điểm theo lượt"
            checked={!!quiz.scoring?.decay}
            onChange={(v) => set('scoring.decay', v)}
          />
        </Row>
        <Row label="Trừ điểm gợi ý">
          <NumberField
            label="Trừ điểm khi xem gợi ý"
            value={quiz.scoring?.hintPenalty ?? 0}
            min={0}
            max={100}
            step={0.5}
            onChange={(v) => set('scoring.hintPenalty', v)}
          />
        </Row>
        <p className="empty">Chữ phản hồi đúng / sai lấy từ theme (nhóm quiz).</p>
        <TextSizeRows o={o} data={quiz} />
      </Section>
      <LookSection o={o} group="quiz" />
      <SaveTemplate o={o} />
    </>
  );
}

/** Panel cấp Câu n (SPEC §8.5.1). */
function QuestionPanel({ o, quiz, at }: { o: Obj; quiz: QuizData; at: number }) {
  const n = quiz.questions.length;
  const q = quiz.questions[at];
  // Đồng bộ 10, C2: bấm đáp án trên màn mở cấp Câu x (không còn cấp Đáp án), cuộn tới và tô sáng hàng đó.
  const part = useEditor((s) => s.part);
  useEffect(() => {
    if (!part?.startsWith('opt:')) return;
    const row = document.querySelector<HTMLElement>(
      `[data-testid="panel"] [data-opt-row="${CSS.escape(part.slice(4))}"]`,
    );
    if (!row) return;
    row.scrollIntoView({ block: 'nearest' });
    row.dataset.reveal = '1';
    const t = window.setTimeout(() => delete row.dataset.reveal, 1200);
    return () => window.clearTimeout(t);
  }, [part]);
  if (!q) return null;
  const fields = (only: QBlock[]) => (
    <QuestionFields key={q.id} o={o} quiz={quiz} q={q} qi={at} only={only} nav />
  );
  return (
    <>
      <SubHead
        back="Quiz Card"
        onBack={() => store.ui({ part: null })}
        title={`Câu ${at + 1} / ${n}`}
        level="question"
      >
        <span
          className="pn-stepper pc-sub__step"
          data-testid="question-stepper"
          role="group"
          aria-label="Chuyển câu"
        >
          <IconButton
            icon="chevronLeft"
            label="Câu trước"
            disabled={at <= 0}
            onClick={() => showItem(o.id, at - 1)}
          />
          <IconButton
            icon="chevronRight"
            label="Câu sau"
            disabled={at >= n - 1}
            onClick={() => showItem(o.id, at + 1)}
          />
        </span>
      </SubHead>
      <Section title="Kiểu câu">{fields(['kind'])}</Section>
      <Section title="Câu hỏi">{fields(['prompt', 'media'])}</Section>
      <Section title="Đáp án">{fields(['answers'])}</Section>
      <Section title="Gợi ý, giải thích, điểm">{fields(['hint', 'why', 'points'])}</Section>
      <Section title="Thao tác câu">
        <Row label="Câu này">
          <IconButton
            icon="copy"
            label="Nhân đôi câu"
            disabled={n >= 20}
            onClick={() => {
              editCard<QuizData>(o.id, 'Nhân đôi câu', (d) => {
                const src = d.questions[at];
                if (!src) return;
                const copy = JSON.parse(JSON.stringify(src)) as Question;
                copy.id = newId('q');
                d.questions.splice(at + 1, 0, copy);
              });
              showItem(o.id, at + 1);
            }}
          />
          <IconButton
            icon="up"
            label="Đưa câu lên"
            disabled={at <= 0}
            onClick={() => moveQuestion(o, at, at - 1)}
          />
          <IconButton
            icon="down"
            label="Đưa câu xuống"
            disabled={at >= n - 1}
            onClick={() => moveQuestion(o, at, at + 1)}
          />
          <button
            type="button"
            className="ui-btn ui-btn--line pn-danger"
            disabled={n <= 1}
            onClick={() => void removeQuestion(o, at)}
          >
            Xóa câu
          </button>
        </Row>
      </Section>
    </>
  );
}

/** Nội dung của một phần chung của Quiz Card (Panel cấp Phần, SPEC §8.5.1). */
function QuizPartFields({ o, quiz, part }: { o: Obj; quiz: QuizData; part: string }) {
  const text = quiz.text ?? {};
  const set = (path: string, v: unknown) => setCardPath(o.id, path, v);
  let body: ReactNode;
  switch (part) {
    case 'chip':
      body = (
        <Row label="Nhãn">
          <TextField label="Nhãn" value={text.chip ?? ''} onChange={(v) => set('text.chip', v)} />
        </Row>
      );
      break;
    case 'guide':
      body = (
        <Row label="Hướng dẫn">
          <TextField
            label="Hướng dẫn"
            value={text.guide ?? ''}
            onChange={(v) => set('text.guide', v)}
          />
        </Row>
      );
      break;
    case 'check':
      body = (
        <>
          <Row label="Nút Submit">
            <TextField
              label="Chữ nút Submit"
              value={text.check ?? 'Submit'}
              onChange={(v) => set('text.check', v)}
            />
          </Row>
        </>
      );
      break;
    case 'shared':
      body = <SharedFields o={o} quiz={quiz} />;
      break;
    case 'num':
      body = <p className="empty">Số câu tự đếm theo câu đang hiện (ví dụ 2 / 5).</p>;
      break;
    case 'score':
      body = (
        <p className="empty">
          Điểm và số lượt thử tự tính khi dạy; cách chấm ở mục Chấm của Quiz Card.
        </p>
      );
      break;
    case 'prog':
      body = <p className="empty">Thanh tiến độ tự chạy theo số câu đã làm.</p>;
      break;
    default:
      return null;
  }
  return <Section title="Nội dung">{body}</Section>;
}

/** Nội dung chung cho mọi câu của Quiz Card (SPEC §5.1, bản 1.4): chữ, ảnh, âm, video. */
function SharedFields({ o, quiz }: { o: Obj; quiz: QuizData }) {
  const sh = quiz.shared ?? {};
  return (
    <>
      <Area
        label="Chữ chung"
        value={sh.text ?? ''}
        placeholder="Đoạn văn, lời dẫn dùng chung cho mọi câu"
        rows={3}
        onCommit={(v) => setCardPath(o.id, 'shared.text', v)}
      />
      <AssetRow o={o} label="Ảnh chung" type="image" path="shared.img" value={sh.img} />
      {!!sh.img && (
        <>
          <Row label="Khung ảnh">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="shared-crop"
              title="Kéo để dời ảnh, cuộn chuột để phóng, Esc để xong (hoặc bấm đúp ảnh chung trên card)"
              onClick={() => store.select([o.id], { cropping: o.id, part: 'shared' })}
            >
              Chỉnh khung
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={!sh.crop}
              onClick={() => setCardPath(o.id, 'shared.crop', null)}
            >
              Đặt lại
            </button>
          </Row>
          <Row label="Độ rộng ảnh">
            <NumberField
              label="Độ rộng ảnh chung (%)"
              value={sh.imgPct ?? 100}
              min={20}
              max={100}
              suffix="%"
              onChange={(v) => setCardPath(o.id, 'shared.imgPct', v >= 100 ? null : v)}
            />
          </Row>
          <Row label="Chiều cao ảnh">
            <NumberField
              label="Chiều cao ảnh chung (% bề rộng)"
              value={sh.imgH ?? 56}
              min={20}
              max={200}
              suffix="%"
              onChange={(v) => setCardPath(o.id, 'shared.imgH', v)}
            />
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={!sh.imgH}
              onClick={() => setCardPath(o.id, 'shared.imgH', null)}
            >
              Đặt lại
            </button>
          </Row>
        </>
      )}
      <AssetRow o={o} label="Âm chung" type="audio" path="shared.audio" value={sh.audio} />
      <AssetRow o={o} label="Video chung" type="video" path="shared.video" value={sh.video} />
      <p className="empty">
        Hiện trên các câu. Có video thì video thay ảnh. Âm chung bấm để nghe, đang nghe bấm để dừng.
      </p>
    </>
  );
}

/** Chấm của Quiz Card: chế độ bài kiểm tra, lượt thử, ngưỡng đạt, xáo đáp án. */
/**
 * Trang câu hỏi (0.10.12; D5-11, D7-10 ý 1): một câu một trang / cùng một trang / tự ngắt khi đầy / ngắt tay
 * (chọn câu bắt đầu trang mới). Áp cho mọi kiểu câu.
 */
function PagesFields({ o, quiz }: { o: Obj; quiz: QuizData }) {
  const mode: QuizPages = quiz.pages ?? (variantOf(quiz).all ? 'all' : 'one');
  return (
    <Section title="Trang câu hỏi">
      <Row label="Chia trang">
        <Pick<QuizPages>
          label="Trang câu hỏi"
          value={mode}
          options={QUIZ_PAGES}
          onChange={(v) => setCardPath(o.id, 'pages', v)}
        />
      </Row>
      {mode === 'auto' && (
        <p className="empty">Khi dạy: xếp nhiều câu một trang, đầy khung thì sang trang sau.</p>
      )}
      {mode === 'manual' && (
        <div role="group" aria-label="Ngắt trang">
          {quiz.questions.slice(1).map((q, k) => (
            <Row key={q.id} label={`Câu ${k + 2}`}>
              <Switch
                label={`Câu ${k + 2} bắt đầu trang mới`}
                checked={!!q.pageBreak}
                onChange={(v) =>
                  editCard<QuizData>(o.id, 'Ngắt trang', (d) => {
                    const x = d.questions[k + 1];
                    if (!x) return;
                    if (v) x.pageBreak = true;
                    else delete x.pageBreak;
                  })
                }
              />
            </Row>
          ))}
        </div>
      )}
    </Section>
  );
}

function GradeFields({ o, quiz }: { o: Obj; quiz: QuizData }) {
  const set = (path: string, v: unknown) => setCardPath(o.id, path, v);
  return (
    <>
      <Row label="Bài kiểm tra">
        <Switch
          label="Chế độ bài kiểm tra"
          checked={isExam(quiz)}
          onChange={(v) => set('exam', v)}
        />
      </Row>
      <p className="empty">
        {isExam(quiz)
          ? 'Bài kiểm tra: mỗi câu một lượt, Submit xong chỉ báo đúng / sai (chưa hiện đáp án) rồi bấm Tiếp; cuối bài có bảng điểm, bấm Xem lại mới hiện đáp án đúng.'
          : 'Luyện tập: sai thì được thử lại theo số lượt bên dưới.'}
      </p>
      {isExam(quiz) && (
        <Row label="Bóng đèn">
          <Switch
            label="Nút bóng đèn: cho xem đáp án câu vừa làm"
            checked={!!quiz.peek}
            onChange={(v) => set('peek', v)}
          />
        </Row>
      )}
      {!isExam(quiz) && (
        <Row label="Lượt thử">
          <NumberField
            label="Lượt thử (0 = không giới hạn)"
            value={quiz.tries ?? 0}
            min={0}
            max={10}
            onChange={(v) => set('tries', Math.round(v))}
          />
        </Row>
      )}
      <Row label="Ngưỡng đạt">
        <NumberField
          label="Ngưỡng đạt"
          value={quiz.passPct ?? 80}
          min={0}
          max={100}
          suffix="%"
          onChange={(v) => set('passPct', v)}
        />
      </Row>
      <Row label="Xáo đáp án">
        <Switch label="Xáo đáp án" checked={!!quiz.shuffle} onChange={(v) => set('shuffle', v)} />
      </Row>
    </>
  );
}

// ---------- Quiz đối tượng (SPEC §5.2) ----------

/** Loại tệp và nhãn của media đáp án Quiz đối tượng. */
const OPT_MEDIA_FILE: Record<
  Exclude<OptMedia, 'none'>,
  { type: Asset['type']; accept: string; icon: 'image' | 'video' | 'volume'; name: string }
> = {
  img: { type: 'image', accept: 'image/*', icon: 'image', name: 'ảnh' },
  video: { type: 'video', accept: 'video/*', icon: 'video', name: 'video' },
  audio: { type: 'audio', accept: 'audio/*', icon: 'volume', name: 'audio' },
};

/**
 * Ô nội dung của Quiz đối tượng Chọn một / Chọn nhiều (đợt dùng thử C3-02, C3-03, C3-07):
 * bảng chọn nội dung (Câu hỏi: Text / Audio; Đáp án: loại media + Text), ô nhập liệu của câu hỏi và
 * từng đáp án (chữ, tệp media, xóa), và kiểu khối đáp án (nền, có viền, có bo).
 */
function PickObjFields({ o, multi }: { o: Obj; multi: boolean }) {
  const { theme, swatches } = useCtx();
  const c = o.config ?? {};
  const edit = (fn: (d: Record<string, unknown>) => void, merge?: string) =>
    editCard(o.id, 'Sửa quiz', fn, merge);
  const quiz = quizDataOf(o);
  const view = quiz?.optView;
  const options = asList(c.options);
  const answer = (Array.isArray(c.answer) ? c.answer : []).map(Number);
  const pics = (c.optPics ?? {}) as Record<string, Record<string, unknown> | undefined>;
  const qc = quiz?.qContent ?? { text: true, audio: false };
  // Dữ liệu cũ chưa có `optContent`: suy ra từ "Nội dung đáp án" cũ để bảng chọn hiện đúng hiện trạng.
  const legacy = !quiz?.optContent;
  const oc: { media: OptMedia; text: boolean } =
    quiz?.optContent ??
    (view?.content === 'img'
      ? { media: 'img', text: false }
      : view?.content === 'imgText'
        ? { media: 'img', text: true }
        : { media: 'none', text: true });
  const setQ = (patch: Partial<typeof qc>) =>
    edit((d) => {
      const next = { ...qc, ...patch };
      // Câu hỏi có ít nhất một trong hai: Text hoặc Audio.
      if (!next.text && !next.audio) next[patch.text === false ? 'audio' : 'text'] = true;
      d.qContent = next;
    });
  const setO = (patch: Partial<typeof oc>) =>
    edit((d) => {
      const next = { ...oc, ...patch };
      if (next.media === 'none') next.text = true;
      d.optContent = next;
      if (!d.qContent) d.qContent = qc;
      // Sang cách vẽ mới thì bỏ kiểu nội dung cũ (bố cục Dọc / Ngang vẫn giữ).
      const ov = { ...((d.optView as object) ?? {}) } as Record<string, unknown>;
      delete ov.content;
      d.optView = Object.keys(ov).length ? ov : undefined;
    });
  const file = oc.media === 'none' ? null : OPT_MEDIA_FILE[oc.media];
  const os = quiz?.optStyle ?? {};
  const setStyle = (patch: Record<string, unknown>) =>
    edit((d) => {
      const next: Record<string, unknown> = { ...((d.optStyle as object) ?? {}), ...patch };
      for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k];
      d.optStyle = Object.keys(next).length ? next : undefined;
    });
  const upload = (path: string, type: Asset['type'], label: string) => (f: File) =>
    attachAsset(f, type, label, o.id, (d, ref) => {
      d.config = { ...(d.config ?? {}) };
      setPath(d.config, path, ref);
    });
  return (
    <>
      <h4 className="pn-subhead">Nội dung</h4>
      <div data-testid="quiz-content-table" data-legacy={legacy ? '1' : undefined}>
        <Row label="Câu hỏi">
          <CheckField
            label="Câu hỏi có Text"
            text="Text"
            checked={qc.text}
            onChange={(v) => setQ({ text: v })}
          />
          <CheckField
            label="Câu hỏi có Audio"
            text="Audio"
            checked={qc.audio}
            onChange={(v) => setQ({ audio: v })}
          />
        </Row>
        <Row label="Đáp án">
          <Pick<OptMedia>
            label="Loại đáp án"
            value={oc.media}
            options={OPT_MEDIA}
            onChange={(v) => setO({ media: v })}
          />
          <CheckField
            label="Đáp án có Text"
            text="Text"
            checked={oc.text}
            disabled={oc.media === 'none'}
            onChange={(v) => setO({ text: v })}
          />
        </Row>
      </div>
      <h4 className="pn-subhead">Nhập liệu</h4>
      <div className="pc-line" data-testid="quiz-prompt-line">
        <TextField
          label="Câu hỏi"
          value={typeof c.prompt === 'string' ? c.prompt : ''}
          onChange={(v) => edit((d) => void (d.prompt = v))}
        />
        {qc.audio && (
          <>
            <FileButton
              label={
                typeof c.promptAudio === 'string' && c.promptAudio
                  ? `Audio câu hỏi: ${assetName(c.promptAudio)}. Tải tệp khác lên`
                  : 'Tải audio câu hỏi lên'
              }
              icon={<Icon name="volume" />}
              accept="audio/*"
              testId="quiz-prompt-audio"
              className={`ui-iconbtn pc-upload${c.promptAudio ? ' pc-upload--on' : ''}`}
              onFile={upload('promptAudio', 'audio', 'Đặt audio câu hỏi')}
            />
            {!!c.promptAudio && (
              <IconButton
                icon="close"
                label="Gỡ audio câu hỏi"
                onClick={() => edit((d) => void delete d.promptAudio)}
              />
            )}
          </>
        )}
      </div>
      <div role="group" aria-label="Đáp án">
        {options.map((text, j) => {
          const has = file ? pics[String(j)]?.[oc.media] : null;
          return (
            <div key={j} className="pc-line">
              <input
                type="checkbox"
                aria-label={`Đáp án ${j + 1} đúng`}
                title="Đáp án đúng"
                checked={answer.includes(j)}
                onChange={(e) =>
                  edit((d) => {
                    const rest = answer.filter((a) => a !== j);
                    d.answer = e.target.checked ? (multi ? [...rest, j].sort() : [j]) : rest;
                  })
                }
              />
              <TextField
                label={`Chữ đáp án ${j + 1}`}
                value={text}
                onChange={(v) => edit((d) => void ((d.options as string[])[j] = v))}
              />
              {legacy && optNeedsPic(view?.content) && (
                <OptionPic
                  o={o}
                  base={`optPics.${j}`}
                  op={quiz?.questions[0]?.options?.[j] ?? { id: String(j) }}
                  n={j + 1}
                />
              )}
              {!legacy && file && (
                <FileButton
                  label={
                    typeof has === 'string' && has
                      ? `Đáp án ${j + 1}: ${assetName(has)}. Tải ${file.name} khác lên`
                      : `Tải ${file.name} của đáp án ${j + 1} lên`
                  }
                  icon={<Icon name={file.icon} />}
                  accept={file.accept}
                  testId={`quiz-opt-media-${j}`}
                  className={`ui-iconbtn pc-upload${has ? ' pc-upload--on' : ''}`}
                  onFile={upload(`optPics.${j}.${oc.media}`, file.type, `Đặt ${file.name} đáp án`)}
                />
              )}
              <IconButton
                icon="close"
                label={`Xóa đáp án ${j + 1}`}
                disabled={options.length <= 2}
                onClick={() =>
                  void askRemove(`đáp án "${text}"`).then(
                    (ok) =>
                      ok &&
                      edit((d) => {
                        d.options = options.filter((_, k) => k !== j);
                        d.answer = answer.filter((a) => a !== j).map((a) => (a > j ? a - 1 : a));
                        // Media của các đáp án phía sau dồn lên một ô.
                        const next: Record<string, unknown> = {};
                        for (const [k, v] of Object.entries(pics)) {
                          const i = Number(k);
                          if (i === j || v === undefined) continue;
                          next[String(i > j ? i - 1 : i)] = v;
                        }
                        if (Object.keys(next).length) d.optPics = next;
                        else delete d.optPics;
                      }),
                  )
                }
              />
            </div>
          );
        })}
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          disabled={options.length >= 12}
          title="Thêm một đáp án"
          onClick={() => edit((d) => void (d.options = [...options, 'Đáp án']))}
        >
          + Đáp án
        </button>
      </div>
      <OptViewFields o={o} view={view} n={options.length} hideContent={!legacy} />
      <h4 className="pn-subhead">Kiểu đáp án</h4>
      <div data-testid="quiz-opt-style">
        <Row
          label="Nền"
          mark={
            <OverrideMark
              on={os.fill !== undefined}
              name="Nền đáp án"
              onReset={() => setStyle({ fill: undefined })}
            />
          }
        >
          <ColorField
            label="Nền đáp án"
            value={os.fill ?? 'token:color.card'}
            shown={os.fill === 'none' ? null : colorOf(theme, os.fill ?? 'token:color.card')}
            swatches={swatches}
            allowNone
            noneLabel="Không nền"
            onChange={(ref) => setStyle({ fill: ref })}
          />
        </Row>
        <div className="pn-checks">
          <CheckField
            label="Đáp án có viền"
            text="Viền"
            checked={os.border !== false}
            onChange={(v) => setStyle({ border: v ? undefined : false })}
          />
          <CheckField
            label="Đáp án có bo góc"
            text="Bo góc"
            checked={os.radius !== false}
            onChange={(v) => setStyle({ radius: v ? undefined : false })}
          />
        </div>
      </div>
    </>
  );
}

export function QuizObjPanel({ o }: { o: Obj }) {
  const c = o.config ?? {};
  useEditor((s) => s.course);
  const edit = (fn: (d: Record<string, unknown>) => void, merge?: string) =>
    editCard(o.id, 'Sửa quiz', fn, merge);
  const num = (key: string, label: string, max: number, min = 0) => (
    <Row label={label}>
      <NumberField
        label={label}
        value={typeof c[key] === 'number' ? (c[key] as number) : 0}
        min={min}
        max={max}
        onChange={(v) => edit((d) => void (d[key] = Math.round(v)), `q:${o.id}:${key}`)}
      />
    </Row>
  );
  const pairs = (Array.isArray(c.pairs) ? c.pairs : []) as {
    item: string;
    target: string;
    itemImg?: string | null;
    targetImg?: string | null;
  }[];
  const multi = o.type === 'pickMany';
  const hotspots = store.slide.layers.flatMap((l) => l.objects.filter((x) => x.type === 'hotspot'));
  const zones = asList(c.zones);
  const correct = asList(c.correct);
  return (
    <Section title="Quiz">
      {(o.type === 'pickOne' || multi) && <PickObjFields o={o} multi={multi} />}
      {o.type === 'dragDrop' && (
        <PairViewFields o={o} base="" view={c.pairView as Question['pairView']} />
      )}
      {o.type === 'dragDrop' && (
        <div role="group" aria-label="Các cặp">
          {pairs.map((p, j) => (
            <div key={j} className="pc-line">
              <TextField
                label={`Thẻ ${j + 1}`}
                value={p.item}
                onChange={(v) => edit((d) => void ((d.pairs as typeof pairs)[j].item = v))}
              />
              {(c.pairView as Question['pairView'])?.item === 'img' && (
                <PairPic
                  o={o}
                  path={`pairs.${j}.itemImg`}
                  value={p.itemImg}
                  label={`Thẻ ${j + 1}`}
                />
              )}
              <TextField
                label={`Đích ${j + 1}`}
                value={p.target}
                onChange={(v) => edit((d) => void ((d.pairs as typeof pairs)[j].target = v))}
              />
              {(c.pairView as Question['pairView'])?.target === 'img' && (
                <PairPic
                  o={o}
                  path={`pairs.${j}.targetImg`}
                  value={p.targetImg}
                  label={`Đích ${j + 1}`}
                />
              )}
              <IconButton
                icon="close"
                label={`Xóa cặp ${j + 1}`}
                disabled={pairs.length <= 2}
                onClick={() =>
                  void askRemove(`cặp "${p.item}"`).then(
                    (ok) => ok && edit((d) => void (d.pairs = pairs.filter((_, k) => k !== j))),
                  )
                }
              />
            </div>
          ))}
          <button
            type="button"
            className="ui-btn ui-btn--line pn-wide"
            disabled={pairs.length >= 8}
            onClick={() =>
              edit((d) => void (d.pairs = [...pairs, { item: 'Thẻ', target: 'Đích' }]))
            }
          >
            + Cặp
          </button>
        </div>
      )}
      {(o.type === 'textEntry' || o.type === 'hotspotQuiz') && (
        <Row label="Câu hỏi">
          <TextField
            label="Câu hỏi"
            value={typeof c.prompt === 'string' ? c.prompt : ''}
            onChange={(v) => edit((d) => void (d.prompt = v))}
          />
        </Row>
      )}
      {o.type === 'textEntry' && (
        <>
          <Area
            label="Đáp án chấp nhận (mỗi dòng một đáp án)"
            value={asList(c.answers).join('\n')}
            rows={3}
            onCommit={(v) => edit((d) => void (d.answers = lines(v)))}
          />
          <Row label="Phân biệt hoa / thường">
            <Switch
              label="Phân biệt hoa / thường"
              checked={!!c.caseSensitive}
              onChange={(v) => edit((d) => void (d.caseSensitive = v))}
            />
          </Row>
          <AnswerCheck
            grade={c.grade as Grade | undefined}
            caseSensitive={!!c.caseSensitive}
            keywords
            answers={asList(c.answers)}
            onAddAnswer={(v) => edit((d) => void (d.answers = [...asList(d.answers), v]))}
            onChange={(g) =>
              edit((d) => {
                if (g) d.grade = g;
                else delete d.grade;
              })
            }
          />
        </>
      )}
      {o.type === 'hotspotQuiz' && (
        <div role="group" aria-label="Vùng đáp án">
          {hotspots.length === 0 && (
            <p className="empty">
              Slide chưa có Hotspot. Chèn Hotspot rồi chọn làm vùng đáp án ở đây.
            </p>
          )}
          {hotspots.map((h) => (
            <div key={h.id} className="pc-line">
              <span className="pc-part__name">{h.name}</span>
              <label className="pc-check">
                <input
                  type="checkbox"
                  aria-label={`${h.name} là vùng đáp án`}
                  checked={zones.includes(h.id)}
                  onChange={(e) =>
                    edit((d) => {
                      d.zones = e.target.checked
                        ? [...zones, h.id]
                        : zones.filter((z) => z !== h.id);
                      if (!e.target.checked) d.correct = correct.filter((z) => z !== h.id);
                    })
                  }
                />
                Vùng
              </label>
              <label className="pc-check">
                <input
                  type="checkbox"
                  aria-label={`${h.name} là vùng đúng`}
                  checked={correct.includes(h.id)}
                  disabled={!zones.includes(h.id)}
                  onChange={(e) =>
                    edit((d) => {
                      d.correct = e.target.checked
                        ? [...correct, h.id]
                        : correct.filter((z) => z !== h.id);
                    })
                  }
                />
                Đúng
              </label>
            </div>
          ))}
        </div>
      )}
      {o.type !== 'dragDrop' && num('tries', 'Lượt thử', 10)}
      {num('points', 'Điểm', 100)}
      <QuizObjLayout o={o} />
    </Section>
  );
}

/** Bố trí bên trong Quiz đối tượng: khoảng cách, căn, vị trí và phần trăm vùng câu hỏi. */
function QuizObjLayout({ o }: { o: Obj }) {
  const c = o.config ?? {};
  const set = (patch: Record<string, unknown>, merge?: string) =>
    editCard<Record<string, unknown>>(
      o.id,
      'Bố trí quiz',
      (d) => {
        for (const [k, v] of Object.entries(patch)) {
          if (v === undefined) delete d[k];
          else d[k] = v;
        }
      },
      merge,
    );
  const keys = ['gap', 'align', 'qPos', 'qPct'];
  return (
    <>
      <h4 className="pn-subhead">Bố trí bên trong</h4>
      <Row label="Khoảng cách">
        <NumberField
          label="Khoảng cách"
          value={typeof c.gap === 'number' ? c.gap : 20}
          min={0}
          max={120}
          onChange={(v) => set({ gap: Math.round(v) }, `qlay:${o.id}:gap`)}
        />
      </Row>
      <Row label="Căn">
        <Segmented
          label="Căn nội dung quiz"
          value={String(c.align ?? 'start')}
          options={[
            { value: 'start', label: 'Trái' },
            { value: 'center', label: 'Giữa' },
            { value: 'end', label: 'Phải' },
          ]}
          onChange={(v) => set({ align: v === 'start' ? undefined : v })}
        />
      </Row>
      <Row label="Câu hỏi">
        <Segmented
          label="Vị trí câu hỏi"
          value={c.qPos === 'left' ? 'left' : 'top'}
          options={[
            { value: 'top', label: 'Trên' },
            { value: 'left', label: 'Trái' },
          ]}
          onChange={(v) => set({ qPos: v === 'left' ? 'left' : undefined })}
        />
      </Row>
      <Row label="Vùng câu hỏi (%)">
        <NumberField
          label="Vùng câu hỏi (%)"
          value={typeof c.qPct === 'number' ? c.qPct : c.qPos === 'left' ? 35 : 20}
          min={10}
          max={70}
          onChange={(v) => set({ qPct: Math.round(v) }, `qlay:${o.id}:qPct`)}
        />
      </Row>
      <button
        type="button"
        className="ui-btn ui-btn--line pn-wide"
        disabled={!keys.some((k) => c[k] !== undefined)}
        onClick={() => set(Object.fromEntries(keys.map((k) => [k, undefined])))}
      >
        Đặt lại bố trí
      </button>
    </>
  );
}

// ---------- Popover của quick menu (SPEC §8.4.1): dùng lại đúng các ô của Panel ----------

/** Đổi mẫu (lưới ảnh thu nhỏ của dạng đang dùng). */
export function QuickPresets({ o }: { o: Obj }) {
  if (o.type === 'quizCard') {
    const quiz = o.quiz as unknown as QuizData;
    return (
      <PresetGrid o={o} kind="quizCard" presets={quizPresetsOf(quiz.form)} current={quiz.preset} />
    );
  }
  const card = o.card as unknown as CardData;
  return (
    <PresetGrid o={o} kind="contentCard" presets={presetsOf(card.form)} current={card.preset} />
  );
}
/** Bật / tắt phần của card. */
export function QuickParts({ o }: { o: Obj }) {
  if (o.type === 'quizCard') {
    const quiz = o.quiz as unknown as QuizData;
    return <PartSwitches o={o} defs={QUIZ_PARTS} isOn={(k) => quizPartOn(quiz, k)} />;
  }
  const card = o.card as unknown as CardData;
  return <PartSwitches o={o} defs={FORM_PARTS[card.form]} isOn={(k) => partOn(card, k)} />;
}
/** Điều khiển riêng của dạng Content Card. */
export function QuickForm({ o }: { o: Obj }) {
  return (
    <Section
      title={`Riêng của ${cardPreset((o.card as unknown as CardData).preset)?.name ?? 'dạng'}`}
    >
      <FormFields o={o} card={o.card as unknown as CardData} />
    </Section>
  );
}
/** Có điều khiển riêng của dạng không (để quick menu biết có hiện nút "Dạng"). */
export function hasFormFields(o: Obj): boolean {
  const card = o.card as unknown as CardData | undefined;
  if (!card) return false;
  return (
    FORM_LAYOUTS[card.form].length > 1 ||
    ['media', 'info', 'compare', 'flash', 'diagram'].includes(card.form)
  );
}
/** Chấm của Quiz Card. */
export function QuickGrade({ o }: { o: Obj }) {
  return (
    <Section title="Chấm">
      <GradeFields o={o} quiz={o.quiz as unknown as QuizData} />
    </Section>
  );
}
/** Câu đang hiện của Quiz Card: kiểu câu, câu hỏi, đáp án và đáp án đúng. */
export function QuickQuestion({ o }: { o: Obj }) {
  const shown = useEditor((s) => s.shown);
  const quiz = o.quiz as unknown as QuizData;
  const n = quiz.questions.length;
  const at = Math.min(n - 1, Math.max(0, shown[o.id] ?? 0));
  const q = quiz.questions[at];
  if (!q) return null;
  return (
    <Section title={`Câu ${at + 1} / ${n}`}>
      <QuestionFields key={q.id} o={o} quiz={quiz} q={q} qi={at} />
    </Section>
  );
}
/** Đáp án, lượt thử, điểm của Quiz đối tượng. */
export function QuickQuizObj({ o }: { o: Obj }) {
  return <QuizObjPanel o={o} />;
}
