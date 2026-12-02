import {
  BookOpenCheck,
  ClipboardList,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  Library,
  UserRound,
} from 'lucide-react';

export const studentNav = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/courses', label: 'My courses', icon: Library },
  { to: '/student/assignments', label: 'Assignments', icon: BookOpenCheck },
  { to: '/student/submissions', label: 'My submissions', icon: ClipboardList },
  { to: '/student/grades', label: 'My grades', icon: FileCheck2 },
  { to: '/student/profile', label: 'My profile', icon: UserRound },
];

export const lecturerNav = [
  { to: '/lecturer', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/lecturer/courses', label: 'Courses', icon: Library },
  { to: '/lecturer/assignments', label: 'Assignments', icon: BookOpenCheck },
  { to: '/lecturer/profile', label: 'My profile', icon: UserRound },
];

export const brandIcon = GraduationCap;
