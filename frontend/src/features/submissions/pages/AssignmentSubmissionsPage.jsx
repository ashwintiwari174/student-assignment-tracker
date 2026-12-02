import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ClipboardList, Clock3, GraduationCap } from 'lucide-react';
import { PageHeader } from '../../../components/ui/organisms/PageHeader';
import { DataTable } from '../../../components/ui/organisms/DataTable';
import { SearchInput } from '../../../components/ui/molecules/SearchInput';
import { Button } from '../../../components/ui/atoms/Button';
import { StatusBadge } from '../../../components/ui/molecules/StatusBadge';
import { StatCard } from '../../../components/ui/molecules/StatCard';
import { ErrorState } from '../../../components/ui/molecules/ErrorState';
import { EmptyState } from '../../../components/ui/molecules/EmptyState';
import { useAssignment } from '../../assignments/hooks/useAssignments';
import { useAssignmentSubmissions } from '../hooks/useSubmissions';
import { useApiResource } from '../../../hooks/useApiResource';
import { gradingService } from '../../grading/services/gradingService';
import { studentService } from '../../students/services/studentService';
import { formatDateTime } from '../../../utils/dateUtils';
import { formatPercentage, formatScore } from '../../../utils/formatters';

export function AssignmentSubmissionsPage() {
  const { assignmentId } = useParams();
  const navigate = useNavigate();
  const assignmentState = useAssignment(assignmentId);
  const submissionsState = useAssignmentSubmissions(assignmentId);
  const studentsState = useApiResource(() => studentService.listStudents(), []);
  const [search, setSearch] = useState('');

  const submissions = submissionsState.data || [];
  const assignment = assignmentState.data;

  const studentMap = useMemo(() => {
    const map = new Map();
    (studentsState.data || []).forEach((student) => map.set(student.user_id, student));
    return map;
  }, [studentsState.data]);

  const gradeKey = submissions.map((item) => `${item.submission_id}:${item.status}`).join('|');

  const gradesState = useApiResource(
    async () => {
      const graded = submissions.filter((item) => item.status === 'GRADED');
      const results = await Promise.allSettled(
        graded.map((item) => gradingService.getGrade(item.submission_id)),
      );
      const map = {};
      results.forEach((result, index) => {
        if (result.status === 'fulfilled' && result.value) {
          map[graded[index].submission_id] = result.value;
        }
      });
      return map;
    },
    [gradeKey],
    { enabled: Boolean(assignmentId) },
  );

  const gradeMap = gradesState.data || {};
  const gradedCount = submissions.filter((item) => item.status === 'GRADED').length;
  const pendingCount = submissions.length - gradedCount;

  const rows = useMemo(() => {
    let list = submissions.map((submission) => ({
      ...submission,
      id: submission.submission_id,
      student: studentMap.get(submission.student_id),
      grade: gradeMap[submission.submission_id],
    }));
    if (search.trim()) {
      const term = search.trim().toLowerCase();
      list = list.filter(
        (row) =>
          row.student_id.toLowerCase().includes(term) ||
          (row.student?.name || '').toLowerCase().includes(term),
      );
    }
    return list.sort((a, b) => String(b.submission_date).localeCompare(String(a.submission_date)));
  }, [submissions, studentMap, gradeMap, search]);

  const columns = [
    {
      key: 'student',
      header: 'Student',
      render: (row) => (
        <div>
          <Link
            to={`/lecturer/submissions/${row.submission_id}/grade`}
            className="font-semibold text-ink-900 hover:text-brand-700"
          >
            {row.student?.name || row.student_id}
          </Link>
          <p className="mt-0.5 text-xs text-ink-500">{row.student_id}</p>
        </div>
      ),
    },
    { key: 'submission_date', header: 'Submitted', render: (row) => formatDateTime(row.submission_date) },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'grade',
      header: 'Grade',
      render: (row) =>
        row.grade ? (
          <span className="text-sm font-semibold text-ink-900">
            {formatScore(row.grade.score, assignment?.total_marks)}{' '}
            <span className="text-xs font-medium text-emerald-600">
              {formatPercentage(row.grade.percentage)}
            </span>
          </span>
        ) : (
          <span className="text-xs text-ink-400">Not graded</span>
        ),
    },
    {
      key: 'file',
      header: 'Work',
      render: (row) => (
        <a
          href={row.file_url}
          target="_blank"
          rel="noreferrer noopener"
          onClick={(event) => event.stopPropagation()}
          className="text-xs font-semibold text-brand-700 hover:underline"
        >
          Open link
        </a>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (row) => (
        <Button
          size="sm"
          variant={row.grade ? 'secondary' : 'primary'}
          onClick={(event) => {
            event.stopPropagation();
            navigate(`/lecturer/submissions/${row.submission_id}/grade`);
          }}
        >
          {row.grade ? 'View grade' : 'Grade'}
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow={`${assignment?.course_id || 'Course'} · ${assignment?.total_marks || '—'} marks`}
        title="Submissions"
        description={assignment?.title || 'Submissions for this assignment'}
        breadcrumbs={[
          { label: 'Lecturer', to: '/lecturer' },
          { label: 'Assignments', to: '/lecturer/assignments' },
          { label: assignment?.title || 'Assignment', to: `/lecturer/assignments/${assignmentId}` },
          { label: 'Submissions' },
        ]}
        actions={
          <Button
            variant="secondary"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate(`/lecturer/assignments/${assignmentId}`)}
          >
            Assignment
          </Button>
        }
      />

      {assignmentState.error || submissionsState.error ? (
        <ErrorState
          error={assignmentState.error || submissionsState.error}
          onRetry={() => {
            assignmentState.refetch();
            submissionsState.refetch();
          }}
        />
      ) : (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <StatCard label="Total submissions" value={submissionsState.loading ? '…' : submissions.length} icon={ClipboardList} tone="brand" />
            <StatCard label="Graded" value={submissionsState.loading ? '…' : gradedCount} icon={GraduationCap} tone="success" />
            <StatCard label="Pending grading" value={submissionsState.loading ? '…' : pendingCount} icon={Clock3} tone="warning" />
          </div>

          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="w-full sm:max-w-sm">
              <SearchInput
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by student name or ID"
              />
            </div>
            <Button variant="secondary" className="sm:ml-auto" onClick={() => { submissionsState.refetch(); gradesState.refetch(); studentsState.refetch(); }}>
              Refresh
            </Button>
          </div>

          <DataTable
            columns={columns}
            rows={rows}
            loading={submissionsState.loading}
            onRowClick={(row) => navigate(`/lecturer/submissions/${row.submission_id}/grade`)}
            empty={
              <EmptyState
                title="No submissions yet"
                description="Students have not submitted work for this assignment."
              />
            }
          />

          {studentsState.error ? (
            <p className="mt-3 text-xs text-amber-700">
              Student names could not be loaded; IDs are shown instead.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
