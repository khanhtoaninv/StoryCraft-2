// Ngăn Quản lớp bên phải màn dạy (mốc 13a; SPEC §10.3; bản phác): năm tab Điểm danh, Bài giảng, BTVN, Gamify, Live
// (0.13.9: Live chọn Live Course / Live Quiz, cấp mã + QR; mờ khi buổi chưa có bài, ngoài khung giờ hoặc đã chốt).
// Điểm danh và Gamify cùng dữ liệu với phần Điểm danh / Gamify trong Hoạt động của Trang buổi. Buổi đã chốt thì
// chỉ đọc, có nút Mở buổi. Mở bằng cái tai ở mép phải hoặc phím Q; đóng bằng nút X ở góc phải trên.
import { api } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { Version } from '../ui/Version';
import type { JourneySession } from '../app/journeyTypes';
import { liveBlockNow, SessionLive } from '../app/SessionLive';
import type { Entry } from '../app/TeachShell';
import { AttendTab } from './AttendTab';
import { GamifyTab } from './GamifyTab';
import { HomeworkTab } from './HomeworkTab';
import { LessonTab } from './LessonTab';
import { TIcon } from './TIcon';
import { useTeach, type Tab, type TeachModel } from './teachModel';
import type { useTeachRoster } from './useTeachRoster';

const TABS: [Tab, string][] = [
  ['att', 'Điểm danh'],
  ['les', 'Bài giảng'],
  ['hw', 'BTVN'],
  ['gam', 'Gamify'],
  ['live', 'Live'],
];
const FOOT: Partial<Record<Tab, string>> = {
  att: 'Bấm avatar: có mặt, bấm nữa: muộn, bấm nữa: chưa đến. Hệ thống tự lưu kết quả cuối; bổ sung sau ở Trang buổi.',
  hw: 'Mỗi bài giao một thẻ thống kê. Số tròn là số tài nguyên của em, bấm để xem điểm. Chấm bài làm ở mốc 13b.',
};

export function TeachDrawer({
  m,
  base,
  list,
  cur,
  onPick,
  onChange,
  roster,
  joined,
  trial,
  session,
}: {
  m: TeachModel;
  base: string;
  list: Entry[];
  cur: number;
  onPick: (i: number) => void;
  onChange: () => void;
  roster: ReturnType<typeof useTeachRoster>;
  joined: number;
  /** Dạy thử: chỉ tab Bài giảng và Gamify, không có học sinh. */
  trial?: boolean;
  /** Buổi đang dạy (không có khi dạy thử): để bật Live và khóa khi đã chốt. */
  session?: JourneySession | null;
}) {
  useTeach(m);
  const closed = !!session?.closedAt;
  const noLive = session ? liveBlockNow(session, true) : 'Dạy thử không có Live.';
  const reopen = async () => {
    const ok = await confirmDialog({
      title: 'Mở buổi để sửa?',
      body: 'Dấu Xong của buổi mất ngay; sửa xong bấm Chốt buổi lại ở Trang buổi.',
      confirmLabel: 'Mở buổi',
    });
    if (!ok.ok) return;
    const r = await api('PUT', `${base}/summary`, { close: false });
    if (!r.ok) return toast(r.message, 'error');
    onChange();
  };
  const { stu, works } = roster;
  const foot =
    m.tab === 'gam'
      ? m.mode === 'wheel'
        ? 'Vòng quay không tính điểm.'
        : 'Điểm theo buổi, không sang buổi sau. Âm lấy từ WebAudio; kho âm và hình do Admin quản lý làm sau.'
      : FOOT[m.tab];
  return (
    <aside
      className={`tw-drawer${m.drawer ? '' : ' tw-drawer--off'}`}
      aria-label="Quản lớp"
      data-testid="teach-drawer"
      aria-hidden={!m.drawer}
    >
      <div className="tw-dh">
        <b>Quản lớp</b>
        <Version />
        {!trial && (
          <span className="tw-mu tw-dh__j" data-testid="bar-joined">
            Đã vào {joined}
          </span>
        )}
        <button
          type="button"
          className="tw-dx"
          title="Đóng Quản lớp (Q)"
          aria-label="Đóng Quản lớp"
          onClick={() => m.toggleDrawer()}
        >
          <TIcon name="x" />
        </button>
      </div>
      <div className="tw-tabs" role="tablist">
        {TABS.filter(([k]) => !trial || k === 'les' || k === 'gam').map(([k, t]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={m.tab === k}
            disabled={k === 'live' && !!noLive}
            title={k === 'live' && noLive ? noLive : undefined}
            data-testid={`tab-${k}`}
            onClick={() => {
              m.tab = k;
              m.emit();
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {closed && (
        <div className="tw-lock" data-testid="drawer-locked">
          <span>Buổi đã chốt (Xong): chỉ đọc.</span>
          <button
            type="button"
            className="tw-btn tw-btn--sm"
            data-testid="drawer-reopen"
            onClick={() => void reopen()}
          >
            Mở buổi
          </button>
        </div>
      )}
      <div className={`tw-dbody${closed && m.tab !== 'live' ? ' tw-dbody--locked' : ''}`}>
        {m.tab === 'live' && session && (
          <SessionLive base={base} s={session} canTeach onChange={onChange} />
        )}
        {m.tab === 'att' && <AttendTab m={m} stu={stu} setAtt={roster.setAtt} />}
        {m.tab === 'les' && (
          <LessonTab
            m={m}
            base={base}
            list={list}
            cur={cur}
            onPick={onPick}
            onChange={onChange}
            stu={stu}
            works={works}
            trial={trial}
          />
        )}
        {m.tab === 'hw' && (
          <HomeworkTab
            m={m}
            stu={stu}
            works={works}
            homework={roster.homework}
            setHwScore={roster.setHwScore}
            setHwState={roster.setHwState}
          />
        )}
        {m.tab === 'gam' && <GamifyTab m={m} stu={stu} />}
      </div>
      {foot && <div className="tw-dfoot">{foot}</div>}
    </aside>
  );
}
