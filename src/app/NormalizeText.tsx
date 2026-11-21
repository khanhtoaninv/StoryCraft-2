// Nút "Chuẩn hóa chữ" (SPEC §8.5, mốc 10 đợt 18): ở Panel đối tượng, Panel Task / layer, Panel bài học.
import { normalizeText, type NormalizeScope } from './commands';

export function NormalizeButton({ scope }: { scope: NormalizeScope }) {
  return (
    <button
      type="button"
      className="ui-btn ui-btn--line pn-wide"
      data-testid="normalize-text"
      title="Gán vai trò chữ theo luật, đưa cỡ / đậm / khoảng dòng về thang của course (một bước hoàn tác)"
      onClick={() => void normalizeText(scope)}
    >
      Chuẩn hóa chữ
    </button>
  );
}
