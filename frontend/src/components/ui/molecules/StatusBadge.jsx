import { Badge } from '../atoms/Badge';
import { STATUS_LABELS, SUBMISSION_STATUS } from '../../../utils/constants';

const tones = {
  DRAFT: 'neutral',
  PUBLISHED: 'success',
  CLOSED: 'violet',
  SUBMITTED: 'info',
  LATE: 'warning',
  GRADED: 'violet',
  OVERDUE: 'danger',
  ACTIVE: 'success',
  INACTIVE: 'neutral',
};

export function StatusBadge({ status, className, dot = true }) {
  const key = String(status || '').toUpperCase();
  return (
    <Badge tone={tones[key] || 'neutral'} dot={dot} className={className}>
      {STATUS_LABELS[key] || status || 'Unknown'}
    </Badge>
  );
}

export { SUBMISSION_STATUS };
