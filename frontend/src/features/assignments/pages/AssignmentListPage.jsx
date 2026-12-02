import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Filter, Plus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '../../../components/ui/organisms/PageHeader';
import { DataTable } from '../../../components/ui/organisms/DataTable';
import { SearchInput } from '../../../components/ui/molecules/SearchInput';
import { Button } from '../../../components/ui/atoms/Button';
import { Select } from '../../../components/ui/atoms/Select';
import { AssignmentCard } from '../components/AssignmentCard';
import { StatusBadge } from '../../../components/ui/molecules/StatusBadge';
import { DeadlineChip } from '../../../components/ui/molecules/DeadlineChip';
import { ErrorState } from '../../../components/ui/molecules/ErrorState';
import { EmptyState } from '../../../components/ui/molecules/EmptyState';
import { Skeleton } from '../../../components/ui/atoms/Skeleton';
import { ConfirmDialog } from '../../../components/ui/molecules/ConfirmDialog';
import { useAssignments } from '../hooks/useAssignments';
import { useAssignmentActions } from '../hooks/useAssignmentActions';
import { useStudentSubmissions } from '../../submissions/hooks/useSubmissions';
import { useApiResource } from '../../../hooks/useApiResource';
import { enrollmentService } from '../../enrollments/services/enrollmentService';
import { useAuth } from '../../../hooks/useAuth';
import { isOverdue } from '../../../utils/dateUtils';
import { ASSIGNMENT_STATUS } from '../../../utils/constants';

function CardGridSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="mt-4 h-5 w-4/5" />
          <Skeleton className="mt-2 h-4 w-full" />
          <Skeleton className="mt-4 h-4 w-2/3" />
        </div>
      ))}
    </div>
  );
}

export function AssignmentListPage({ mode = 'student' }) {
  const { session } = useAuth();
  const navigate = useNavigate();
  const isLecturer = mode === 'lecturer';
  const { data, loading, error, refetch } = useAssignments(
    isLecturer ? { lecturerId: session?.user_id } : {},
  );
  const studentSubmissions = useStudentSubmissions(isLecturer ? null : session?.user_id);
  const studentEnrollments = useApiResource(
    () => enrollmentService.listForStudent(session?.user_id),
    [session?.user_id],
    { enabled: !isLecturer && Boolean(session?.user_id) },
  );
  const enrolledCourseIds = useMemo(
    () =>
      new Set(
        (studentEnrollments.data || [])
          .filter((item) => item.status === 'ACTIVE')
          .map((item) => item.course_id),
      ),
    [studentEnrollments.data],
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(isLecturer ? 'ALL' : 'PUBLISHED');
  const [confirm, setConfirm] = useState(null);
  const { busy, publish, close, remove } = useAssignmentActions();

  const submittedIds = useMemo(
    () => new Set((studentSubmissions.data || []).map((item) => item.assignment_id)),
    [studentSubmissions.data],
  );

  const items = useMemo(() => {
    let list = Array.isArray(data) ? data : [];
    if (!isLecturer) {
      list = list.filter(
        (item) =>
          item.status === ASSIGNMENT_STATUS.PUBLISHED &&
          enrolledCourseIds.has(item.course_id),
      );
    }
    if (statusFilter !== 'ALL') list = list.filter((item) => item.status === statusFilter);
    if (search.trim()) {
      const term = search.trim().toLowerCase();
      list = list.filter(
        (item) =>
          item.title.toLowerCase().includes(term) ||
          item.course_id.toLowerCase().includes(term) ||
          (item.description || '').toLowerCase().includes(term),
      );
    }
    return [...list].sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)));
  }, [data, isLecturer, search, statusFilter, enrolledCourseIds]);

  const handleConfirm = async () => {
    if (!confirm) return;
    const { assignment, action } = confirm;
    try {
      if (action === 'publish') {
        await publish(assignment.assignment_id, session.user_id);
        toast.success('Assignment published.');
      } else if (action === 'close') {
        await close(assignment.assignment_id, session.user_id);
        toast.success('Assignment closed.');
      } else if (action === 'delete') {
        await remove(assignment.assignment_id, session.user_id);
        toast.success('Draft assignment deleted.');
      }
      setConfirm(null);
      refetch();
    } catch (requestError) {
      toast.error(requestError?.message || 'Action failed.');
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Assignment',
      render: (row) => (
        <div className="min-w-0">
          <Link
            to={`/lecturer/assignments/${row.assignment_id}`}
            className="font-semibold text-ink-900 hover:text-brand-700"
          >
            {row.title}
          </Link>
          <p className="mt-0.5 text-xs text-ink-500">{row.course_id}</p>
        </div>
      ),
    },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    { key: 'due_date', header: 'Due date', render: (row) => <DeadlineChip dueDate={row.due_date} /> },
    { key: 'total_marks', header: 'Marks', render: (row) => <span className="tabular-nums">{row.total_marks}</span> },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          {row.status === 'DRAFT' ? (
            <Button
              size="sm"
              variant="outline"
              onClick={(event) => {
                event.stopPropagation();
                setConfirm({ assignment: row, action: 'publish' });
              }}
            >
              Publish
            </Button>
          ) : null}
          {row.status === 'PUBLISHED' ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={(event) => {
                event.stopPropagation();
                setConfirm({ assignment: row, action: 'close' });
              }}
            >
              Close
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            onClick={(event) => {
              event.stopPropagation();
              navigate(`/lecturer/assignments/${row.assignment_id}/submissions`);
            }}
          >
            Submissions
          </Button>
          {row.status === 'DRAFT' ? (
            <Button
              size="sm"
              variant="ghost"
              className="text-rose-600 hover:bg-rose-50"
              onClick={(event) => {
                event.stopPropagation();
                setConfirm({ assignment: row, action: 'delete' });
              }}
            >
              Delete
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  const confirmCopy = {
    publish: {
      title: 'Publish this assignment?',
      description: 'Students will be able to see it and submit work immediately.',
      confirmLabel: 'Publish',
      variant: 'primary',
    },
    close: {
      title: 'Close this assignment?',
      description: 'No further submissions will be accepted. This cannot be undone via the UI.',
      confirmLabel: 'Close assignment',
      variant: 'danger',
    },
    delete: {
      title: 'Delete this draft?',
      description: 'This permanently removes the draft assignment from the API.',
      confirmLabel: 'Delete draft',
      variant: 'danger',
    },
  }[confirm?.action];

  return (
    <div>
      <PageHeader
        eyebrow={isLecturer ? 'Teaching workspace' : 'Student workspace'}
        title={isLecturer ? 'Manage assignments' : 'Browse assignments'}
        description={
          isLecturer
            ? 'Create drafts, publish work, monitor submissions, and close assignments.'
            : 'Published assignments for the courses you are actively enrolled in.'
        }
        breadcrumbs={[
          { label: isLecturer ? 'Lecturer' : 'Student', to: isLecturer ? '/lecturer' : '/student' },
          { label: 'Assignments' },
        ]}
        actions={
          isLecturer ? (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/lecturer/assignments/new')}>
              New assignment
            </Button>
          ) : (
            <Button variant="secondary" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={refetch}>
              Refresh
            </Button>
          )
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="w-full sm:max-w-sm">
          <SearchInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by title, course, or description"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-ink-400" aria-hidden="true" />
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="w-auto"
          >
            {isLecturer ? <option value="ALL">All statuses</option> : null}
            <option value="PUBLISHED">Published</option>
            {isLecturer ? <option value="DRAFT">Draft</option> : null}
            {isLecturer ? <option value="CLOSED">Closed</option> : null}
          </Select>
        </div>
        <p className="text-xs text-ink-500 sm:ml-auto">{items.length} assignment{items.length === 1 ? '' : 's'}</p>
      </div>

      {error ? (
        <ErrorState error={error} onRetry={refetch} title="Assignments could not be loaded" />
      ) : isLecturer ? (
        <DataTable
          columns={columns}
          rows={items.map((item) => ({ ...item, id: item.assignment_id }))}
          loading={loading}
          empty={
            <EmptyState
              title="No assignments yet"
              description="Create your first draft assignment to get started."
              action={
                <Button onClick={() => navigate('/lecturer/assignments/new')} leftIcon={<Plus className="h-4 w-4" />}>
                  Create assignment
                </Button>
              }
            />
          }
        />
      ) : loading ? (
        <CardGridSkeleton />
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No published assignments"
            description={
              search || statusFilter !== 'PUBLISHED'
                ? 'No assignments match the current filters.'
                : 'Your lecturers have not published any assignments yet.'
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((assignment) => (
            <AssignmentCard
              key={assignment.assignment_id}
              assignment={assignment}
              submitted={submittedIds.has(assignment.assignment_id)}
              to={`/student/assignments/${assignment.assignment_id}`}
            />
          ))}
        </div>
      )}

      {!isLecturer && items.some((item) => isOverdue(item.due_date) && !submittedIds.has(item.assignment_id)) ? (
        <p className="mt-5 rounded-xl border border-amber-100 bg-amber-50/70 px-4 py-3 text-xs text-amber-800">
          Some visible assignments are past their due date. The API only accepts submissions for
          PUBLISHED assignments, so late work may still be accepted — check the assignment page.
        </p>
      ) : null}

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={handleConfirm}
        isLoading={busy}
        {...(confirmCopy || {})}
      />

      {confirm ? (
        <p className="sr-only">Confirming {confirm.action} for {confirm.assignment.title}</p>
      ) : null}
    </div>
  );
}
