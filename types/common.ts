/**
 * Pagination metadata used across different pages.
 */
export interface PaginationInfo {
  page: number; // Current page (1-indexed)
  limit: number; // Items per page
  total: number; // Total number of items across all pages
  totalPages: number; // Number of available pages
  hasNext: boolean; // True if there's a next page
  hasPrev: boolean; // True if there's a previous page
}

