interface ReviewPaginationProps {
  totalItems: number;
  currentPage: number;
  rowsPerPage: number;
  onPageChange: (page: number) => void;
  onRowsPerPageChange: (rowsPerPage: number) => void;
}

const ROWS_PER_PAGE_OPTIONS = [5, 10, 25, 50, 100];

export default function ReviewPagination({
  totalItems,
  currentPage,
  rowsPerPage,
  onPageChange,
  onRowsPerPageChange,
}: ReviewPaginationProps) {
  const pageCount = Math.max(1, Math.ceil(totalItems / rowsPerPage));
  const safeCurrentPage = Math.min(currentPage, pageCount);
  const rangeStart = totalItems === 0 ? 0 : (safeCurrentPage - 1) * rowsPerPage + 1;
  const rangeEnd = Math.min(safeCurrentPage * rowsPerPage, totalItems);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-3 py-3 text-sm font-[Urbanist]">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 whitespace-nowrap text-xs text-[#8FA0C2]">
          Rows per page
        </span>
        {ROWS_PER_PAGE_OPTIONS.map((size) => (
          <button
            key={size}
            type="button"
            onClick={() => onRowsPerPageChange(size)}
            aria-pressed={rowsPerPage === size}
            className={`h-10 min-w-9 rounded-lg px-2.5 text-sm transition ${
              rowsPerPage === size
                ? "bg-sky-600 font-semibold text-white shadow-sm"
                : "bg-[#F1F4F8] text-[#27364F] hover:bg-sky-50 hover:text-sky-700"
            }`}
          >
            {size}
          </button>
        ))}
        <span className="ml-1 whitespace-nowrap text-xs text-[#8FA0C2]">
          {rangeStart} to {rangeEnd} of {totalItems}
        </span>
      </div>

      <div className="flex items-center gap-1">
        {Array.from({ length: totalItems === 0 ? 0 : pageCount }, (_, index) => index + 1).map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            aria-current={page === safeCurrentPage ? "page" : undefined}
            className={`h-8 min-w-8 rounded-md px-2 text-sm ${
              page === safeCurrentPage
                ? "bg-sky-600 font-semibold text-white shadow-sm"
                : "text-[#27364F] hover:bg-sky-50 hover:text-sky-700"
            }`}
          >
            {page}
          </button>
        ))}
      </div>
    </div>
  );
}
