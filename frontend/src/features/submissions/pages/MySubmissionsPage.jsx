import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '../../../components/ui/organisms/PageHeader';
import { DataTable } from '../../../components/ui/organisms/DataTable';
import { SearchInput } from '../../../components/ui/molecules/SearchInput';
import { Select } from '../../../components/ui/atoms/Select';
import { Button } from '../../../components/ui/atoms/Button';
import { StatusBadge } from '../../../components/ui/molecules/StatusBadge';
import { ErrorState } from '../../../components/ui/molecules/ErrorState';
import { EmptyState } from '../../../components/ui/molecules/EmptyState';
import { useStudentSubmissions } from '../hooks/useSubmissions';
import { useAssignments } from '../../assignments/hooks/useAssignments';
import { useAuth } from '../../../hooks/useAuth';
import { formatDateTime, isOverdue } from '../../../utils/dateUtils';
import { Badge } from '../../../components/ui/atoms/Badge';

export function MySubmissionsPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, refetch } = useStudentSubmissions(session?.user_id);
  const assignmentsState = useAssignments();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');

  const assignmentMap = useMemo(() => {
    const map = new Map();
    (assignmentsState.data || []).forEach((assignment) => map.set(assignment.assignment_id, assignment));
    return map;
  }, [assignmentsState.data]);

  const rows = useMemo(() => {
    let list = (data || []).map((submission) => ({
      ...submission,
      id: submission.submission_id,
      assignment: assignmentMap.get(submission.assignment_id),
    }));
    if (status !== 'ALL') list = list.filter((row) => row.status === status);
    if (search.trim()) {
      const term = search.trim().toLowerCase();
      list = list.filter(
        (row) =>
          (row.assignment?.title || '').toLowerCase().includes(term) ||
          row.assignment_id.toLowerCase().includes(term),
      );
    }
    return list.sort((a, b) => String(b.submission_date).localeCompare(String(a.submission_date)));
  }, [data, assignmentMap, status, search]);

  const columns = [
    {
      key: 'assignment',
      header: 'Assignment',
      render: (row) => (
        <div>
          <Link to={`/student/submissions/${row.submission_id}`} className="font-semibold text-ink-900 hover:text-brand-700">
            {row.assignment?.title || row.assignment_id}
          </Link>
          <p className="mt-0.5 text-xs text-ink-500">{row.assignment?.course_id || 'Course unavailable'}</p>
        </div>
      ),
    },
    { key: 'submission_date', header: 'Submitted', render: (row) => formatDateTime(row.submission_date) },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'late',
      header: 'Due',
      render: (row) =>
        row.assignment ? (
          isOverdue(row.assignment.due_date) ? (
            <Badge tone="warning" dot>Past due</Badge>
          ) : (
            <span className="text-xs text-ink-500">On time window</span>
          )
        ) : (
          '—'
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
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Student workspace"
        title="My submissions"
        description="Every submission you have made, including late and graded work."
        breadcrumbs={[{ label: 'Student', to: '/student' }, { label: 'Submissions' }]}
        actions={
          <Button variant="secondary" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={refetch}>
            Refresh
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="w-full sm:max-w-sm">
          <SearchInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search submissions"
          />
        </div>
        <Select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)} className="w-auto">
          <option value="ALL">All statuses</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="LATE">Late</option>
          <option value="GRADED">Graded</option>
        </Select>
        <p className="text-xs text-ink-500 sm:ml-auto">{rows.length} record{rows.length === 1 ? '' : 's'}</p>
      </div>

      {error ? (
        <ErrorState error={error} title="Submissions could not be loaded" onRetry={refetch} />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          onRowClick={(row) => navigate(`/student/submissions/${row.submission_id}`)}
          empty={
            <EmptyState
              title="No submissions yet"
              description="Once you submit an assignment it will appear here."
              action={
                <Link to="/student/assignments">
                  <Button>Browse assignments</Button>
                </Link>
              }
            />
          }
        />
      )}

      <p className="mt-4 text-xs text-ink-400">
        Note: the API returns one submission per assignment and does not support re-submission.
      </p>
    </div>
  );
}
