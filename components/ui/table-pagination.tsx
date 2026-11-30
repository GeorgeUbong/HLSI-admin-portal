"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export const TABLE_PAGE_SIZE = 13;

export function TablePagination({
  page,
  totalItems,
  onPageChange,
}: {
  page: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}) {
  if (totalItems <= TABLE_PAGE_SIZE) return null;

  const pageCount = Math.ceil(totalItems / TABLE_PAGE_SIZE);
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * TABLE_PAGE_SIZE + 1;
  const end = Math.min(currentPage * TABLE_PAGE_SIZE, totalItems);
  const pageNumbers: (number | "...")[] =
    pageCount <= 7
      ? Array.from({ length: pageCount }, (_, index) => index + 1)
      : currentPage <= 5
        ? [1, 2, 3, 4, 5, "...", pageCount]
        : currentPage >= pageCount - 4
          ? [1, "...", pageCount - 4, pageCount - 3, pageCount - 2, pageCount - 1, pageCount]
          : [1, "...", currentPage - 1, currentPage, currentPage + 1, "...", pageCount];

  return (
    <div className="flex flex-col gap-3 border-t border-border px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Showing {start}–{end} of {totalItems} results
      </p>
      <nav aria-label="Pagination" className="flex items-center justify-end gap-1">
        <button
          type="button"
          aria-label="Previous page"
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="flex size-8 items-center justify-center rounded-md text-foreground transition hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
        </button>
        {pageNumbers.map((pageNumber, index) =>
          pageNumber === "..." ? (
            <span
              key={`ellipsis-${index}`}
              aria-hidden="true"
              className="flex size-8 items-center justify-center text-sm text-muted-foreground"
            >
              …
            </span>
          ) : (
            <button
              key={pageNumber}
              type="button"
              aria-label={`Page ${pageNumber}`}
              aria-current={pageNumber === currentPage ? "page" : undefined}
              onClick={() => onPageChange(pageNumber)}
              className={`flex size-8 items-center justify-center rounded-md text-sm transition ${
                pageNumber === currentPage
                  ? "bg-foreground text-background"
                  : "text-foreground hover:bg-muted"
              }`}
            >
              {pageNumber}
            </button>
          ),
        )}
        <button
          type="button"
          aria-label="Next page"
          disabled={currentPage === pageCount}
          onClick={() => onPageChange(currentPage + 1)}
          className="flex size-8 items-center justify-center rounded-md text-foreground transition hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </button>
      </nav>
    </div>
  );
}
