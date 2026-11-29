import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CustomSelect } from './CustomSelect';

interface TablePaginationProps {
  page: number;
  totalPages: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  pageSizeOptions?: number[];
}

export function TablePagination({
  page,
  totalPages,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 20],
}: TablePaginationProps) {
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <div className="mt-5 flex flex-col gap-3 border-t border-slate-200/70 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2.5 tabular-nums">
        <span>
          共 <span className="font-mono font-semibold text-slate-800">{totalItems}</span> 条记录
        </span>
        <span className="text-slate-300" aria-hidden="true">
          ·
        </span>
        <span>
          第 <span className="font-mono font-medium text-slate-700">{page}</span> / {totalPages} 页
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label="表格分页导航" className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="上一页"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/90 bg-white text-slate-600 transition-colors hover:border-[#2563EB] hover:text-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          {pages.map((p) => {
            const active = p === page;
            return (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                aria-current={active ? 'page' : undefined}
                aria-label={`第 ${p} 页`}
                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 font-mono text-xs font-medium tabular-nums transition-colors ${
                  active
                    ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {p}
              </button>
            );
          })}

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="下一页"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/90 bg-white text-slate-600 transition-colors hover:border-[#2563EB] hover:text-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>

        <CustomSelect
          value={pageSize}
          onChange={(nextSize) => onPageSizeChange(nextSize)}
          ariaLabel="每页显示条数"
          size="sm"
          align="right"
          options={pageSizeOptions.map((opt) => ({
            value: opt,
            label: `${opt} 条/页`,
          }))}
        />
      </div>
    </div>
  );
}
