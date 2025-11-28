'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import Pagination from '@/components/Pagination';
import type { PaginationInfo } from '@/types/common';

/**
 * Props for the PaginationWrapper component.
 */
interface PaginationWrapperProps {
  pagination: PaginationInfo; // Pagination metadata (current page, total pages, etc.)
  basePath: string; // Base path for pagination (e.g., '/' or '/tickets')
  preserveParams?: boolean; // Whether to preserve existing query params when changing pages (default: false)
}

/**
 * Handler type for page change events.
 */
type HandlePageChange = (newPage: number) => void;

/**
 * Generic client component wrapper for the Pagination UI.
 * Handles page changes by updating the URL query and scrolling to top.
 * 
 * @param pagination - Pagination metadata
 * @param basePath - Base route path (e.g., '/' or '/tickets')
 * @param preserveParams - Whether to preserve existing query params (default: false)
 * 
 * @example
 * // For properties page (preserves no params)
 * <PaginationWrapper pagination={pagination} basePath="/" />
 * 
 * // For tickets page (preserves filter params)
 * <PaginationWrapper pagination={pagination} basePath="/tickets" preserveParams />
 */
export function PaginationWrapper({ 
  pagination, 
  basePath, 
  preserveParams = false 
}: PaginationWrapperProps): JSX.Element {
  const router = useRouter();
  const searchParams = useSearchParams();

  /**
   * Handler function passed to the Pagination component for page changes.
   * Navigates to the selected page, optionally preserving existing query parameters.
   * Scrolls to the top of the window after navigation.
   * 
   * @param newPage - The page number the user selected.
   */
  const handlePageChange: HandlePageChange = (newPage) => {
    // Use current params if preserving, else use empty.
    const params: URLSearchParams = preserveParams 
      ? new URLSearchParams(searchParams.toString())
      : new URLSearchParams();

    // Update 'page' parameter appropriately: remove if 1, else set to newPage.
    if (newPage === 1) {
      params.delete('page');
    } else {
      params.set('page', newPage.toString());
    }

    const queryString: string = params.toString();
    const url: string = queryString ? `${basePath}?${queryString}` : basePath;

    router.push(url);
    // Smoothly scroll to the top of the page on page change.
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Pagination
      currentPage={pagination.page}
      totalPages={pagination.totalPages}
      hasNext={pagination.hasNext}
      hasPrev={pagination.hasPrev}
      onPageChange={handlePageChange}
    />
  );
}

