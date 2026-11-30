// Ô sửa icon đang chọn (SPEC §11.7 "Ảnh: màn sửa"): Tên icon và nội dung theo loại. Thông tin: ảnh / video,
// Title, Content, âm. Quiz: câu nhập tay hoặc "AI Gen" từ chữ của mọi icon Thông tin. Map: xem trước, chọn vị trí.
// Mọi thao tác xóa đều hỏi (§8.8); app chỉ gọi dịch vụ khi người dùng bấm.
import { type SuggestLevel } from '../core/audioKit';
import { infoTexts, NAME_MAX, type ImagePin, type PinMap } from '../core/imageKit';
import type { LibApi } from '../core/serverLib';
import type { Theme } from '../core/types';
import { pinColors } from '../lecture/ImageStage';
import { MapView } from '../lecture/map/MapView';
import { CardFields } from './CardFields';
import type { DraftImageQuestion, ImageDraft } from './imageDraft';
import { OwnerQuiz } from './OwnerQuiz';
import type { useService } from './partsEdit';

export type ImageBusy = 'file' | 'audio' | 'quiz';

export interface PinFormProps {
  lib: LibApi;
  itemId: string;
  draft: ImageDraft;
  /** Đổi cả bản nháp (đọc bản mới nhất). */
  setDraft: (f: (d: ImageDraft) => ImageDraft) => void;
  pin: ImagePin;
  theme: Theme;
  mapUrl: string | null;
  /** Dịch vụ AI dùng được (Admin đã nhập khóa). */
  ready: boolean;
  locked: boolean;
  service: ReturnType<typeof useService<ImageBusy>>;
  /** Mở màn chọn vị trí. */
  onPickPlace: () => void;
  gen: { count: number; level: SuggestLevel };
  setGen: (g: { count: number; level: SuggestLevel }) => void;
}

/** Sửa một icon theo mã (kết quả về sau khi người dùng đã đổi chỗ khác). */
export const changePin = (d: ImageDraft, id: string, f: (p: ImagePin) => ImagePin): ImageDraft => ({
  ...d,
  pins: d.pins.map((p) => (p.id === id ? f(p) : p)),
});

export function ImagePinForm(props: PinFormProps) {
  const { pin, setDraft, locked } = props;
  return (
    <>
      <label className="ops-field">
        <span className="ops-field__label">Tên icon</span>
        <input
          className="ui-input"
          maxLength={NAME_MAX}
          value={pin.name}
          data-testid="image-pin-name"
          disabled={locked}
          onChange={(e) => {
            const name = e.target.value;
            setDraft((d) => changePin(d, pin.id, (p) => ({ ...p, name })));
          }}
        />
      </label>
      {pin.kind === 'info' && <InfoFields {...props} />}
      {pin.kind === 'quiz' && <QuizFields {...props} />}
      {pin.kind === 'map' && <MapFields {...props} />}
    </>
  );
}

function InfoFields({ lib, itemId, pin, setDraft, theme, ready, locked, service }: PinFormProps) {
  return (
    <CardFields
      lib={lib}
      itemId={itemId}
      owner={pin.id}
      tid="image"
      info={pin.info ?? { title: '', content: '' }}
      patch={(p) =>
        setDraft((d) =>
          changePin(d, pin.id, (x) => ({
            ...x,
            info: { ...(x.info ?? { title: '', content: '' }), ...p },
          })),
        )
      }
      theme={theme}
      ready={ready}
      locked={locked}
      service={service}
    />
  );
}

function QuizFields({
  lib,
  itemId,
  draft,
  pin,
  setDraft,
  ready,
  locked,
  service,
  gen,
  setGen,
}: PinFormProps) {
  const texts = infoTexts(draft);
  return (
    <OwnerQuiz<DraftImageQuestion, ImageBusy>
      tid="image"
      quiz={draft.quiz}
      mine={(q) => q.pin === pin.id}
      own={(q) => ({ ...q, pin: pin.id })}
      // Icon đã bị xóa trong lúc chờ thì bỏ kết quả.
      update={(f) =>
        setDraft((d) => (d.pins.some((p) => p.id === pin.id) ? { ...d, quiz: f(d.quiz) } : d))
      }
      type={draft.qtype}
      suggest={(v, signal) => lib.imageSuggest(itemId, { texts, ...v }, signal)}
      source={!!texts.length}
      words={{
        noun: 'icon',
        scope: 'mỗi ảnh',
        empty: 'Chưa có chữ ở icon Thông tin',
        from: 'Từ chữ của mọi icon Thông tin.',
      }}
      ready={ready}
      locked={locked}
      service={service}
      gen={gen}
      setGen={setGen}
    />
  );
}

function MapFields({ pin, theme, mapUrl, locked, onPickPlace }: PinFormProps) {
  const map: PinMap = pin.map ?? { view: null };
  return (
    <>
      <div className="ops-field">
        <span className="ops-field__label">Xem trước (đúng như khi dạy)</span>
        {map.view ? (
          <div className="img-minimap">
            <MapView
              key={JSON.stringify([map.view, map.country])}
              still
              styleUrl={mapUrl}
              view={map.view}
              marker={map.marker}
              country={map.country}
              markerColor={pinColors(theme).kinds.quiz.bg}
            />
          </div>
        ) : (
          <p className="acc-muted">Chưa chọn vị trí.</p>
        )}
        <span className="acc-muted">
          {map.marker ? `Ghim: ${map.marker.lat}, ${map.marker.lng}` : 'Không có ghim'}
        </span>
      </div>
      <p className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          disabled={locked}
          data-testid="image-place"
          onClick={onPickPlace}
        >
          {map.view ? 'Sửa vị trí, tầm nhìn' : 'Chọn vị trí'}
        </button>
      </p>
    </>
  );
}
