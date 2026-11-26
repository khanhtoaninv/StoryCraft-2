// Trang "Giáo trình" (kế hoạch GT-21, GT-10): Học vụ, Admin có hai tab "Soạn giáo trình" và "Đang chạy" (gồm lời
// báo của Vận hành); người khác xem giáo trình.
import { useAccount } from './accountState';
import { Shell } from './AccountShell';
import { CurriculaTabs } from './curriculaTabs';
import { GiaoTrinh } from './GiaoTrinh';
import { isManagerMe } from './libActions';
import { RunningCurricula } from './RunningCurricula';

export function CurriculaPage({ running = false }: { running?: boolean }) {
  const account = useAccount();
  const manager = isManagerMe(account.status === 'in' ? account.me : null);
  if (running && manager)
    return (
      <Shell title="Giáo trình">
        <CurriculaTabs running />
        <RunningCurricula />
      </Shell>
    );
  return <GiaoTrinh />;
}
