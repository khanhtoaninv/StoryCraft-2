// Content Card (SPEC §4, CARD-QUIZ-CHI-TIET §2): một khối, vẽ ở cỡ thiết kế rồi phóng theo `scale`.
// Mọi màu / cỡ lấy từ theme qua biến CSS (`lookVars`); tệp card.css chỉ có bố cục.
import { useState, type CSSProperties, type ReactNode } from 'react';
import { LECTURE_ICONS } from '../icons';
import './card.css';
import { ReadCard } from './ReadView';
import {
  hideOrder,
  Ico,
  liveScale,
  CardSound,
  Pic,
  srcOf,
  Txt,
  useFit,
  useRootRef,
  type CardEnv,
  type Crop,
  useBox2,
} from './kit';
import {
  DEFAULT_SCALE,
  sizedScale,
  flashSlots,
  FORM_PARTS,
  lookVars,
  partOn,
  type CardData,
  type CompareData,
  type DiagramData,
  type FlashData,
  type FlashFace,
} from './model';

const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const list = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(String) : typeof v === 'string' && v ? v.split('\n') : [];
const RATIO: Record<string, string> = {
  '16:9': '16 / 9',
  '4:3': '4 / 3',
  '1:1': '1',
  '3:4': '3 / 4',
};

export function CardView({ env, stagger }: { env: CardEnv; stagger?: boolean }) {
  const { obj, ctx } = env;
  const card = obj.card as unknown as CardData;
  const ref = useRootRef();
  // Đợt 21: Cỡ chữ riêng (Theo slide / A1–A4) thì kéo góc chỉ đổi khung, chữ giữ nguyên.
  const fixed = sizedScale(card, ctx.course.theme);
  const scale = fixed ?? liveScale(env, card.scale ?? DEFAULT_SCALE);
  const { vars, fontPx, small } = lookVars(
    ctx.course.theme,
    ctx.course.frame,
    scale,
    card.look,
    'card',
    ctx.density,
  );
  const bgImg = srcOf(ctx.course, card.look?.bgImg as string | null | undefined);
  const on = (k: string) => partOn(card, k);
  const order = hideOrder(FORM_PARTS[card.form] ?? [], on);
  const { hidden, over } = useFit(ref, order, `${JSON.stringify(card)}|${ctx.density ?? 1}`);
  const show = (k: string) => on(k) && !hidden.includes(k);
  useBox2(ref, ctx.course, fixed !== null ? fontPx * 1.25 : undefined);
  const layout = card.layout ?? 'column';
  let body: ReactNode;
  if (card.form === 'media') body = <Media env={env} card={card} show={show} />;
  else if (card.form === 'info') body = <Info env={env} card={card} show={show} />;
  else if (card.form === 'compare') body = <Compare env={env} card={card} show={show} />;
  else if (card.form === 'flash') body = <Flash env={env} card={card} />;
  else if (card.form === 'read') body = <ReadCard env={env} card={card} show={show} />;
  else body = <Diagram env={env} card={card} show={show} />;
  return (
    <div
      ref={ref}
      className="lc"
      data-card={card.form}
      data-layout={layout}
      data-preset={card.preset}
      data-over={!ctx.play && over ? '1' : undefined}
      data-hid={hidden.length ? hidden.join(' ') : undefined}
      data-small-card={!ctx.play && small ? '1' : undefined}
      data-stagger={stagger ? '1' : undefined}
      data-split={typeof card.look?.mediaPct === 'number' ? '1' : undefined}
      style={{
        ...(vars as CSSProperties),
        fontSize: fontPx,
        backgroundImage: bgImg && !card.look?.noFill ? `url("${bgImg}")` : undefined,
      }}
    >
      {body}
    </div>
  );
}

interface FormProps {
  env: CardEnv;
  card: CardData;
  show: (k: string) => boolean;
}
const idx = (i: number) => ({ ['--i' as string]: i }) as CSSProperties;

/** Nút nghe: phát tệp âm của phần, chưa có tệp thì máy đọc chữ (Audio theo khối, `CardSound`). */
function Listen({
  env,
  part,
  soundKey,
  audio,
  say,
}: {
  env: CardEnv;
  part?: string;
  soundKey: string;
  audio: string | null | undefined;
  say: string;
}) {
  return <CardSound env={env} part={part} soundKey={soundKey} audio={audio} say={say} />;
}

// ---------- Card ảnh ----------

function Media({ env, card, show }: FormProps) {
  const { obj, ctx } = env;
  const t = card.text ?? {};
  const [video, setVideo] = useState(false);
  const videoSrc = srcOf(ctx.course, card.media?.play);
  const tags = list(t.tags);
  const pct = Math.min(100, Math.max(0, Number(str(t.prog, '0')) || 0));
  const who = srcOf(ctx.course, card.media?.who);
  let i = 0;
  return (
    <>
      {show('img') && (!!card.media?.img || !!videoSrc || !!env.sample) && (
        <Pic
          env={env}
          src={card.media?.img}
          part="img"
          className="lc-media"
          zoom="img"
          crop={card.look?.imgCrop as Crop | undefined}
          style={{ aspectRatio: RATIO[card.ratio ?? '16:9'] ?? RATIO['16:9'], ...idx(i++) }}
        >
          {/* Chưa có ảnh mà có video: khung hình đầu của video làm thumbnail. */}
          {!card.media?.img && videoSrc && !(video && env.live) && (
            <video
              className="lc-media__thumb"
              data-testid="card-video-thumb"
              src={`${videoSrc}#t=0.1`}
              muted
              preload="metadata"
              aria-hidden="true"
            />
          )}
          {video && videoSrc && env.live && (
            <video
              className="lc-media__video"
              src={videoSrc}
              autoPlay
              controls
              playsInline
              onClick={(e) => e.stopPropagation()}
              onPlay={(e) => ctx.onMedia?.(obj.id, 'play', e.currentTarget)}
              onEnded={(e) => {
                ctx.onMedia?.(obj.id, 'end', e.currentTarget);
                setVideo(false);
              }}
            />
          )}
          {show('corner') && (
            <Txt
              env={env}
              path="text.corner"
              part="corner"
              className="lc-chip lc-corner"
              value={str(t.corner)}
            />
          )}
          {show('play') && !video && (
            <span
              className="lc-play"
              data-part="play"
              role={env.live ? 'button' : undefined}
              tabIndex={env.live ? 0 : undefined}
              aria-label="Phát video"
              onClick={
                env.live && videoSrc
                  ? (e) => {
                      e.stopPropagation();
                      setVideo(true);
                    }
                  : undefined
              }
              onKeyDown={
                env.live && videoSrc
                  ? (e) => {
                      if (e.key !== 'Enter' && e.key !== ' ') return;
                      e.preventDefault();
                      e.stopPropagation();
                      setVideo(true);
                    }
                  : undefined
              }
            >
              <Ico name="play" />
            </span>
          )}
          {show('dur') && (
            <Txt
              env={env}
              path="text.dur"
              part="dur"
              className="lc-chip lc-dur"
              value={str(t.dur)}
            />
          )}
        </Pic>
      )}
      <div className="lc-body" data-fit>
        {show('chip') && (
          <Txt
            env={env}
            path="text.chip"
            part="chip"
            className="lc-chip"
            value={str(t.chip)}
            style={idx(i++)}
          />
        )}
        {(show('title') || show('aud')) && (
          <div className="lc-row" style={idx(i++)}>
            {/* Đồng bộ 10, C1.1: nút Nghe đứng trước tiêu đề, cùng hàng. */}
            {show('aud') && (
              <Listen
                env={env}
                part="aud"
                soundKey="aud"
                audio={card.media?.aud}
                say={str(t.title)}
              />
            )}
            {show('title') && (
              <Txt
                env={env}
                path="text.title"
                part="title"
                className="lc-title"
                value={str(t.title)}
              />
            )}
          </div>
        )}
        {show('meta') && (
          <Txt
            env={env}
            path="text.meta"
            part="meta"
            className="lc-meta"
            value={str(t.meta)}
            style={idx(i++)}
          />
        )}
        {show('sub') && (
          <Txt
            env={env}
            path="text.sub"
            part="sub"
            className="lc-sub"
            value={str(t.sub)}
            style={idx(i++)}
          />
        )}
        {show('ex') && (
          <Txt
            env={env}
            path="text.ex"
            part="ex"
            className="lc-ex"
            value={str(t.ex)}
            style={idx(i++)}
          />
        )}
        {show('tags') && (
          <div className="lc-tags" data-part="tags" style={idx(i++)}>
            {tags.map((tag, j) => (
              <Txt
                key={j}
                env={env}
                path={`text.tags.${j}`}
                part="tags"
                className="lc-tag"
                tag="span"
                value={tag}
              />
            ))}
          </div>
        )}
        {show('prog') && (
          <div
            className="lc-prog"
            data-part="prog"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            style={idx(i++)}
          >
            <i style={{ width: `${pct}%` }} />
          </div>
        )}
        {show('who') && (
          <div className="lc-who" data-part="who" style={idx(i)}>
            <span className="lc-who__pic">
              {who ? (
                <img src={who} alt="" draggable={false} />
              ) : (
                str(t.who).slice(0, 1).toUpperCase()
              )}
            </span>
            <Txt env={env} path="text.who" part="who" tag="span" value={str(t.who)} />
          </div>
        )}
      </div>
    </>
  );
}

// ---------- Card thông tin ----------

function Info({ env, card, show }: FormProps) {
  const t = card.text ?? {};
  const items = list(t.list);
  const mark = str(card.look?.listMark, 'dot');
  const icon = str(t.badge, 'star');
  let i = 0;
  return (
    <>
      {show('badge') && (
        <span className="lc-badge" data-part="badge" style={idx(i++)}>
          <Ico name={icon in LECTURE_ICONS ? icon : 'star'} />
        </span>
      )}
      <div className="lc-body" data-fit>
        {(show('date') || show('chip')) && (
          <div className="lc-row" style={idx(i++)}>
            {show('date') && (
              <Txt
                env={env}
                path="text.date"
                part="date"
                className="lc-chip lc-chip--line"
                value={str(t.date)}
              />
            )}
            {show('chip') && (
              <Txt env={env} path="text.chip" part="chip" className="lc-chip" value={str(t.chip)} />
            )}
          </div>
        )}
        {show('num') && (
          <Txt
            env={env}
            path="text.num"
            part="num"
            className="lc-num"
            value={str(t.num)}
            style={idx(i++)}
          />
        )}
        {show('title') && (
          <Txt
            env={env}
            path="text.title"
            part="title"
            className="lc-title"
            value={str(t.title)}
            style={idx(i++)}
          />
        )}
        {show('sub') && (
          <Txt
            env={env}
            path="text.sub"
            part="sub"
            className="lc-sub"
            value={str(t.sub)}
            style={idx(i++)}
          />
        )}
        {show('list') && (
          <ul className="lc-list" data-part="list" data-mark={mark} style={idx(i++)}>
            {items.map((it, j) => (
              <li key={j}>
                <span className="lc-list__mark" aria-hidden="true">
                  {mark === 'num' ? `${j + 1}.` : mark === 'tick' ? <Ico name="check" /> : <i />}
                </span>
                <Txt env={env} path={`text.list.${j}`} part="list" tag="span" value={it} />
              </li>
            ))}
          </ul>
        )}
        {show('btn') && (
          <Txt
            env={env}
            path="text.btn"
            part="btn"
            className="lc-btn"
            value={str(t.btn)}
            style={idx(i)}
          />
        )}
      </div>
    </>
  );
}

// ---------- So sánh ----------

function Compare({ env, card, show }: FormProps) {
  const c = (card.compare ?? { cols: [] }) as CompareData;
  const mark = c.mark ?? 'dot';
  return (
    <div className="lc-body" data-fit>
      {show('title') && (
        <Txt
          env={env}
          path="text.title"
          part="title"
          className="lc-title"
          value={str(card.text?.title)}
        />
      )}
      <div
        className="lc-cmp"
        data-head={c.headerStyle ?? 'filled'}
        style={{ gridTemplateColumns: `repeat(${Math.max(1, c.cols.length)}, minmax(0, 1fr))` }}
      >
        {c.cols.map((col, i) => (
          <div key={i} className="lc-cmp__col" data-part={`col:${i}`} style={idx(i)}>
            <Txt
              env={env}
              path={`compare.cols.${i}.title`}
              part={`col:${i}`}
              className="lc-cmp__head"
              value={col.title}
            />
            {c.showImg && (!!col.img || !!env.sample) && (
              <Pic env={env} src={col.img} part={`col:${i}`} className="lc-cmp__img" zoom="img" />
            )}
            <ul className="lc-list" data-mark={mark}>
              {(col.items ?? []).map((it, j) => (
                <li key={j}>
                  {mark !== 'none' && (
                    <span className="lc-list__mark" aria-hidden="true">
                      {mark === 'tick' ? <Ico name="check" /> : <i />}
                    </span>
                  )}
                  <Txt
                    env={env}
                    path={`compare.cols.${i}.items.${j}`}
                    part={`col:${i}`}
                    tag="span"
                    value={it}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- Flashcard ----------

function Flash({ env, card }: { env: CardEnv; card: CardData }) {
  const f = (card.flash ?? { front: {}, back: {} }) as FlashData;
  const [side, setSide] = useState<'front' | 'back'>('front');
  const cur = env.live ? side : (f.side ?? 'front');
  const turn = () => setSide((s) => (s === 'front' ? 'back' : 'front'));
  const face = (which: 'front' | 'back') => {
    const d: FlashFace = f[which] ?? {};
    const slot = flashSlots(f.kind, which);
    const video = srcOf(env.ctx.course, d.video);
    return (
      <div className="lc-face" data-face={which} data-part={which} aria-hidden={cur !== which}>
        {(d.img || (slot.img && env.sample)) && (
          <Pic env={env} src={d.img} part={which} className="lc-face__img" />
        )}
        {(video || (slot.video && env.sample)) &&
          (video ? (
            <video
              className="lc-face__video"
              src={video}
              preload="metadata"
              playsInline
              controls={env.live}
              muted={!env.live}
              onClick={(e) => e.stopPropagation()}
              onPlay={(e) => env.live && env.ctx.onMedia?.(env.obj.id, 'play', e.currentTarget)}
            />
          ) : (
            <Pic env={env} src={null} part={which} className="lc-face__img" />
          ))}
        <Txt
          env={env}
          path={`flash.${which}.text`}
          part={which}
          className="lc-face__text"
          value={d.text ?? ''}
        />
        {d.audio && (
          <Listen env={env} soundKey={`flash.${which}`} audio={d.audio} say={d.text ?? ''} />
        )}
      </div>
    );
  };
  return (
    <div
      className="lc-flash"
      data-flip={f.flip ?? 'horizontal'}
      data-side={cur}
      data-testid="flash"
      role={env.live ? 'button' : undefined}
      tabIndex={env.live ? 0 : undefined}
      aria-label={env.live ? 'Lật thẻ' : undefined}
      onClick={env.live ? turn : undefined}
      onKeyDown={
        env.live
          ? (e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              e.stopPropagation();
              turn();
            }
          : undefined
      }
    >
      {face('front')}
      {face('back')}
      {env.live && cur === 'back' && (
        <button
          type="button"
          className="lc-flash__reset"
          aria-label="Về mặt trước"
          onClick={(e) => {
            e.stopPropagation();
            setSide('front');
          }}
        >
          ↻
        </button>
      )}
    </div>
  );
}

// ---------- Sơ đồ ----------

type Pt = { x: number; y: number; path: string; text: string; main?: boolean };

function Diagram({ env, card, show }: FormProps) {
  const d = (card.diagram ?? { kind: 'spider', nodes: {} }) as DiagramData;
  // Hiện dần khi bấm (chỉ khi dạy): số nhánh / bước đã hiện; nút chính (giữa / đỉnh) luôn hiện.
  const stepping = !!d.step && env.live;
  // Flow hiện sẵn bước đầu; Spider / Tree / Venn hiện sẵn nút chính.
  const [shown, setShown] = useState(d.kind === 'flow' ? 1 : 0);
  const hide = (i: number) => (stepping && i >= shown ? true : undefined);
  let total: number;
  let inner: ReactNode;
  if (d.kind === 'flow') {
    const steps = (Array.isArray(d.nodes) ? d.nodes : []) as { stage: string; text: string }[];
    inner = (
      <div className="lc-flow" data-dir={d.dir ?? 'row'}>
        {steps.map((s, i) => (
          <div key={i} className="lc-flow__item" style={idx(i)} data-step-hidden={hide(i)}>
            {i > 0 && <Ico name="arrowRight" className="lc-flow__arrow" />}
            <div className="lc-node" data-part={`node:${i}`}>
              {card.media?.[`node:${i}`] && (
                <Pic env={env} src={card.media[`node:${i}`]} className="lc-node__img" />
              )}
              <Txt
                env={env}
                path={`diagram.nodes.${i}.stage`}
                part={`node:${i}`}
                className="lc-flow__stage"
                value={s.stage}
              />
              <Txt env={env} path={`diagram.nodes.${i}.text`} part={`node:${i}`} value={s.text} />
            </div>
          </div>
        ))}
      </div>
    );
    total = steps.length;
  } else {
    const pts: Pt[] = [];
    const lines: ReactNode[] = [];
    const rings: ReactNode[] = [];
    if (d.kind === 'spider') {
      const s = (d.nodes ?? {}) as { center?: string; items?: string[] };
      const items = s.items ?? [];
      pts.push({ x: 50, y: 50, path: 'diagram.nodes.center', text: s.center ?? '', main: true });
      items.forEach((text, i) => {
        const a = ((-90 + (i * 360) / items.length) * Math.PI) / 180;
        const x = 50 + 37 * Math.cos(a);
        const y = 50 + 36 * Math.sin(a);
        pts.push({ x, y, path: `diagram.nodes.items.${i}`, text });
        lines.push(<line key={i} x1="50" y1="50" x2={x} y2={y} data-step-hidden={hide(i)} />);
      });
    } else if (d.kind === 'tree') {
      const t = (d.nodes ?? {}) as { top?: string; bottom?: string[] };
      const bottom = t.bottom ?? [];
      pts.push({ x: 50, y: 20, path: 'diagram.nodes.top', text: t.top ?? '', main: true });
      bottom.forEach((text, i) => {
        const x = ((i + 0.5) / bottom.length) * 100;
        pts.push({ x, y: 78, path: `diagram.nodes.bottom.${i}`, text });
        lines.push(<path key={i} d={`M50 20V49H${x}V78`} data-step-hidden={hide(i)} />);
      });
    } else {
      const v = (Array.isArray(d.nodes) ? d.nodes : []) as { pos: string; text: string }[];
      const three = v.some((n) => n.pos === 'D');
      const at: Record<string, [number, number]> = three
        ? { L: [22, 30], R: [78, 30], D: [50, 82], B: [50, 47] }
        : { L: [22, 50], R: [78, 50], B: [50, 50] };
      const ring: [number, number, number, number][] = three
        ? [
            [35, 38, 30, 33],
            [65, 38, 30, 33],
            [50, 63, 30, 33],
          ]
        : [
            [36, 50, 31, 42],
            [64, 50, 31, 42],
          ];
      ring.forEach(([cx, cy, rx, ry], i) =>
        rings.push(<ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} data-ring={i} />),
      );
      v.forEach((n, i) => {
        const p = at[n.pos];
        if (p) pts.push({ x: p[0], y: p[1], path: `diagram.nodes.${i}.text`, text: n.text });
      });
    }
    // Thứ tự hiện của nút (không tính nút chính).
    const mains = pts.map((p) => !!p.main);
    const nth = (i: number) => mains.slice(0, i).filter((m) => !m).length;
    total = mains.filter((m) => !m).length;
    inner = (
      <div className="lc-dia" data-kind={d.kind}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {rings}
          {lines}
        </svg>
        {pts.map((p, i) => (
          <div
            key={p.path}
            data-step-hidden={p.main ? undefined : hide(nth(i))}
            className="lc-node"
            data-main={p.main ? '1' : undefined}
            data-plain={d.kind === 'venn' ? '1' : undefined}
            data-part={`node:${i}`}
            style={{ left: `${p.x}%`, top: `${p.y}%`, ...idx(i) }}
          >
            {card.media?.[`node:${i}`] && (
              <Pic env={env} src={card.media[`node:${i}`]} className="lc-node__img" />
            )}
            <Txt env={env} path={p.path} part={`node:${i}`} value={p.text} />
          </div>
        ))}
      </div>
    );
  }
  const more = stepping && shown < total;
  return (
    <div
      className="lc-body"
      data-fit
      data-stepping={stepping ? (more ? 'more' : 'done') : undefined}
      onClick={more ? () => setShown((n) => n + 1) : undefined}
    >
      {show('title') && (
        <Txt
          env={env}
          path="text.title"
          part="title"
          className="lc-title"
          value={str(card.text?.title)}
        />
      )}
      {inner}
      {more && (
        <span className="lc-step-hint" aria-hidden="true">
          {shown}/{total}
        </span>
      )}
    </div>
  );
}
