// Mục "Chữ" ở Panel layer / Task (SPEC §7.5, mốc 10 đợt 17–18): mật độ chữ (tự động hoặc chọn tay), báo
// tràn, nút "Chuẩn hóa chữ".
import { DENSITIES, DENSITY_LABEL, isDocLayer, ownDensity, typeOf } from '../core/typeScale';
import type { Layer } from '../core/types';
import { useDensityInfo } from '../lecture/density';
import { setLayerDensity, setLayerScroll, type NormalizeScope } from './commands';
import { CheckField, Row, Section } from '../ui/fields';
import { splitTask } from './taskOps';
import { fontSizeAdjustSupported } from '../lecture/xHeight';
import { useCtx } from './panelKit';
import { NormalizeButton } from './NormalizeText';

export function TypeSection({ layer }: { layer: Layer }) {
  const { theme } = useCtx();
  const info = useDensityInfo(layer.id);
  const scope: NormalizeScope =
    layer.kind === 'lesson'
      ? { kind: 'lesson', lessonId: layer.id }
      : { kind: 'layer', layerId: layer.id };
  if (!typeOf(theme))
    return (
      <Section title="Chữ">
        <p className="empty" data-testid="type-old-note">
          Course dùng cỡ chữ cũ (bậc S–XL). Chuẩn hóa chữ để dùng thang chữ theo vai trò.
        </p>
        <NormalizeButton scope={scope} />
      </Section>
    );
  const own = ownDensity(layer);
  const doc = isDocLayer(layer);
  const autoLabel = `Tự động${info?.auto && doc ? ` (${DENSITY_LABEL[info.d]})` : ''}`;
  return (
    <Section title="Chữ">
      {layer.kind !== 'lesson' && (
        <Row label="Mật độ">
          <select
            className="ui-input"
            aria-label="Mật độ chữ"
            data-testid="layer-density"
            value={own ?? ''}
            onChange={(e) =>
              setLayerDensity(layer.id, (e.target.value || null) as Layer['density'])
            }
          >
            <option value="">{doc ? autoLabel : 'Vừa (mặc định)'}</option>
            {DENSITIES.map((d) => (
              <option key={d} value={d}>
                {DENSITY_LABEL[d]}
              </option>
            ))}
          </select>
        </Row>
      )}
      {layer.kind !== 'lesson' && (
        <Row label="Khi dạy">
          <CheckField
            label="Cho cuộn khi dạy"
            text="Cho cuộn khi dạy"
            checked={!!layer.scroll}
            onChange={(v) => setLayerScroll(layer.id, v)}
          />
        </Row>
      )}
      {info?.over && (
        <>
          <p className="empty" data-testid="density-over-note">
            Chữ vẫn tràn ở mật độ Rất gọn: bớt chữ, chia Task, nới khung hoặc bật "Cho cuộn khi
            dạy".
          </p>
          {layer.kind === 'task' && (
            <button
              type="button"
              className="ui-btn ui-btn--line pn-wide"
              data-testid="split-task"
              onClick={() => splitTask(layer.id)}
            >
              Tách Task tại đây
            </button>
          )}
        </>
      )}
      {!fontSizeAdjustSupported() && (
        <p className="empty" data-testid="fsa-note">
          Trình duyệt này chưa cân chiều cao chữ giữa các font: chữ Nunito, Lexend có thể nhỏ hơn
          Inter. Dùng Chrome, Edge hoặc Safari mới.
        </p>
      )}
      <NormalizeButton scope={scope} />
    </Section>
  );
}
