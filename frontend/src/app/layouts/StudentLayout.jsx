import { DashboardLayout } from './DashboardLayout';
import { studentNav } from '../navigation';

export function StudentLayout() {
  return <DashboardLayout nav={studentNav} roleLabel="Student portal" />;
}
