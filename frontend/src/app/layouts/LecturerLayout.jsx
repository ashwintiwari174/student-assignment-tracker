import { DashboardLayout } from './DashboardLayout';
import { lecturerNav } from '../navigation';

export function LecturerLayout() {
  return <DashboardLayout nav={lecturerNav} roleLabel="Lecturer portal" />;
}
