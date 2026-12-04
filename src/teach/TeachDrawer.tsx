// Ngăn Quản lớp bên phải màn dạy (mốc 13a; SPEC §10.3; bản phác): bốn tab Điểm danh, Bài giảng, BTVN, Gamify
// (tab Live làm ở mốc 14, đang tắt). Mở bằng cái tai ở mép phải hoặc phím Q; đóng bằng nút X ở góc phải trên.
import { Version } from '../ui/Version';
import type { Entry } from '../app/TeachShell';
import { AttendTab } from './AttendTab';
import { GamifyTab } from './GamifyTab';
import { HomeworkTab } from './HomeworkTab';
import { LessonTab } from './LessonTab';
import { TIcon } from './TIcon';
import { useTeach, type Tab, type TeachModel } from './teachModel';
import type { useTeachRoster } from './useTeachRoster';

const TABS: [Tab | 'live', string][] = [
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
}) {
  useTeach(m);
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
            disabled={k === 'live'}
            title={k === 'live' ? 'Mở ở mốc 14' : undefined}
            data-testid={`tab-${k}`}
            onClick={() => {
              if (k === 'live') return;
              m.tab = k;
              m.emit();
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="tw-dbody">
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
