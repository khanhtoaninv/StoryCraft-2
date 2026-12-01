// Dấu × mờ ở cuối ô chữ ngắn trên khung sửa (SPEC §11.8): xóa nhanh chữ trong ô, không hỏi, hoàn tác được.
export function ClearButton({ scale, onClear }: { scale: number; onClear: () => void }) {
  // Vùng bấm ít nhất 24 px trên màn dù khung thu nhỏ.
  const size = Math.max(48, 24 / (scale || 1));
  return (
    <button
      type="button"
      className="lt-btn lt-editclear"
      aria-label="Xóa chữ trong ô"
      title="Xóa chữ trong ô"
      style={{ width: size, height: size, fontSize: size * 0.7 }}
      // Giữ con trỏ trong ô.
      onPointerDown={(e) => e.preventDefault()}
      onClick={(e) => {
        e.stopPropagation();
        onClear();
        const field = e.currentTarget.parentElement?.querySelector<HTMLElement>('[data-field]');
        field?.focus();
      }}
    >
      ×
    </button>
  );
}
