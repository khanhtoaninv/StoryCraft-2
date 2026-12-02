// Bố cục màn sửa của tài nguyên (SPEC §11.8 "Vận hành: màn sửa"): giữa là khung, phải là panel chia thẻ theo phần;
// thu panel thì còn dải hẹp có nút mở lại. Dùng chung cho mọi loại đã chuyển.
import { useState, type ReactNode } from 'react';
import { IconButton } from '../ui/IconButton';
import { Tabs } from './OpsKit';
import './ops.css';

export function EditShell<T extends string>({
  testId,
  tabs,
  tab,
  onTab,
  panel,
  locked,
  openKey = 0,
  wide = false,
  children,
}: {
  /** Đổi giá trị thì panel đang thu mở lại. */
  openKey?: number;
  testId: string;
  /** Thứ tự: phần nội dung chính, các phần bổ trợ, Quiz sau cùng. */
  tabs: { id: T; label: string }[];
  tab: T;
  onTab: (id: T) => void;
  panel: ReactNode;
  /** Không được sửa (thẻ mở sau, đang rời màn): khóa mọi ô, nút của panel. */
  locked: boolean;
  /** Panel rộng 392 px (Reading: trục màn thao tác cùng chỗ với menu giữa thanh đầu). */
  wide?: boolean;
  /** Vùng giữa. */
  children: ReactNode;
}) {
  const [slim, setSlim] = useState(false);
  const [seen, setSeen] = useState(openKey);
  if (openKey !== seen) {
    setSeen(openKey);
    setSlim(false);
  }
  return (
    <div
      className={`rview${slim ? ' rview--slim' : ''}${wide ? ' rview--wide' : ''}`}
      data-testid={testId}
    >
      <div className="rview__stage">{children}</div>
      <aside className="rview__panel" aria-label="Sửa tài nguyên">
        {slim ? (
          <IconButton
            icon="chevronLeft"
            label="Mở panel"
            aria-expanded={false}
            data-testid="edit-panel"
            onClick={() => setSlim(false)}
          />
        ) : (
          <>
            <div className="rview__phead">
              <Tabs label="Phần của bài" value={tab} onChange={(v) => onTab(v as T)} items={tabs} />
              <IconButton
                icon="chevronRight"
                label="Thu gọn panel"
                aria-expanded
                data-testid="edit-panel"
                onClick={() => setSlim(true)}
              />
            </div>
            <fieldset className="edit-lock rview__body" disabled={locked} data-testid="edit-fields">
              {panel}
            </fieldset>
          </>
        )}
      </aside>
    </div>
  );
}
