'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Inbox, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import clsx from 'clsx';

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
  className?: string;
  align?: 'left' | 'center' | 'right';
  hideOnMobile?: boolean;
  sortable?: boolean;
  sortValue?: (row: T) => string | number | boolean;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  isLoading?: boolean;
  emptyMessage?: string;
  pageSize?: number;
  pageSizeOptions?: number[];
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  actions?: (row: T) => React.ReactNode;
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  isLoading = false,
  emptyMessage = 'No records found',
  pageSize = 7,
  pageSizeOptions = [7, 14, 21, 35],
  currentPage,
  totalPages,
  onPageChange,
  actions,
}: DataTableProps<T>) {
  const [internalPage, setInternalPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(pageSize);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Keep current page when data changes; activePage below clamps to effectiveTotalPages.

  // Handle column sort toggle
  const handleSort = (key: string, isSortable?: boolean) => {
    if (isSortable === false) return;
    if (sortKey === key) {
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else {
        setSortKey(null);
        setSortDirection('asc');
      }
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
  };

  // Sort data
  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    const colDef = columns.find((c) => c.key === sortKey);
    return [...data].sort((a, b) => {
      const valA = colDef?.sortValue ? colDef.sortValue(a) : (a as Record<string, unknown>)[sortKey];
      const valB = colDef?.sortValue ? colDef.sortValue(b) : (b as Record<string, unknown>)[sortKey];
      if (valA === valB) return 0;
      if (valA == null) return 1;
      if (valB == null) return -1;

      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDirection === 'asc' ? valA - valB : valB - valA;
      }

      if (typeof valA === 'boolean' && typeof valB === 'boolean') {
        return sortDirection === 'asc'
          ? valA === valB ? 0 : valA ? -1 : 1
          : valA === valB ? 0 : valA ? 1 : -1;
      }

      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      const cmp = strA.localeCompare(strB, undefined, { numeric: true });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [data, sortKey, sortDirection, columns]);

  if (isLoading) {
    return (
      <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-12 text-center">
        <div className="w-8 h-8 border-3 border-haven-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs text-haven-text-muted">Loading data records...</p>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-12 text-center space-y-2">
        <Inbox size={32} className="text-haven-text-muted/60 mx-auto" />
        <h4 className="text-sm font-semibold text-haven-primary">No Data Available</h4>
        <p className="text-xs text-haven-text-muted max-w-sm mx-auto">{emptyMessage}</p>
      </div>
    );
  }

  // Determine pagination parameters
  const isControlled = typeof onPageChange === 'function' && typeof totalPages === 'number';
  const effectiveTotalPages = isControlled
    ? totalPages || 1
    : Math.max(1, Math.ceil(sortedData.length / itemsPerPage));

  const rawPage = currentPage ?? internalPage;
  const activePage = Math.min(Math.max(1, rawPage), effectiveTotalPages);

  // Slice sorted data for display (7 items per page by default)
  const displayData = isControlled
    ? sortedData
    : sortedData.slice((activePage - 1) * itemsPerPage, activePage * itemsPerPage);

  const fromIndex = (activePage - 1) * itemsPerPage + 1;
  const toIndex = isControlled
    ? sortedData.length
    : Math.min(activePage * itemsPerPage, sortedData.length);

  const handlePageSelect = (newPage: number) => {
    if (newPage < 1 || newPage > effectiveTotalPages) return;
    if (typeof onPageChange === 'function') {
      onPageChange(newPage);
    }
    if (currentPage === undefined) {
      setInternalPage(newPage);
    }
  };

  // Generate visible page numbers
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (effectiveTotalPages <= 5) {
      for (let i = 1; i <= effectiveTotalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (activePage > 3) pages.push('...');
      const start = Math.max(2, activePage - 1);
      const end = Math.min(effectiveTotalPages - 1, activePage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (activePage < effectiveTotalPages - 2) pages.push('...');
      pages.push(effectiveTotalPages);
    }
    return pages;
  };

  return (
    <div className="bg-haven-surface border border-haven-border rounded-haven-lg overflow-hidden shadow-haven-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-haven-muted/70 border-b border-haven-border text-haven-primary font-bold uppercase tracking-wider text-[10px]">
              {columns.map((col) => {
                const canSort = col.sortable !== false;
                const isSorted = sortKey === col.key;
                return (
                  <th
                    key={col.key}
                    onClick={() => handleSort(col.key, col.sortable)}
                    className={clsx(
                      'py-3.5 px-4 select-none transition-haven',
                      canSort && 'cursor-pointer hover:bg-haven-muted/90',
                      col.align === 'center' && 'text-center',
                      col.align === 'right' && 'text-right',
                      col.hideOnMobile && 'hidden md:table-cell',
                      col.className
                    )}
                    title={canSort ? `Sort by ${col.header}` : undefined}
                  >
                    <div
                      className={clsx(
                        'flex items-center gap-1.5',
                        col.align === 'center' && 'justify-center',
                        col.align === 'right' && 'justify-end'
                      )}
                    >
                      <span>{col.header}</span>
                      {canSort && (
                        <span className="text-haven-text-muted shrink-0">
                          {isSorted ? (
                            sortDirection === 'asc' ? (
                              <ArrowUp size={12} className="text-haven-primary stroke-[2.5]" />
                            ) : (
                              <ArrowDown size={12} className="text-haven-primary stroke-[2.5]" />
                            )
                          ) : (
                            <ArrowUpDown size={11} className="opacity-30 hover:opacity-100 transition" />
                          )}
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
              {actions && <th className="py-3.5 px-4 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-haven-border/70">
            {displayData.map((row) => (
              <tr
                key={keyExtractor(row)}
                className="hover:bg-haven-bg/70 transition-haven"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={clsx(
                      'py-3.5 px-4 text-haven-text align-middle',
                      col.align === 'center' && 'text-center',
                      col.align === 'right' && 'text-right',
                      col.hideOnMobile && 'hidden md:table-cell',
                      col.className
                    )}
                  >
                    {col.render ? col.render(row) : (row as Record<string, unknown>)[col.key] as React.ReactNode}
                  </td>
                ))}
                {actions && (
                  <td className="py-3.5 px-4 text-right align-middle whitespace-nowrap">
                    {actions(row)}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="px-4 py-3 border-t border-haven-border bg-haven-muted/30 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-haven-text-muted">
        <div className="flex items-center gap-4">
          <span>
            Showing <strong className="text-haven-primary">{fromIndex}</strong>–<strong className="text-haven-primary">{toIndex}</strong> of <strong className="text-haven-primary">{sortedData.length}</strong> records
          </span>

          {!isControlled && (
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className="hidden sm:inline">Per page:</span>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setInternalPage(1);
                }}
                className="bg-haven-surface border border-haven-border rounded px-2 py-0.5 text-xs text-haven-primary cursor-pointer focus:outline-none"
              >
                {pageSizeOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {effectiveTotalPages > 1 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handlePageSelect(activePage - 1)}
              disabled={activePage <= 1}
              className="p-1.5 rounded-haven-md border border-haven-border hover:bg-haven-muted disabled:opacity-30 disabled:cursor-not-allowed transition-haven cursor-pointer"
              aria-label="Previous page"
              title="Previous page"
            >
              <ChevronLeft size={14} />
            </button>

            <div className="flex items-center gap-1">
              {getPageNumbers().map((p, idx) => {
                if (typeof p === 'string') {
                  return (
                    <span key={`ellipsis-${idx}`} className="px-1.5 text-haven-text-muted">
                      ...
                    </span>
                  );
                }

                const isActive = p === activePage;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handlePageSelect(p)}
                    className={clsx(
                      'min-w-[28px] h-7 px-2 rounded-haven-md text-xs font-semibold transition cursor-pointer',
                      isActive
                        ? 'bg-haven-primary text-white shadow-haven-sm'
                        : 'text-haven-text hover:bg-haven-muted border border-haven-border/60'
                    )}
                  >
                    {p}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handlePageSelect(activePage + 1)}
              disabled={activePage >= effectiveTotalPages}
              className="p-1.5 rounded-haven-md border border-haven-border hover:bg-haven-muted disabled:opacity-30 disabled:cursor-not-allowed transition-haven cursor-pointer"
              aria-label="Next page"
              title="Next page"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
