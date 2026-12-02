// Đối tượng `mapTour` (SPEC §11.7 "Map tour: khi dạy"): bản đồ 3D chiếm hết thân khung, thẻ nội dung bên trái, câu
// quiz của điểm vẽ trong thẻ (chấm bằng Quiz Card ẩn của điểm). Chuyến tham quan do khung quyết; ở đây chỉ làm việc
// cần trình duyệt: bay máy quay, phát âm, đếm giờ dừng, rồi báo lại khung bằng `frameRun`.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { youtubeOf } from '../core/imageKit';
import { TILT } from '../core/mapTourKit';
import type { Obj } from '../core/types';
import { DEFAULT_TYPE, roleSize, typeOf } from '../core/typeScale';
import { AUDIO_DENSITY, CTRL } from './frame/audioFrame';
import {
  NOTICE_QUIZ,
  stopCardId,
  TOUR_CARD,
  waitFor,
  type StopContent,
  type TourStageConfig,
} from './frame/mapTourFrame';
import { LectureIcon } from './icons';
import { useShrink } from './map/shrink';
import { tourColors } from './map/tourColors';
import { TourMap, type TourMapHandle } from './map/TourMap';
import { assetSrc, type ViewCtx } from './ObjectView';
import { RichText } from './RichText';
import { colorOf, fontFamily, unit } from './theme';
import './mapTourStage.css';

/** Phần bề rộng khung bị thẻ che (cả lề). */
const COVER = (TOUR_CARD.w + TOUR_CARD.x * 2) / 1920;
/** Cỡ điểm theo khung 1080. */
const PIN = 56;

export function MapTourStageView({ obj, ctx }: { obj: Obj; ctx: ViewCtx }) {
  const theme = ctx.course.theme;
  const u = unit(ctx.course.frame);
  const config = obj.config as unknown as TourStageConfig;
  const live = config.live;
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const shrink = useShrink(root);
  const map = useRef<TourMapHandle>(null);
  const [ready, setReady] = useState(false);
  // Đồng hồ đọc và máy quay gọi lại muộn: luôn dùng hàm của lượt vẽ mới nhất.
  const send = useRef(ctx.frameRun);
  useEffect(() => {
    send.current = ctx.frameRun;
  });
  const run = (id: string) => send.current?.(id);

  const at = live?.at ?? -1;
  const stop = at >= 0 ? config.stops[at] : undefined;
  const card = !!live?.card && !!stop;
  const content = stop ? config.contents[stop.id] : undefined;
  const seq = live?.flight.seq ?? 0;

  // ----- Máy quay -----
  useEffect(() => {
    const m = map.current;
    if (!ready || !m || !live) return;
    const { flight, three } = live;
    const left = card ? COVER : 0;
    if (flight.to === 'stop' && stop)
      m.fly(stop.view, { left, done: () => run(`arrive:${flight.seq}`) });
    else if (flight.to === 'overview') m.fly(config.overview, { duration: flight.seq ? 1800 : 0 });
    else {
      // Bật / tắt 3D: giữ chỗ đang xem; có thẻ thì về đúng góc đã lưu của điểm.
      const home = card && stop ? stop.view : at < 0 ? config.overview : null;
      const now = home ?? m.read();
      if (now) m.fly({ ...now, pitch: home?.pitch ?? TILT }, { left, duration: 700 });
    }
    void three;
    // Chỉ bay khi khung ra lệnh mới (`seq`).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, seq]);

  // ----- Âm: một tệp một lúc -----
  const sound = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const stopSound = () => {
    sound.current?.pause();
    sound.current = null;
    setPlaying(false);
  };
  const start = (src: string, ended?: () => void, failed?: () => void) => {
    sound.current?.pause();
    const el = new Audio(src);
    sound.current = el;
    el.onplay = () => sound.current === el && setPlaying(true);
    el.onpause = () => sound.current === el && setPlaying(false);
    el.onended = () => {
      setPlaying(false);
      ended?.();
    };
    void el.play().catch(() => failed?.());
    return el;
  };
  const audioSrc = content?.audio ? assetSrc(ctx.course, content.audio) : null;
  // Đóng thẻ hay đổi điểm thì dừng âm.
  const shown = card ? stop!.id : null;
  useEffect(
    () => () => {
      sound.current?.pause();
      sound.current = null;
      setPlaying(false);
    },
    [shown],
  );
  // Tự tham quan: tới nơi thì đọc, đọc xong báo khung. Tạm dừng thì thôi đọc.
  const reading = live?.auto && card && !live.flying ? seq : null;
  useEffect(() => {
    if (reading === null || !content) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let dead = false;
    const done = () => !dead && run(`read:${reading}`);
    const wait = () => {
      if (!dead) timer = setTimeout(done, waitFor(content.chars));
    };
    let el: HTMLAudioElement | null = null;
    if (audioSrc) el = start(audioSrc, done, wait);
    else wait();
    return () => {
      dead = true;
      clearTimeout(timer);
      el?.pause();
    };
    // Mỗi lượt đọc gắn với một chuyến bay.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reading]);
  const listen = () => {
    if (!audioSrc) return;
    const was = playing;
    stopSound();
    run('listen');
    if (!was) start(audioSrc);
  };

  if (!live) return null;
  const markers = config.stops.map((s, i) => ({
    id: s.id,
    no: i + 1,
    name: s.name,
    pin: s.pin,
    quiz: s.quiz,
    now: i === at,
    done: live.done.includes(s.id),
  }));
  return (
    <div
      className="lt-maptour"
      ref={setRoot}
      data-testid="maptour-stage"
      data-at={at}
      data-flying={live.flying ? '1' : undefined}
      style={{ fontFamily: fontFamily(theme.tokens.font.body), color: colorOf(theme, 'ink') }}
    >
      {config.stops.length ? (
        <TourMap
          handle={map}
          styleUrl={config.mapUrl}
          initial={config.overview}
          three={live.three}
          orbit={live.orbit}
          names={live.names}
          markers={markers}
          markerStyle={
            {
              ...tourColors(theme),
              '--mt-size': `${Math.round(Math.max(28, PIN * u * shrink))}px`,
              '--mt-font': fontFamily(theme.tokens.font.body),
            } as CSSProperties
          }
          onReady={() => setReady(true)}
          onMarker={(id) => run(`open:${id}`)}
          onTouch={() => live.orbit && run('orbitOff')}
        />
      ) : (
        <p
          className="lt-maptour__empty"
          data-testid="tour-empty"
          style={{ fontSize: 36 * u, background: colorOf(theme, 'paper') }}
        >
          Bài chưa có điểm tham quan.
        </p>
      )}
      {card && content && (
        <TourCard
          key={stop.id}
          ctx={ctx}
          no={at + 1}
          id={stop.id}
          name={stop.name}
          content={content}
          zoom={live.zoom / 100}
          mediaFull={live.mediaFull}
          reveal={live.reveal}
          qi={live.qi[stop.id] ?? 0}
          playing={playing}
          onListen={audioSrc ? listen : undefined}
          onVideo={() => {
            stopSound();
            run('listen');
          }}
          run={run}
        />
      )}
      {live.notice > 0 && (
        <Notice
          key={live.notice}
          style={{
            background: colorOf(theme, 'ink'),
            color: colorOf(theme, 'paper', 'card'),
            fontSize: 30 * u,
          }}
        />
      )}
    </div>
  );
}

function Notice({ style }: { style: CSSProperties }) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setOn(false), 6000);
    return () => clearTimeout(t);
  }, []);
  return on ? (
    <p className="lt-maptour__notice" role="status" data-testid="tour-notice" style={style}>
      {NOTICE_QUIZ}
    </p>
  ) : null;
}

function TourCard({
  ctx,
  no,
  id,
  name,
  content,
  zoom,
  mediaFull,
  reveal,
  qi,
  playing,
  onListen,
  onVideo,
  run,
}: {
  ctx: ViewCtx;
  no: number;
  id: string;
  name: string;
  content: StopContent;
  zoom: number;
  mediaFull: boolean;
  reveal: boolean;
  qi: number;
  playing: boolean;
  onListen?: () => void;
  /** Video của điểm vừa phát. */
  onVideo: () => void;
  run: (id: string) => void;
}) {
  const theme = ctx.course.theme;
  const u = unit(ctx.course.frame);
  const type = typeOf(theme) ?? DEFAULT_TYPE;
  const [box, setBox] = useState<HTMLElement | null>(null);
  const [media, setMedia] = useState<HTMLDivElement | null>(null);
  const shrink = useShrink(box);
  // Toàn màn hình: lên lớp trên cùng để phủ cả cửa sổ mà không dựng lại video.
  useEffect(() => {
    if (!mediaFull || !media || typeof media.showPopover !== 'function') return;
    media.setAttribute('popover', 'manual');
    media.showPopover();
    return () => {
      if (media.matches(':popover-open')) media.hidePopover();
      media.removeAttribute('popover');
    };
  }, [mediaFull, media]);
  const size = (role: 'body' | 'label' | 'aux') => roleSize(type, role, type.density[AUDIO_DENSITY]) * u;
  const line = colorOf(theme, 'line');
  const pill: CSSProperties = {
    height: CTRL * u,
    minWidth: CTRL * u,
    padding: `0 ${14 * u}px`,
    gap: 10 * u,
    borderRadius: 999,
    background: colorOf(theme, 'card'),
    color: colorOf(theme, 'ink'),
    border: `${Math.max(1, 2 * u)}px solid ${line}`,
    fontSize: size('aux'),
    fontWeight: type.roles.label.w,
  };
  const round: CSSProperties = { ...pill, width: CTRL * u, padding: 10 * u, flex: 'none' };

  const image = content.image ? assetSrc(ctx.course, content.image) : null;
  const clip = content.video ? assetSrc(ctx.course, content.video) : null;
  const tube = content.youtube ? youtubeOf(content.youtube) : null;
  const hasMedia = !!(image || clip || tube);
  const text = !!content.content.trim();
  const empty =
    !hasMedia && !text && !content.title.trim() && !content.questions.length && !onListen;
  // Ra khỏi khung đang thu (toàn màn hình) thì nút giữ cỡ như cũ.
  const k = mediaFull ? u * shrink : u;
  const fullLabel = mediaFull ? 'Thu nhỏ' : 'Toàn màn hình';
  return (
    <aside
      ref={setBox}
      className="lt-maptour__card"
      data-testid="tour-card"
      aria-label={content.title || name}
      style={{
        left: TOUR_CARD.x * u,
        top: TOUR_CARD.x * u,
        bottom: TOUR_CARD.x * u,
        width: TOUR_CARD.w * u,
        borderRadius: (theme.tokens.radius.card ?? 0) * u,
        background: colorOf(theme, 'paper'),
        boxShadow: `0 ${8 * u}px ${40 * u}px color-mix(in srgb, ${colorOf(theme, 'ink')} 30%, transparent)`,
      }}
    >
      <header style={{ padding: `${18 * u}px ${24 * u}px ${12 * u}px`, gap: 14 * u }}>
        <h2
          data-testid="tour-title"
          style={{
            fontSize: size('body') * zoom,
            fontWeight: type.roles.h3.w,
            lineHeight: type.roles.h3.line,
          }}
        >
          {no}. {content.title.trim() || name}
        </h2>
        <button
          type="button"
          className="lt-btn"
          aria-label="Đóng thẻ (Esc)"
          title="Đóng thẻ (Esc)"
          data-testid="tour-close"
          onClick={() => run('close')}
          style={round}
        >
          <LectureIcon name="close" />
        </button>
      </header>
      <div
        className="lt-maptour__body"
        data-testid="tour-body"
        style={{ padding: `0 ${24 * u}px ${24 * u}px`, gap: 18 * u }}
      >
        {hasMedia && (
          <div
            ref={setMedia}
            className={`lt-maptour__media${mediaFull ? ' is-full' : ''}`}
            data-testid="tour-media"
            style={{ borderRadius: mediaFull ? 0 : 16 * u, background: colorOf(theme, 'overlay') }}
          >
            {image && <img src={image} alt={content.title || name} />}
            {clip && (
              <video src={clip} controls playsInline controlsList="nofullscreen" onPlay={onVideo} />
            )}
            {tube && (
              <iframe
                title="Video YouTube"
                src={`https://www.youtube-nocookie.com/embed/${tube}?rel=0`}
                allow="autoplay; encrypted-media; picture-in-picture"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            )}
            <button
              type="button"
              className="lt-btn lt-maptour__full"
              aria-label={fullLabel}
              title={fullLabel}
              data-testid="tour-media-full"
              onClick={() => run('mediaFull')}
              style={{
                ...round,
                width: CTRL * k,
                height: CTRL * k,
                minWidth: CTRL * k,
                padding: 8 * k,
                right: 14 * k,
                // Video có thanh điều khiển ở đáy: nút đứng ở góc trên.
                ...(image ? { bottom: 14 * k } : { top: 14 * k }),
              }}
            >
              <LectureIcon name={mediaFull ? 'shrink' : 'expand'} />
            </button>
          </div>
        )}
        {text && (
          <div
            className="lt-maptour__text"
            data-testid="tour-text"
            style={{ fontSize: size('body') * 0.85 * zoom, lineHeight: type.roles.body.line }}
          >
            <RichText content={content.content} theme={theme} />
          </div>
        )}
        {empty && (
          <p
            data-testid="tour-card-empty"
            style={{ margin: 0, fontSize: size('body') * 0.85 * zoom, opacity: 0.75 }}
          >
            (Điểm chưa có nội dung)
          </p>
        )}
        {onListen && (
          <button
            type="button"
            className="lt-btn lt-maptour__listen"
            data-testid="tour-listen"
            aria-pressed={playing}
            onClick={onListen}
            style={pill}
          >
            <span style={{ width: 28 * u, height: 28 * u }}>
              <LectureIcon name={playing ? 'pause' : 'play'} />
            </span>
            {playing ? 'Dừng' : 'Nghe'}
          </button>
        )}
        {content.questions.length > 0 && (
          <TourQuiz
            ctx={ctx}
            card={stopCardId(id)}
            content={content}
            zoom={zoom}
            reveal={reveal}
            at={Math.min(qi, content.questions.length - 1)}
            pill={pill}
            round={round}
            run={run}
          />
        )}
      </div>
    </aside>
  );
}

/** Từng câu của điểm; chọn rồi Submit, Quiz Card ẩn chấm và giữ câu đã làm. */
function TourQuiz({
  ctx,
  card,
  content,
  zoom,
  reveal,
  at,
  pill,
  round,
  run,
}: {
  ctx: ViewCtx;
  card: string;
  content: StopContent;
  zoom: number;
  reveal: boolean;
  at: number;
  pill: CSSProperties;
  round: CSSProperties;
  run: (id: string) => void;
}) {
  const theme = ctx.course.theme;
  const u = unit(ctx.course.frame);
  const type = typeOf(theme) ?? DEFAULT_TYPE;
  const q = content.questions[at];
  const state = q && ctx.quizRuns?.[card]?.qs[q.id];
  if (!q || !state) return null;
  const many = Array.isArray(q.answer);
  const right = [q.answer].flat().map((k) => `${q.id}_${k}`);
  const font = roleSize(type, 'body', type.density[AUDIO_DENSITY]) * u * 0.8 * zoom;
  const c = (name: string, back = 'ink') => colorOf(theme, name, back);
  const pick = (opt: string) => {
    const had = state.resp.includes(opt);
    const resp = !many ? [opt] : had ? state.resp.filter((x) => x !== opt) : [...state.resp, opt];
    ctx.onQuiz?.(card, { t: 'set', q: q.id, resp });
  };
  const wrong = !state.done && state.last === 'no';
  const markOf = (opt: string, sel: boolean) => {
    if ((reveal || state.done) && right.includes(opt)) return 'ok';
    if (sel && (state.done || wrong)) return 'no';
    return undefined;
  };
  return (
    <div
      className="lt-maptour__quiz"
      data-testid="tour-quiz"
      style={{
        borderTop: `${Math.max(1, 2 * u)}px solid ${c('line')}`,
        paddingTop: 16 * u,
        gap: 12 * u,
      }}
    >
      <p style={{ fontSize: font, fontWeight: type.roles.h3.w, lineHeight: 1.4 }}>
        <span
          style={{
            display: 'inline-block',
            background: c('ink'),
            color: c('paper', 'card'),
            borderRadius: 8 * u,
            padding: `0 ${12 * u}px`,
            marginRight: 12 * u,
          }}
        >
          Q{at + 1}
        </span>
        {q.q}
      </p>
      <div
        className="lt-maptour__answers"
        role={many ? 'group' : 'radiogroup'}
        aria-label="Đáp án"
        style={{ gap: 10 * u }}
      >
        {q.options.map((o, i) => {
          const opt = `${q.id}_${i}`;
          const sel = state.resp.includes(opt);
          const mark = markOf(opt, sel);
          const tone =
            mark === 'ok'
              ? c('success', 'primary')
              : mark === 'no'
                ? c('danger')
                : sel
                  ? c('primary')
                  : null;
          return (
            <button
              key={opt}
              type="button"
              className="lt-btn lt-maptour__opt"
              role={many ? 'checkbox' : 'radio'}
              aria-checked={sel}
              data-testid="tour-opt"
              data-mark={mark}
              disabled={state.done}
              onClick={() => pick(opt)}
              style={{
                minHeight: 64 * u,
                padding: `${10 * u}px ${18 * u}px`,
                gap: 16 * u,
                borderRadius: 18 * u,
                border: `${Math.max(2, 3 * u)}px solid ${tone ?? c('line')}`,
                background: tone
                  ? `color-mix(in srgb, ${tone} 16%, ${c('card', 'paper')})`
                  : c('card', 'paper'),
                color: c('ink'),
                fontSize: font,
              }}
            >
              <span
                className="lt-maptour__key"
                style={{
                  width: font * 1.6,
                  height: font * 1.6,
                  borderRadius: many ? 8 * u : '50%',
                  fontSize: font * 0.8,
                }}
              >
                {'ABCD'[i]}
              </span>
              {o}
            </button>
          );
        })}
      </div>
      <div className="lt-maptour__row" style={{ gap: 12 * u, fontSize: font }}>
        {!state.done && (
          <button
            type="button"
            className="lt-btn"
            data-testid="tour-submit"
            disabled={!state.resp.length}
            onClick={() => ctx.onQuiz?.(card, { t: 'submit', q: q.id })}
            style={pill}
          >
            Submit
          </button>
        )}
        {(state.done || wrong) && (
          <strong data-testid="tour-result" role="status">
            {state.done ? (state.ok ? 'Đúng' : 'Chưa đúng') : 'Chưa đúng, thử lại.'}
          </strong>
        )}
        <span className="lt-maptour__grow" />
        {content.questions.length > 1 && (
          <>
            <button
              type="button"
              className="lt-btn"
              aria-label="Câu trước"
              title="Câu trước"
              data-testid="tour-qprev"
              disabled={at <= 0}
              onClick={() => run(`q:${at - 1}`)}
              style={round}
            >
              <LectureIcon name="left" />
            </button>
            <span>
              {at + 1}/{content.questions.length}
            </span>
            <button
              type="button"
              className="lt-btn"
              aria-label="Câu sau"
              title="Câu sau"
              data-testid="tour-qnext"
              disabled={at >= content.questions.length - 1}
              onClick={() => run(`q:${at + 1}`)}
              style={round}
            >
              <LectureIcon name="right" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
