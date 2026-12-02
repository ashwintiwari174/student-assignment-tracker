import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthLayout } from './layouts/AuthLayout';
import { StudentLayout } from './layouts/StudentLayout';
import { LecturerLayout } from './layouts/LecturerLayout';
import { ProtectedRoute } from '../components/shared/ProtectedRoute';
import { GuestOnly } from '../components/shared/GuestOnly';
import { LoadingScreen } from '../components/shared/LoadingScreen';
import { NotFound } from '../components/shared/NotFound';
import { Forbidden } from '../components/shared/Forbidden';
import { useAuth } from '../hooks/useAuth';

// Route-level code splitting keeps the initial bundle small; the charts and
// heavy dashboard code only load for the area the user actually visits.
const LoginPage = lazy(() => import('../features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const StudentRegisterPage = lazy(() =>
  import('../features/auth/pages/StudentRegisterPage').then((m) => ({ default: m.StudentRegisterPage })),
);
const LecturerRegisterPage = lazy(() =>
  import('../features/auth/pages/LecturerRegisterPage').then((m) => ({ default: m.LecturerRegisterPage })),
);
const StudentDashboardPage = lazy(() =>
  import('../features/student-dashboard/pages/StudentDashboardPage').then((m) => ({
    default: m.StudentDashboardPage,
  })),
);
const LecturerDashboardPage = lazy(() =>
  import('../features/lecturer-dashboard/pages/LecturerDashboardPage').then((m) => ({
    default: m.LecturerDashboardPage,
  })),
);
const AssignmentListPage = lazy(() =>
  import('../features/assignments/pages/AssignmentListPage').then((m) => ({ default: m.AssignmentListPage })),
);
const AssignmentDetailsPage = lazy(() =>
  import('../features/assignments/pages/AssignmentDetailsPage').then((m) => ({
    default: m.AssignmentDetailsPage,
  })),
);
const CreateAssignmentPage = lazy(() =>
  import('../features/assignments/pages/CreateAssignmentPage').then((m) => ({ default: m.CreateAssignmentPage })),
);
const EditAssignmentPage = lazy(() =>
  import('../features/assignments/pages/EditAssignmentPage').then((m) => ({ default: m.EditAssignmentPage })),
);
const SubmitAssignmentPage = lazy(() =>
  import('../features/submissions/pages/SubmitAssignmentPage').then((m) => ({ default: m.SubmitAssignmentPage })),
);
const MySubmissionsPage = lazy(() =>
  import('../features/submissions/pages/MySubmissionsPage').then((m) => ({ default: m.MySubmissionsPage })),
);
const SubmissionDetailsPage = lazy(() =>
  import('../features/submissions/pages/SubmissionDetailsPage').then((m) => ({
    default: m.SubmissionDetailsPage,
  })),
);
const AssignmentSubmissionsPage = lazy(() =>
  import('../features/submissions/pages/AssignmentSubmissionsPage').then((m) => ({
    default: m.AssignmentSubmissionsPage,
  })),
);
const GradeSubmissionPage = lazy(() =>
  import('../features/grading/pages/GradeSubmissionPage').then((m) => ({ default: m.GradeSubmissionPage })),
);
const MyGradesPage = lazy(() =>
  import('../features/grading/pages/MyGradesPage').then((m) => ({ default: m.MyGradesPage })),
);
const ProfilePage = lazy(() =>
  import('../features/profile/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const CoursesPage = lazy(() =>
  import('../features/courses/pages/CoursesPage').then((m) => ({ default: m.CoursesPage })),
);
const MyCoursesPage = lazy(() =>
  import('../features/enrollments/pages/MyCoursesPage').then((m) => ({ default: m.MyCoursesPage })),
);

function RootRedirect() {
  const { session, initializing } = useAuth();
  if (initializing) return <LoadingScreen />;
  if (!session) return <Navigate to="/login" replace />;
  return <Navigate to={session.role === 'LECTURER' ? '/lecturer' : '/student'} replace />;
}

export function AppRoutes() {
  return (
    <Suspense fallback={<LoadingScreen message="Loading page…" />}>
      <Routes>
        <Route path="/" element={<RootRedirect />} />

        <Route element={<GuestOnly />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register/student" element={<StudentRegisterPage />} />
            <Route path="/register/lecturer" element={<LecturerRegisterPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute role="STUDENT" />}>
          <Route path="/student" element={<StudentLayout />}>
            <Route index element={<StudentDashboardPage />} />
            <Route path="courses" element={<MyCoursesPage />} />
            <Route path="assignments" element={<AssignmentListPage mode="student" />} />
            <Route path="assignments/:assignmentId" element={<AssignmentDetailsPage mode="student" />} />
            <Route path="assignments/:assignmentId/submit" element={<SubmitAssignmentPage />} />
            <Route path="submissions" element={<MySubmissionsPage />} />
            <Route path="submissions/:submissionId" element={<SubmissionDetailsPage />} />
            <Route path="grades" element={<MyGradesPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute role="LECTURER" />}>
          <Route path="/lecturer" element={<LecturerLayout />}>
            <Route index element={<LecturerDashboardPage />} />
            <Route path="courses" element={<CoursesPage />} />
            <Route path="assignments" element={<AssignmentListPage mode="lecturer" />} />
            <Route path="assignments/new" element={<CreateAssignmentPage />} />
            <Route path="assignments/:assignmentId" element={<AssignmentDetailsPage mode="lecturer" />} />
            <Route path="assignments/:assignmentId/edit" element={<EditAssignmentPage />} />
            <Route path="assignments/:assignmentId/submissions" element={<AssignmentSubmissionsPage />} />
            <Route path="submissions/:submissionId/grade" element={<GradeSubmissionPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route path="/forbidden" element={<Forbidden />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}