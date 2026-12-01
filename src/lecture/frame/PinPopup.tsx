// Khung nổi của icon Thông tin, Map (và icon Quiz chưa có câu) ở khung Ảnh (SPEC §11.7): nền tối 60 % phủ khung,
// một cỡ cố định (rộng bằng một nửa của Chung màn); Thông tin xếp ảnh / video sát mép trên, rồi Title, Content;
// chỉ có ảnh / video thì khung ôm theo tỉ lệ của nó. Đóng bằng ✕, Esc hoặc bấm vùng tối; đóng thì dừng âm và
// video. Toàn màn hình thì khung lên lớp trên cùng (popover) để phủ cả cửa sổ mà không dựng lại video, bản đồ.
// Khung Map có một hàng: tên, ô quốc gia, "Xem", "Get Info", "Khung ban đầu", toàn màn hình, ✕; nước chọn khi dạy
// không lưu.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { countryBox, countryList, countryPolygons, HOME_COUNTRY } from '../../core/countries';
import { youtubeOf } from '../../core/imageKit';
import { KIND_LABEL } from '../../core/imageSet';
import type { Course } from '../../core/types';
import { DEFAULT_TYPE, roleSize, typeOf } from '../../core/typeScale';
import { LectureIcon } from '../icons';
import { loadAtlas } from '../map/countryData';
import { MapView, type MapHandle } from '../map/MapView';
import { pinColors } from '../ImageStage';
import { assetSrc } from '../ObjectView';
import { SetStage } from '../SetStage';
import { RichText } from '../RichText';
import { colorOf, fontFamily, unit } from '../theme';
import { AUDIO_DENSITY } from './audioFrame';
import { CountryPanel } from './CountryPanel';
import { BOX } from './CuePopup';
import type { FramePinPopup } from './types';

const PAD = 32;
const HEAD = 76;
/** Ảnh, video đứng cùng chữ cao tối đa chừng này của khung (cao hơn thì cắt bớt mép). */
const MEDIA_MAX = 0.62;
/** Tỉ lệ rộng / cao khi chưa đọc được từ tệp (và của YouTube). */
const WIDE = 16 / 9;

export function PinPopup({
  course,
  popup,
  zoom,
  onRun,
}: {
  course: Course;
  popup: FramePinPopup;
  /** Cỡ chữ giáo viên chọn (1 = 100 %). */
  zoom: number;
  onRun: (id: string) => void;
}) {
  const theme = course.theme;
  const u = unit(course.frame);
  const type = typeOf(theme) ?? DEFAULT_TYPE;
  const c = popup.content;
  const full = popup.mediaFull || popup.mapFull;
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const box = useRef<HTMLDivElement>(null);
  /** Tỉ lệ khung đang vẽ trên màn thật: ra khỏi khung (toàn màn hình) thì cỡ chữ, nút giữ như cũ. */
  const [shrink, setShrink] = useState(1);
  useEffect(() => {
    if (!root) return;
    const measure = () => {
      const w = root.offsetWidth;
      const r = root.getBoundingClientRect().width;
      if (w && r) setShrink(r / w);
    };
    measure();
    addEventListener('resize', measure);
    return () => removeEventListener('resize', measure);
  }, [root]);
  useEffect(() => {
    const el = box.current;
    if (!full || !el || typeof el.showPopover !== 'function') return;
    el.setAttribute('popover', 'manual');
    el.showPopover();
    return () => {
      if (el.matches(':popover-open')) el.hidePopover();
      el.removeAttribute('popover');
    };
  }, [full]);
  const s = full ? u * shrink : u;
  const size = (role: 'h3' | 'body' | 'label') =>
    roleSize(type, role, type.density[AUDIO_DENSITY]) * s;
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => close.current?.focus(), [popup.id]);

  const sound = useRef<HTMLAudioElement | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const audioSrc = c.audio ? assetSrc(course, c.audio) : null;
  useEffect(
    () => () => {
      sound.current?.pause();
      sound.current = null;
    },
    [],
  );
  const listen = () => {
    if (!audioSrc) return;
    if (playing) {
      sound.current?.pause();
      return;
    }
    video.current?.pause();
    const el = (sound.current ??= new Audio(audioSrc));
    el.onplay = () => setPlaying(true);
    el.onpause = el.onended = () => setPlaying(false);
    el.currentTime = 0;
    void el.play().catch(() => setPlaying(false));
  };
  const map = useRef<MapHandle>(null);
  /** Nước ở ô chọn, nước đang tô trên bản đồ, nước đang mở khung "Get Info". */
  const [choice, setChoice] = useState(c.country ?? HOME_COUNTRY);
  const [shown, setShown] = useState(c.country ?? null);
  const [facts, setFacts] = useState<string | null>(null);
  const [lost, setLost] = useState(false);
  /** Lượt bấm mới nhất: lượt cũ tải xong muộn thì bỏ. */
  const asked = useRef(0);
  const showCountry = async (code: string) => {
    const turn = ++asked.current;
    setLost(false);
    try {
      const area = countryBox(countryPolygons(await loadAtlas(), code), code);
      if (!area) throw new Error(code);
      if (turn !== asked.current) return;
      setShown(code);
      map.current?.show(area);
    } catch {
      if (turn === asked.current) setLost(true);
    }
  };
  const view = () => {
    if (facts) setFacts(choice);
    void showCountry(choice);
  };
  const getInfo = () => {
    if (facts === choice) return setFacts(null);
    setFacts(choice);
    void showCountry(choice);
  };
  const home = () => {
    if (!c.view) return;
    asked.current++;
    setChoice(c.country ?? HOME_COUNTRY);
    setShown(c.country ?? null);
    setFacts(null);
    setLost(false);
    map.current?.show(c.view);
  };
  /** Tỉ lệ rộng / cao đọc được từ ảnh, video. */
  const [natural, setNatural] = useState<{ src: string; ratio: number } | null>(null);
  const read = (src: string, w: number, h: number) => {
    if (w && h) setNatural({ src, ratio: w / h });
  };

  const image = c.image ? assetSrc(course, c.image) : null;
  const clip = c.video ? assetSrc(course, c.video) : null;
  const tube = c.youtube ? youtubeOf(c.youtube) : null;
  const media = !!(image || clip || tube);
  const text = !!c.content?.trim();
  const title = c.title?.trim() ?? '';
  const head = popup.kind === 'info' ? title || popup.name : popup.name || KIND_LABEL[popup.kind];
  const source = image || clip;
  const ratio = !tube && natural && natural.src === source ? natural.ratio : WIDE;
  const hasMedia = popup.kind === 'info' && media;
  /** Chỉ có ảnh / video: khung ôm theo tỉ lệ, bốn mép trùng nhau. */
  const bare = hasMedia && !text && !title;
  const empties = popup.kind === 'info' && !media && !text && !title && !audioSrc;

  const pill: CSSProperties = {
    height: 56 * s,
    minWidth: 56 * s,
    padding: `0 ${18 * s}px`,
    borderRadius: 999,
    background: colorOf(theme, 'card'),
    color: colorOf(theme, 'ink'),
    border: `${Math.max(1, 2 * s)}px solid ${colorOf(theme, 'line')}`,
    fontSize: size('label'),
    fontWeight: type.roles.label.w,
    gap: 10 * s,
  };
  /** Hàng đầu khung Map có nhiều điều khiển nên viên gọn hơn. */
  const tight: CSSProperties = {
    ...pill,
    padding: `0 ${16 * s}px`,
    fontSize: size('label') * 0.87,
    opacity: c.view ? 1 : 0.45,
  };
  const round: CSSProperties = { ...pill, width: 56 * s, padding: 14 * s };
  const fullButton = (on: boolean, testId: string, command: string) => (
    <button
      type="button"
      className="lt-btn"
      aria-label={on ? 'Thu nhỏ' : 'Toàn màn hình'}
      title={on ? 'Thu nhỏ' : 'Toàn màn hình'}
      data-testid={testId}
      onClick={() => onRun(command)}
      // Hình bốn góc thoáng hơn ✕ nên đệm ít hơn cho cân.
      style={{ ...round, padding: 11 * s }}
    >
      <LectureIcon name={on ? 'shrink' : 'expand'} />
    </button>
  );
  const closeButton = (
    <button
      ref={close}
      type="button"
      className="lt-btn lt-pinpop__close"
      aria-label="Đóng"
      title="Đóng"
      data-testid="pin-popup-close"
      onClick={() => onRun('close')}
      style={round}
    >
      <LectureIcon name="close" />
    </button>
  );
  const listenButton = audioSrc && (
    <button
      type="button"
      className={bare ? 'lt-btn lt-pinpop__listen' : 'lt-btn'}
      data-testid="pin-listen"
      aria-pressed={playing}
      onClick={listen}
      style={pill}
    >
      <span style={{ width: 28 * s, height: 28 * s }}>
        <LectureIcon name={playing ? 'pause' : 'play'} />
      </span>
      {playing ? 'Dừng' : 'Nghe'}
    </button>
  );
  const heading = (words: string) => (
    <h2
      data-testid="pin-title"
      style={{
        fontSize: size('body') * zoom,
        fontWeight: type.roles.h3.w,
        lineHeight: type.roles.h3.line,
      }}
    >
      {words}
    </h2>
  );
  const headStyle: CSSProperties = {
    minHeight: HEAD * s,
    padding: `${16 * s}px ${PAD * s}px`,
    gap: (popup.kind === 'map' ? 10 : 14) * s,
  };
  const countryTools = popup.kind === 'map' && (
    <>
      <select
        className="lt-pinpop__country"
        aria-label="Quốc gia"
        title="Quốc gia"
        data-testid="pin-map-country"
        disabled={!c.view}
        value={choice}
        onChange={(e) => setChoice(e.target.value)}
        // Trình dạy bỏ qua phím gõ trong ô chọn: Esc ở đây vẫn lùi một tầng.
        onKeyDown={(e) => e.key === 'Escape' && onRun(popup.mapFull ? 'mapFull' : 'close')}
        style={{
          ...tight,
          width: (popup.mapFull ? 386 : 200) * s,
          minWidth: 0,
          padding: `0 ${10 * s}px`,
          borderRadius: 14 * s,
          fontWeight: type.roles.body.w,
        }}
      >
        {countryList().map((x) => (
          // Danh sách xổ ra do hệ điều hành vẽ cỡ thật: thu chữ theo tỉ lệ của khung.
          <option
            key={x.code}
            value={x.code}
            style={{ fontSize: size('label') * (full ? 1 : shrink) }}
          >
            {x.name}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="lt-btn"
        data-testid="pin-map-show"
        disabled={!c.view}
        onClick={view}
        style={tight}
      >
        Xem
      </button>
      <button
        type="button"
        className="lt-btn"
        data-testid="pin-map-info"
        aria-pressed={!!facts}
        disabled={!c.view}
        onClick={getInfo}
        style={{
          ...tight,
          ...(facts
            ? {
                background: colorOf(theme, 'ink'),
                borderColor: colorOf(theme, 'ink'),
                color: colorOf(theme, 'paper'),
              }
            : null),
        }}
      >
        Get Info
      </button>
    </>
  );
  const empty = (words: string) => (
    <p
      className="lt-pinpop__empty"
      data-testid="pin-empty"
      style={{ fontSize: size('body') * zoom, lineHeight: type.roles.body.line }}
    >
      {words}
    </p>
  );
  const words = text && (
    <div
      className="lt-pinpop__text"
      data-testid="pin-text"
      style={{
        fontSize: size('body') * zoom,
        lineHeight: type.roles.body.line,
        ...(hasMedia ? { margin: `0 ${PAD * s}px ${PAD * s}px` } : null),
      }}
    >
      <RichText content={c.content!} theme={theme} />
    </div>
  );
  let body: ReactNode;
  if (popup.kind === 'quiz') body = empty('(Chưa có câu hỏi)');
  else if (popup.kind === 'map')
    body = c.view ? (
      <div className="lt-pinpop__maprow" style={{ gap: 18 * s }}>
        <div className="lt-pinpop__map" data-testid="pin-map" style={{ borderRadius: 18 * s }}>
          <MapView
            handle={map}
            styleUrl={popup.mapUrl}
            view={c.view}
            marker={c.marker}
            country={shown}
            markerColor={pinColors(theme).kinds.quiz.bg}
          />
          {lost && (
            <p
              className="lt-pinpop__lost"
              role="status"
              data-testid="pin-map-lost"
              style={{
                left: 14 * s,
                top: 14 * s,
                padding: `${8 * s}px ${14 * s}px`,
                borderRadius: 12 * s,
                background: colorOf(theme, 'card'),
                fontSize: size('label'),
              }}
            >
              Không tải được đường biên. Kiểm tra mạng.
            </p>
          )}
        </div>
        {facts && (
          <CountryPanel
            theme={theme}
            code={facts}
            full={popup.mapFull}
            label={size('label')}
            unit={s}
            zoom={zoom}
            onClose={() => setFacts(null)}
          />
        )}
      </div>
    ) : (
      <div
        className="lt-pinpop__map is-blank"
        style={{ borderRadius: 18 * s, background: colorOf(theme, 'line') }}
      >
        {empty('Icon chưa chọn vị trí.')}
      </div>
    );
  else if (empties) body = empty('(Icon chưa có nội dung)');
  else if (!hasMedia) body = words;
  else
    body = (
      <>
        <div
          className="lt-pinpop__media"
          data-testid="pin-media"
          style={{
            height: popup.mediaFull
              ? undefined
              : bare
                ? '100%'
                : Math.min(BOX.w / ratio, BOX.h * MEDIA_MAX) * u,
            background: colorOf(theme, 'overlay'),
          }}
        >
          {image &&
            (popup.mediaFull ? (
              <img src={image} alt={head} />
            ) : (
              // Ảnh vừa ngang khung; kéo, cuộn, nháy đúp để phóng (không ghi vào bài).
              <SetStage
                testId="pin-media-stage"
                src={image}
                saved={c.crop}
                pins={[]}
                colors={pinColors(theme)}
                showNames={false}
                pinSize={0}
                onOpen={() => undefined}
                onRatio={(r) => setNatural({ src: image, ratio: r })}
              />
            ))}
          {clip && (
            <video
              ref={video}
              src={clip}
              controls
              playsInline
              controlsList="nofullscreen"
              onPlay={() => sound.current?.pause()}
              onLoadedMetadata={(e) =>
                read(clip, e.currentTarget.videoWidth, e.currentTarget.videoHeight)
              }
            />
          )}
          {tube && (
            <iframe
              title="Video YouTube"
              src={`https://www.youtube-nocookie.com/embed/${tube}?rel=0`}
              allow="autoplay; encrypted-media; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          )}
          {/* Video có thanh điều khiển ở đáy: nút toàn màn hình đứng cạnh ✕, không đè lên. */}
          <div className="lt-pinpop__tools" style={{ top: 18 * s, right: 18 * s, gap: 14 * s }}>
            {!image && fullButton(popup.mediaFull, 'pin-media-full', 'mediaFull')}
            {closeButton}
          </div>
          {image && (
            <div className="lt-pinpop__corner" style={{ right: 18 * s, bottom: 18 * s }}>
              {fullButton(popup.mediaFull, 'pin-media-full', 'mediaFull')}
            </div>
          )}
          {bare && listenButton}
        </div>
        {!bare && (title || audioSrc) && (
          <div className="lt-pinpop__head" style={headStyle}>
            {heading(title)}
            {listenButton}
          </div>
        )}
        {words}
      </>
    );

  // Chỉ có ảnh / video: khung rộng tối đa bằng khung thường, không cao quá khung thường.
  const fitW = Math.min(BOX.w, BOX.h * ratio);
  const slot: CSSProperties = full
    ? { inset: 0 }
    : { left: BOX.x * u, top: BOX.y * u, width: BOX.w * u, height: BOX.h * u };
  return (
    <div
      ref={setRoot}
      className="lt-cuepop"
      role="dialog"
      aria-label={head || KIND_LABEL[popup.kind]}
      data-testid="pin-popup"
      data-kind={popup.kind}
    >
      <div
        className="lt-float__dim"
        data-testid="pin-popup-dim"
        style={{ background: colorOf(theme, 'overlay'), opacity: 0.6 }}
        onClick={() => onRun('close')}
      />
      <div className="lt-pinpop__slot" style={slot}>
        <div
          ref={box}
          className={`lt-pinpop${hasMedia ? ' has-media' : ''}${popup.mediaFull ? ' is-media' : ''}${popup.mapFull ? ' is-map' : ''}`}
          data-testid="pin-popup-box"
          style={{
            ...(bare && !full ? { width: fitW * u, height: (fitW / ratio) * u } : null),
            borderRadius: full ? 0 : (theme.tokens.radius.card ?? 0) * u,
            background: colorOf(theme, 'paper'),
            color: colorOf(theme, 'ink'),
            fontFamily: fontFamily(theme.tokens.font.body),
          }}
        >
          {!hasMedia && (
            <div
              className={`lt-pinpop__head${popup.kind === 'map' ? ' is-tools' : ''}`}
              style={headStyle}
            >
              {heading(popup.kind === 'info' ? title || (empties ? popup.name : '') : head)}
              {listenButton}
              {countryTools}
              {popup.kind === 'map' && (
                <>
                  <button
                    type="button"
                    className="lt-btn lt-pinpop__home"
                    data-testid="pin-map-home"
                    disabled={!c.view}
                    onClick={home}
                    style={tight}
                  >
                    Khung ban đầu
                  </button>
                  {fullButton(popup.mapFull, 'pin-map-full', 'mapFull')}
                </>
              )}
              {closeButton}
            </div>
          )}
          <div
            className="lt-pinpop__body"
            style={hasMedia ? undefined : { padding: `0 ${PAD * s}px ${PAD * s}px`, gap: 24 * s }}
          >
            {body}
          </div>
        </div>
      </div>
    </div>
  );
}
