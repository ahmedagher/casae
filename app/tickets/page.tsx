import Link from 'next/link';
import { TicketsFiltersClient } from '@/components/tickets/TicketsFiltersClient';
import { TicketStatsCards } from '@/components/tickets/TicketStatsCards';
import { TicketsList } from '@/components/tickets/TicketsList';
import { PaginationWrapper } from '@/components/PaginationWrapper';
import { getTicketsPage } from '@/lib/data/tickets';
import type { TicketFilters, TicketsPageResult, DateRange, TicketSortBy, SortOrder } from '@/types/tickets';

/**
 * Props for the Tickets page component.
 * searchParams reflects the parsed query string, e.g., for filters and pagination.
 */
interface TicketsPageProps {
  searchParams?: { [key: string]: string | string[] | undefined };
}

/**
 * Tickets page (dashboard) server component.
 * - Fetches data directly from the database
 * - Renders filters, statistics, ticket list, and pagination.
 */
export default async function TicketsPage({ searchParams }: TicketsPageProps): Promise<JSX.Element> {
  // -------------------------
  // Parse and initialize filters from URL query parameters
  // -------------------------
  // Get propertyId from query string if present, else blank
  const propertyId: string = typeof searchParams?.propertyId === 'string' ? searchParams.propertyId : '';
  // Get unitId from query string if present, else blank
  const unitId: string = typeof searchParams?.unitId === 'string' ? searchParams.unitId : '';
  // Ticket status filter (comma separated values), default blank
  const status: string = typeof searchParams?.status === 'string' ? searchParams.status : '';
  // Ticket critical level filter (comma separated values), default blank
  const criticalLevel: string = typeof searchParams?.criticalLevel === 'string' ? searchParams.criticalLevel : '';
  // Date range filter for tickets; default is 'all'
  const dateRange: DateRange = (typeof searchParams?.dateRange === 'string' ? searchParams.dateRange : 'all') as DateRange;
  // Sort by field for tickets; default is 'updatedAt'
  const sortBy: TicketSortBy = (typeof searchParams?.sortBy === 'string' ? searchParams.sortBy : 'updatedAt') as TicketSortBy;
  // Sort order (asc/desc); default = 'desc'
  const sortOrder: SortOrder = (typeof searchParams?.sortOrder === 'string' ? searchParams.sortOrder : 'desc') as SortOrder;
  // Query string search field; default blank
  const search: string = typeof searchParams?.search === 'string' ? searchParams.search : '';
  
  // -------------------------
  // Pagination: determine current page and items per page
  // -------------------------
  // Parse page from URL query, default to 1.
  // If invalid or NaN, fallback to 1.
  const page: number = Number(searchParams?.page ?? '1') || 1;
  
  // Number of tickets displayed per page
  const limit: number = 20;

  // -------------------------
  // Build complete filters object to fetch ticket data
  // -------------------------
  // Omit default values to avoid unnecessary filtering on backend
  const filters: TicketFilters = {
    propertyId: propertyId || undefined,
    unitId: unitId || undefined,
    status: status || undefined,
    criticalLevel: criticalLevel || undefined,
    dateRange: dateRange, // Always include date range; handler deals with 'all'
    sortBy: sortBy !== 'updatedAt' ? sortBy : undefined, // Only pass non-default value
    sortOrder: sortOrder !== 'desc' ? sortOrder : undefined, // Only pass non-default value
    search: search || undefined,
  };

  // -------------------------
  // Fetch current tickets data set and associated statistics and pagination info
  // Fetches directly from database (server-side)
  // -------------------------
  const {
    tickets,
    stats,
    pagination
  }: TicketsPageResult = await getTicketsPage(filters, page, limit);

  // -------------------------
  // Construct the link for the "Create Ticket" button.
  // Adds the current unitId or propertyId filter as query param if present, to prefill create form.
  // -------------------------
  const createTicketHref = unitId 
    ? `/tickets/new?unitId=${unitId}` 
    : propertyId 
      ? `/tickets/new?propertyId=${propertyId}` 
      : '/tickets/new';

  // -------------------------
  // Render tickets page layout: navigation, filters, stats, ticket list, pagination, etc.
  // -------------------------
  return (
    <div className="min-h-screen bg-gray-50">
      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Page heading row with title and create-ticket button */}
        <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Maintenance Tickets</h1>
          {/* Button for creating a new maintenance ticket */}
          <Link
            href={createTicketHref}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm sm:text-base text-center sm:text-left whitespace-nowrap"
          >
            + Create Ticket
          </Link>
        </div>

        {/* Tickets filtering controls (tenant, property, status, etc.). Client-rendered for instant interactivity. */}
        <TicketsFiltersClient initialFilters={filters} />

        {/* Statistics summary cards (e.g., unresolved high priority) */}
        <TicketStatsCards stats={stats} />

        {/* List of tickets for the current filter and page */}
        <TicketsList tickets={tickets} />

        {/* Pagination controls (show only if results are multiple pages) */}
        {pagination.totalPages > 1 && (
          <PaginationWrapper pagination={pagination} basePath="/tickets" preserveParams />
        )}
      </main>
    </div>
  );
}
