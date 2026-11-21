// Mục "Chữ" ở Panel layer / Task (SPEC §7.5, mốc 10 đợt 17–18): mật độ chữ (tự động hoặc chọn tay), báo
// tràn, nút "Chuẩn hóa chữ".
import { DENSITIES, DENSITY_LABEL, isDocLayer, ownDensity, typeOf } from '../core/typeScale';
import type { Layer } from '../core/types';
import { useDensityInfo } from '../lecture/density';
import { setLayerDensity, type NormalizeScope } from './commands';
import { Row, Section } from '../ui/fields';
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
      {info?.over && (
        <p className="empty" data-testid="density-over-note">
          Chữ vẫn tràn ở mật độ Rất gọn: bớt chữ, chia Task hoặc nới khung.
        </p>
      )}
      <NormalizeButton scope={scope} />
    </Section>
  );
}
