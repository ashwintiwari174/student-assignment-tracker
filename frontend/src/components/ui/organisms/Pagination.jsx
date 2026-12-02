import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../atoms/Button';

export function Pagination({ page, totalPages, totalItems, onChange }) {
  if (totalItems === 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
      <p className="text-xs text-ink-500">
        Page <span className="font-semibold text-ink-700">{page}</span> of{' '}
        <span className="font-semibold text-ink-700">{totalPages}</span>
        <span className="mx-1.5 text-ink-300">·</span>
        {totalItems} item{totalItems === 1 ? '' : 's'}
      </p>
      <div className="flex gap-1.5">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
