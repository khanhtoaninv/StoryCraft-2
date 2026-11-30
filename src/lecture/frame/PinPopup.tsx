// Khung nổi của icon Thông tin, Map (và icon Quiz chưa có câu) ở khung Ảnh (SPEC §11.7): nền tối 60 % phủ khung,
// rộng bằng một nửa của Chung màn; đóng bằng ✕, Esc hoặc bấm vùng tối; đóng thì dừng âm và video.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { PIN_NAME, youtubeOf } from '../../core/imageKit';
import type { Course } from '../../core/types';
import { DEFAULT_TYPE, roleSize, typeOf } from '../../core/typeScale';
import { LectureIcon } from '../icons';
import { MapView, type MapHandle } from '../map/MapView';
import { assetSrc } from '../ObjectView';
import { RichText } from '../RichText';
import { colorOf, fontFamily, unit } from '../theme';
import { AUDIO_DENSITY } from './audioFrame';
import { BOX } from './CuePopup';
import type { FramePinPopup } from './types';

const PAD = 32;
const HEAD = 76;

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
  const size = (role: 'h3' | 'body' | 'label') =>
    roleSize(type, role, type.density[AUDIO_DENSITY]) * u;
  const c = popup.content;
  const full = popup.mediaFull || popup.mapFull;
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

  const image = c.image ? assetSrc(course, c.image) : null;
  const clip = c.video ? assetSrc(course, c.video) : null;
  const tube = c.youtube ? youtubeOf(c.youtube) : null;
  const media = !!(image || clip || tube);
  const text = !!c.content?.trim();
  const title = c.title?.trim() ?? '';
  const head = popup.kind === 'info' ? title || popup.name : popup.name || PIN_NAME[popup.kind];

  const pill: CSSProperties = {
    height: 56 * u,
    minWidth: 56 * u,
    padding: `0 ${18 * u}px`,
    borderRadius: 999,
    background: colorOf(theme, 'card'),
    color: colorOf(theme, 'ink'),
    border: `${Math.max(1, 2 * u)}px solid ${colorOf(theme, 'line')}`,
    fontSize: size('label'),
    fontWeight: type.roles.label.w,
    gap: 10 * u,
  };
  const empty = (words: string) => (
    <p className="lt-pinpop__empty" data-testid="pin-empty">
      {words}
    </p>
  );
  let body: ReactNode;
  if (popup.kind === 'quiz') body = empty('(Chưa có câu hỏi)');
  else if (popup.kind === 'map')
    body = c.view ? (
      <div className="lt-pinpop__map" data-testid="pin-map">
        <MapView
          handle={map}
          styleUrl={popup.mapUrl}
          view={c.view}
          marker={c.marker}
          markerColor={colorOf(theme, 'accent', 'primary')}
        />
      </div>
    ) : (
      empty('Icon chưa chọn vị trí.')
    );
  else if (!media && !text && !title && !audioSrc) body = empty('(Icon chưa có nội dung)');
  else
    body = (
      <>
        {media && (
          <div
            className={text ? 'lt-pinpop__media' : 'lt-pinpop__media is-alone'}
            data-testid="pin-media"
          >
            {image && <img src={image} alt={head} />}
            {clip && (
              <video
                ref={video}
                src={clip}
                controls
                playsInline
                controlsList="nofullscreen"
                onPlay={() => sound.current?.pause()}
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
            <button
              type="button"
              // Video YouTube có điều khiển riêng ở đáy: nút đưa lên góc trên.
              className={tube ? 'lt-btn lt-pinpop__full is-top' : 'lt-btn lt-pinpop__full'}
              data-testid="pin-media-full"
              onClick={() => onRun('mediaFull')}
              style={pill}
            >
              {popup.mediaFull ? 'Thu nhỏ' : 'Toàn màn hình'}
            </button>
          </div>
        )}
        {text && (
          <div
            className="lt-pinpop__text"
            data-testid="pin-text"
            style={{ fontSize: size('body') * zoom, lineHeight: type.roles.body.line }}
          >
            <RichText content={c.content!} theme={theme} />
          </div>
        )}
      </>
    );

  const rect = full ? { x: 0, y: 0, w: course.frame.w / u, h: course.frame.h / u } : BOX;
  return (
    <div
      className="lt-cuepop"
      role="dialog"
      aria-label={head || PIN_NAME[popup.kind]}
      data-testid="pin-popup"
      data-kind={popup.kind}
    >
      <div
        className="lt-float__dim"
        data-testid="pin-popup-dim"
        style={{ background: colorOf(theme, 'overlay'), opacity: 0.6 }}
        onClick={() => onRun('close')}
      />
      <div
        className={`lt-pinpop${popup.mediaFull ? ' is-media' : ''}${popup.mapFull ? ' is-map' : ''}`}
        data-testid="pin-popup-box"
        style={{
          left: rect.x * u,
          top: rect.y * u,
          width: rect.w * u,
          height: rect.h * u,
          borderRadius: full ? 0 : (theme.tokens.radius.card ?? 0) * u,
          background: colorOf(theme, 'paper'),
          color: colorOf(theme, 'ink'),
          fontFamily: fontFamily(theme.tokens.font.body),
        }}
      >
        <div
          className="lt-pinpop__head"
          style={{ minHeight: HEAD * u, padding: `${16 * u}px ${PAD * u}px`, gap: 14 * u }}
        >
          <h2
            data-testid="pin-title"
            style={{
              fontSize: size('h3') * zoom,
              fontWeight: type.roles.h3.w,
              lineHeight: type.roles.h3.line,
            }}
          >
            {head}
          </h2>
          {audioSrc && (
            <button
              type="button"
              className="lt-btn"
              data-testid="pin-listen"
              aria-pressed={playing}
              onClick={listen}
              style={pill}
            >
              <span style={{ width: 28 * u, height: 28 * u }}>
                <LectureIcon name={playing ? 'pause' : 'volume'} />
              </span>
              {playing ? 'Dừng' : 'Nghe'}
            </button>
          )}
          {popup.kind === 'map' && c.view && (
            <>
              <button
                type="button"
                className="lt-btn"
                data-testid="pin-map-home"
                onClick={() => map.current?.show(c.view!)}
                style={pill}
              >
                Về khung đã lưu
              </button>
              <button
                type="button"
                className="lt-btn"
                data-testid="pin-map-full"
                onClick={() => onRun('mapFull')}
                style={pill}
              >
                {popup.mapFull ? 'Thu nhỏ' : 'Toàn màn hình'}
              </button>
            </>
          )}
          <button
            ref={close}
            type="button"
            className="lt-btn"
            aria-label="Đóng"
            title="Đóng"
            data-testid="pin-popup-close"
            onClick={() => onRun('close')}
            style={{ ...pill, width: 56 * u, padding: 14 * u }}
          >
            <LectureIcon name="close" />
          </button>
        </div>
        <div
          className="lt-pinpop__body"
          style={{ padding: `0 ${PAD * u}px ${PAD * u}px`, gap: 24 * u }}
        >
          {body}
        </div>
      </div>
    </div>
  );
}
