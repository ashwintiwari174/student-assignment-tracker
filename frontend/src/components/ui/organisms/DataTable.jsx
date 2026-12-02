import { useEffect, useState } from 'react';
import { Skeleton } from '../atoms/Skeleton';
import { EmptyState } from '../molecules/EmptyState';
import { Pagination } from './Pagination';
import { cn } from '../../../utils/cn';

export function DataTable({
  columns,
  rows = [],
  loading = false,
  empty,
  onRowClick,
  pageSize = 8,
  caption,
  className,
}) {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [rows.length]);

  const safeRows = Array.isArray(rows) ? rows : [];
  const totalPages = Math.max(1, Math.ceil(safeRows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visible = safeRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className={cn('table-shell', className)}>
      <div className="overflow-x-auto">
        <table className="min-w-[720px] w-full text-left text-sm">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/80">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    'whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wider text-ink-500',
                    column.className,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 5 }).map((_, rowIndex) => (
                  <tr key={`skeleton-${rowIndex}`} className="border-b border-slate-50">
                    {columns.map((column) => (
                      <td key={column.key} className="px-4 py-4">
                        <Skeleton className="h-4 w-3/4" />
                      </td>
                    ))}
                  </tr>
                ))
              : visible.map((row, rowIndex) => (
                  <tr
                    key={row.id ?? row.key ?? rowIndex}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    tabIndex={onRowClick ? 0 : undefined}
                    onKeyDown={
                      onRowClick
                        ? (event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              onRowClick(row);
                            }
                          }
                        : undefined
                    }
                    className={cn(
                      'border-b border-slate-50 transition last:border-0',
                      onRowClick && 'cursor-pointer hover:bg-brand-50/50 focus:bg-brand-50/50',
                    )}
                  >
                    {columns.map((column) => (
                      <td key={column.key} className={cn('px-4 py-3.5 align-middle text-ink-700', column.className)}>
                        {column.render ? column.render(row) : row[column.key]}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {!loading && safeRows.length === 0
        ? empty || <EmptyState title="Nothing here yet" description="Records will appear here once available." />
        : null}

      {!loading && safeRows.length > pageSize ? (
        <Pagination page={currentPage} totalPages={totalPages} totalItems={safeRows.length} onChange={setPage} />
      ) : null}
    </div>
  );
}
