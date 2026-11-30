// Màn sửa một mục Map tour (SPEC §11.7 "Map tour: màn sửa"; bản phác `ban-phac/map-tour/`): trái là hàng công cụ,
// bản đồ trong khung 16:10, dòng gợi ý; phải là tên bài, dạng câu, Toàn cảnh, danh sách điểm và ô sửa điểm đang
// chọn. Mọi thay đổi nằm trong bản nháp của màn sửa.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { TYPE_NAME, type QuestionType, type SuggestLevel } from '../core/audioKit';
import { newId } from '../core/ids';
import {
  MAX_STOPS,
  STOP_NAME_MAX,
  stopQuiz,
  stopText,
  TILT,
  VIETNAM,
  type TourView,
} from '../core/mapTourKit';
import { readPlace, type MapPoint } from '../core/mapKit';
import type { LibApi, MapTourView } from '../core/serverLib';
import type { Theme } from '../core/types';
import { tourColors } from '../lecture/map/tourColors';
import { TourMap, type TourMapHandle } from '../lecture/map/TourMap';
import { DEFAULT_THEME } from '../lecture/theme';
import { Icon, type IconName } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import { toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { CardFields } from './CardFields';
import { mapStyleUrl } from './imageSources';
import { Badge } from './OpsKit';
import { OwnerQuiz, type GenChoice } from './OwnerQuiz';
import { ask, confirmType, useService } from './partsEdit';
import { systemTheme } from './systemTheme';
import {
  cardOfStop,
  changeStop,
  dropStop,
  moveStop,
  retype,
  type DraftTourQuestion,
  type TourDraft,
} from './tourDraft';
import './mapTourEdit.css';

type Busy = 'file' | 'audio' | 'quiz';
/** Bước xoay, nghiêng của mỗi lần bấm (độ). */
const TURN = 15;
const TIP = 10;
const TOOLS: { label: string; icon: IconName; bearing: number; pitch: number }[] = [
  { label: 'Xoay trái', icon: 'turnLeft', bearing: -TURN, pitch: 0 },
  { label: 'Xoay phải', icon: 'turnRight', bearing: TURN, pitch: 0 },
  { label: 'Nghiêng thêm', icon: 'up', bearing: 0, pitch: TIP },
  { label: 'Nghiêng bớt', icon: 'down', bearing: 0, pitch: -TIP },
];

export function MapTourEditor({
  lib,
  id,
  view,
  draft,
  setDraft,
  locked,
  title,
  foot,
}: {
  lib: LibApi;
  id: string;
  /** Bản đã lưu. */
  view: MapTourView;
  draft: TourDraft;
  setDraft: (f: (d: TourDraft) => TourDraft) => void;
  /** Đang lưu: khóa phần nhập. */
  locked: boolean;
  /** Ô tên bài của màn sửa. */
  title: ReactNode;
  /** Hàng nút chân màn. */
  foot: ReactNode;
}) {
  const account = useAccount();
  const user = account.status === 'in' ? account.me.user.id : '';
  const service = useService<Busy>(user);
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME);
  /** undefined = đang đọc Cài đặt (chưa dựng bản đồ để khỏi dựng hai lần). */
  const [mapUrl, setMapUrl] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let stale = false;
    void systemTheme().then((t) => !stale && t && setTheme(t));
    void mapStyleUrl().then((u) => !stale && setMapUrl(u));
    return () => {
      stale = true;
    };
  }, []);
  const map = useRef<TourMapHandle>(null);
  const [ready, setReady] = useState(false);
  const [three, setThree] = useState(true);
  const [selected, setSelected] = useState<string | null>(draft.stops[0]?.id ?? null);
  const [placing, setPlacing] = useState(false);
  const [place, setPlace] = useState('');
  const [gen, setGen] = useState<GenChoice>({ count: 5, level: 'medium' as SuggestLevel });
  const dragged = useRef<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  // Mở bản đồ ở góc điểm đầu, Toàn cảnh, hay cả Việt Nam.
  const [initial] = useState<TourView>(() => draft.stops[0]?.view ?? draft.overview ?? VIETNAM);
  const at = draft.stops.findIndex((s) => s.id === selected);
  const stop = at >= 0 ? draft.stops[at] : (draft.stops[0] ?? null);
  const no = stop ? draft.stops.indexOf(stop) : -1;
  const live = ready && !locked;

  const fly = (v: TourView, duration = 1200) => map.current?.fly(v, { duration });
  const pickStop = (sid: string) => {
    setSelected(sid);
    setPlacing(false);
    const s = draft.stops.find((x) => x.id === sid);
    if (s) fly(s.view);
  };
  /** Góc đang thấy; đang tắt 3D thì giữ độ nghiêng `pitch`. */
  const seen = (pitch: number): TourView | null => {
    const v = map.current?.read();
    return v ? { ...v, pitch: three ? v.pitch : pitch } : null;
  };
  const add = () => {
    if (draft.stops.length >= MAX_STOPS) return toast(`Tối đa ${MAX_STOPS} điểm.`, 'error');
    const v = seen(TILT);
    if (!v) return;
    const made = newId('s');
    setDraft((d) => ({
      ...d,
      stops: [
        ...d.stops,
        { id: made, name: `Điểm ${d.stops.length + 1}`, pin: { lat: v.lat, lng: v.lng }, view: v },
      ],
    }));
    setSelected(made);
    toast('Đã thêm điểm, ghim đặt ở giữa khung.');
  };
  const setOverview = () => {
    const v = seen(draft.overview?.pitch ?? TILT);
    if (!v) return;
    setDraft((d) => ({ ...d, overview: v }));
    toast('Đã đặt Toàn cảnh.');
  };
  const update = () => {
    if (!stop) return;
    const v = seen(stop.view.pitch);
    if (!v) return;
    setDraft((d) => changeStop(d, stop.id, (s) => ({ ...s, view: v })));
    toast('Đã cập nhật góc nhìn (ghim giữ nguyên).');
  };
  const movePin = (point: MapPoint) => {
    if (!placing || !stop || locked) return;
    setPlacing(false);
    setDraft((d) => changeStop(d, stop.id, (s) => ({ ...s, pin: point })));
  };
  useEffect(() => {
    if (!placing) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPlacing(false);
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [placing]);
  const goPlace = () => {
    const p = readPlace(place);
    if (!p) return toast('Không đọc được tọa độ.', 'error');
    map.current?.go(p, p.zoom);
  };
  // Bật / tắt 3D: nhìn thẳng, hoặc về góc đã lưu của điểm đang chọn.
  const flipped = useRef(false);
  useEffect(() => {
    if (!flipped.current) return;
    const now = map.current?.read();
    if (!now) return;
    const back = stop?.view;
    map.current?.fly(
      { ...now, pitch: back?.pitch ?? TILT, bearing: back?.bearing ?? now.bearing },
      { duration: 600 },
    );
    // Chỉ chạy khi bấm nút 3D.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [three]);

  const remove = async () => {
    if (!stop) return;
    const n = stopQuiz(draft.quiz, stop.id).length;
    if (
      !(await ask(
        `Xóa điểm "${stop.name}"?`,
        `Nội dung thẻ, âm và ${n} câu quiz của điểm này sẽ bị xóa.`,
        'Xóa điểm',
      ))
    )
      return;
    const rest = draft.stops.filter((s) => s.id !== stop.id);
    setDraft((d) => dropStop(d, stop.id));
    setSelected(rest[Math.min(no, rest.length - 1)]?.id ?? null);
  };
  const setType = async (type: QuestionType) => {
    if (type === draft.qtype || !(await confirmType(draft.quiz, type))) return;
    setDraft((d) => retype(d, type));
  };
  const move = (from: number, to: number) => setDraft((d) => moveStop(d, from, to));

  const markers = draft.stops.map((s, i) => ({
    id: s.id,
    no: i + 1,
    name: s.name,
    pin: s.pin,
    quiz: stopQuiz(draft.quiz, s.id).length > 0,
    now: s.id === stop?.id,
  }));
  return (
    <div className="mte" data-testid="maptour-editor">
      <section className="img-edit__box mte__left">
        <div className="img-edit__tools mte__tools" role="toolbar" aria-label="Công cụ bản đồ">
          <button
            type="button"
            className="ui-btn ui-btn--soft"
            disabled={!live || draft.stops.length >= MAX_STOPS}
            title={draft.stops.length >= MAX_STOPS ? `Tối đa ${MAX_STOPS} điểm` : undefined}
            data-testid="tedit-add"
            onClick={add}
          >
            <Icon name="plus" />
            Thêm điểm
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!live}
            title="Lưu góc đang thấy làm Toàn cảnh"
            data-testid="tedit-set-overview"
            onClick={setOverview}
          >
            Đặt làm Toàn cảnh
          </button>
          <span className="aud-grow" />
          <input
            className="ui-input mte__place"
            aria-label="Tọa độ hoặc link"
            placeholder="Dán tọa độ hoặc link Google Maps"
            value={place}
            data-testid="tedit-place"
            onChange={(e) => setPlace(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && goPlace()}
          />
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!live}
            data-testid="tedit-go"
            onClick={goPlace}
          >
            Đi tới
          </button>
          {TOOLS.map((t) => (
            <IconButton
              key={t.label}
              icon={t.icon}
              label={t.label}
              disabled={!live || (t.pitch !== 0 && !three)}
              onClick={() => map.current?.turn(t.bearing, t.pitch)}
            />
          ))}
          <button
            type="button"
            className="ui-btn ui-btn--line img-choice"
            aria-pressed={three}
            disabled={!live}
            data-testid="tedit-3d"
            onClick={() => {
              flipped.current = true;
              setThree(!three);
            }}
          >
            3D
          </button>
        </div>
        <div className="mte__stage">
          <div className="mte__canvas" data-testid="tedit-canvas">
            {mapUrl !== undefined && (
              <TourMap
                handle={map}
                styleUrl={mapUrl}
                initial={initial}
                three={three}
                markers={markers}
                placing={placing}
                markerStyle={tourColors(theme) as CSSProperties}
                onReady={() => setReady(true)}
                onMarker={pickStop}
                onPick={movePin}
              />
            )}
            <span className="mte__centre" aria-hidden="true" />
          </div>
        </div>
        <p className="mte__hint acc-muted" data-testid="tedit-hint">
          {placing
            ? 'Bấm lên bản đồ để đặt ghim cho điểm đang chọn (Esc để bỏ).'
            : 'Khung viền xanh là đúng những gì hiện khi dạy. Kéo để dời · cuộn để phóng · giữ chuột phải rồi kéo để xoay, nghiêng.'}
        </p>
        <div className="mte__foot">{foot}</div>
      </section>
      <section className="img-edit__box img-edit__side mte__side">
        {title}
        <div className="ops-field">
          <span className="ops-field__label">Dạng câu quiz (cả bài)</span>
          <div className="acc-row" role="group" aria-label="Dạng câu quiz (cả bài)">
            {(Object.keys(TYPE_NAME) as QuestionType[]).map((k) => (
              <button
                key={k}
                type="button"
                className="ui-btn ui-btn--line img-choice"
                aria-pressed={draft.qtype === k}
                disabled={locked}
                data-testid={`tedit-type-${k}`}
                onClick={() => void setType(k)}
              >
                {TYPE_NAME[k]}
              </button>
            ))}
          </div>
        </div>
        <div className="mte__sec">
          <p className="acc-row">
            <span className="ops-field__label">Toàn cảnh</span>
            <span data-testid="tedit-overview-state">
              <Badge tone={draft.overview ? 'ok' : 'muted'}>
                {draft.overview ? 'Đã đặt' : 'Chưa đặt: dùng góc điểm 1'}
              </Badge>
            </span>
          </p>
          <p className="acc-row">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={!ready || !draft.overview}
              data-testid="tedit-see-overview"
              onClick={() => draft.overview && fly(draft.overview)}
            >
              Xem góc đã lưu
            </button>
          </p>
        </div>
        <div className="mte__sec">
          <p className="ops-field__label" data-testid="tedit-count">
            Điểm tham quan ({draft.stops.length}/{MAX_STOPS})
          </p>
          {draft.stops.length ? (
            <ol className="img-edit__list">
              {draft.stops.map((s, i) => {
                const n = stopQuiz(draft.quiz, s.id).length;
                return (
                  <li
                    key={s.id}
                    className="mte__item"
                    data-on={s.id === stop?.id ? '1' : undefined}
                    data-over={over === i ? '1' : undefined}
                    data-testid="tedit-stop"
                    draggable={!locked}
                    onDragStart={(e) => {
                      dragged.current = i;
                      e.dataTransfer.setData('text/plain', s.id);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragOver={(e) => {
                      if (dragged.current === null) return;
                      e.preventDefault();
                      setOver(i);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragged.current !== null) move(dragged.current, i);
                      dragged.current = null;
                      setOver(null);
                    }}
                    onDragEnd={() => {
                      dragged.current = null;
                      setOver(null);
                    }}
                  >
                    <span className="mte__grip" aria-hidden="true">
                      <Icon name="grip" />
                    </span>
                    <button
                      type="button"
                      className="mte__pick"
                      aria-pressed={s.id === stop?.id}
                      onClick={() => pickStop(s.id)}
                    >
                      <span className="mte__no">{i + 1}</span>
                      <span className="mte__name">{s.name || '(chưa đặt tên)'}</span>
                      {n > 0 && <Badge tone="muted">{n} câu</Badge>}
                    </button>
                    <span className="mte__moves">
                      <IconButton
                        icon="up"
                        label={`Đưa điểm ${i + 1} lên`}
                        disabled={locked || i === 0}
                        onClick={() => move(i, i - 1)}
                      />
                      <IconButton
                        icon="down"
                        label={`Đưa điểm ${i + 1} xuống`}
                        disabled={locked || i === draft.stops.length - 1}
                        onClick={() => move(i, i + 1)}
                      />
                    </span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="mte__empty acc-muted" data-testid="tedit-empty">
              Chưa có điểm. Tìm địa điểm, xoay bản đồ tới góc ưng ý rồi bấm "Thêm điểm".
            </p>
          )}
        </div>
        {stop && (
          <div className="mte__form" key={stop.id} data-testid="tedit-form">
            <div className="mte__sec">
              <p className="ops-field__label">Điểm {no + 1}</p>
              <label className="ops-field">
                <span className="ops-field__label">Tên điểm</span>
                <input
                  className="ui-input"
                  maxLength={STOP_NAME_MAX}
                  value={stop.name}
                  disabled={locked}
                  data-testid="tedit-name"
                  onChange={(e) => {
                    const name = e.target.value;
                    setDraft((d) => changeStop(d, stop.id, (s) => ({ ...s, name })));
                  }}
                />
              </label>
              <p className="acc-row">
                <button
                  type="button"
                  className="ui-btn ui-btn--soft"
                  disabled={!ready}
                  data-testid="tedit-see"
                  onClick={() => fly(stop.view)}
                >
                  Xem góc đã lưu
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  disabled={!live}
                  data-testid="tedit-update"
                  onClick={update}
                >
                  Cập nhật góc nhìn
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--line img-choice"
                  aria-pressed={placing}
                  disabled={!live}
                  data-testid="tedit-pin"
                  onClick={() => setPlacing(!placing)}
                >
                  Dời ghim
                </button>
              </p>
            </div>
            <div className="mte__sec">
              <p className="ops-field__label">Nội dung thẻ</p>
              <CardFields<Busy>
                lib={lib}
                itemId={id}
                owner={stop.id}
                tid="tedit"
                labels={['Tiêu đề', 'Nội dung']}
                noun="điểm"
                select
                info={cardOfStop(stop)}
                patch={(p) =>
                  setDraft((d) =>
                    changeStop(d, stop.id, (s) => ({ ...s, info: { ...cardOfStop(s), ...p } })),
                  )
                }
                theme={theme}
                ready={!!view.services?.ready}
                locked={locked}
                service={service}
              />
            </div>
            <div className="mte__sec">
              <p className="ops-field__label">Quiz của điểm</p>
              <OwnerQuiz<DraftTourQuestion, Busy>
                tid="tedit"
                quiz={draft.quiz}
                mine={(q) => q.stop === stop.id}
                own={(q) => ({ ...q, stop: stop.id })}
                // Điểm đã bị xóa trong lúc chờ thì bỏ kết quả.
                update={(f) =>
                  setDraft((d) =>
                    d.stops.some((s) => s.id === stop.id) ? { ...d, quiz: f(d.quiz) } : d,
                  )
                }
                type={draft.qtype}
                suggest={(v, signal) => lib.mapSuggest(id, { text: stopText(stop), ...v }, signal)}
                source={!!stopText(stop)}
                words={{
                  noun: 'điểm',
                  scope: 'cả bài',
                  empty: 'Điểm chưa có chữ (Tiêu đề, Nội dung)',
                  from: 'Từ chữ của điểm này.',
                }}
                ready={!!view.services?.ready}
                locked={locked}
                service={service}
                gen={gen}
                setGen={setGen}
              />
            </div>
            <p className="acc-row mte__sec">
              <button
                type="button"
                className="ui-btn ui-btn--danger-line"
                disabled={locked}
                data-testid="tedit-remove"
                onClick={() => void remove()}
              >
                <Icon name="trash" />
                Xóa điểm…
              </button>
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
