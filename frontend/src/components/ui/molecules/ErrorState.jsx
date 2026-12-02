import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '../atoms/Button';
import { cn } from '../../../utils/cn';
import { getErrorMessage } from '../../../services/api/apiErrorHandler';

export function ErrorState({ error, title = 'Something went wrong', onRetry, className }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-rose-100 bg-rose-50/50 px-6 py-12 text-center',
        className,
      )}
      role="alert"
    >
      <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="font-display text-base font-semibold text-ink-900">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-ink-600">{getErrorMessage(error)}</p>
      {onRetry ? (
        <Button variant="secondary" size="sm" className="mt-5" onClick={onRetry} leftIcon={<RefreshCw className="h-4 w-4" />}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
