// Hai tab của trang "Giáo trình" cho Học vụ, Admin (kế hoạch GT-21).
export function CurriculaTabs({ running }: { running: boolean }) {
  return (
    <div className="acc-chips" role="tablist" aria-label="Phần của trang Giáo trình">
      <a
        className="acc-tab"
        role="tab"
        aria-selected={!running}
        href="#/giao-trinh"
        data-testid="gt-part-edit"
      >
        Soạn giáo trình
      </a>
      <a
        className="acc-tab"
        role="tab"
        aria-selected={running}
        href="#/giao-trinh/dang-chay"
        data-testid="gt-part-running"
      >
        Đang chạy
      </a>
    </div>
  );
}
