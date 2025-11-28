import { PortfolioStats } from '@/components/properties/PortfolioStats';
import { PropertiesGrid } from '@/components/properties/PropertiesGrid';
import { PaginationWrapper } from '@/components/PaginationWrapper';
import { getPropertiesPage } from '@/lib/data/properties';

import type { Property, PortfolioStats as PortfolioStatsType, PaginationInfo } from '@/types/properties';

/**
 * Props for the main Home page component.
 * searchParams reflects the parsed query string, e.g., for pagination.
 */
interface HomeProps {
  searchParams?: { page?: string }; // Current page from search params (optional)
}

/**
 * Shape for the return value of getPropertiesPage.
 */
interface PropertiesPageResult {
  properties: Property[];
  stats: PortfolioStatsType;
  pagination: PaginationInfo;
}

/**
 * Home page (dashboard) server component.
 * - Fetches data directly from the database (no API roundtrip).
 * - Renders properties grid, statistics, and pagination.
 */
export default async function Home({ searchParams }: HomeProps): Promise<JSX.Element> {
  // Parse page from URL query, default to 1. Handles NaN or invalid input gracefully.
  const page: number = Number(searchParams?.page ?? '1') || 1;

  // Number of properties to display per page.
  const limit: number = 12;

  // Fetch data for the current page directly from database (server-side)
  const {
    properties,
    stats,
    pagination
  }: PropertiesPageResult = await getPropertiesPage(page, limit);

  return (
    <div className="min-h-screen bg-gray-50">
      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page heading */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Casae Property Management
          </h1>
          <p className="mt-2 text-gray-600">
            Unit Operations Dashboard
          </p>
        </div>

        {/* Portfolio statistics summary for all properties */}
        <PortfolioStats stats={stats} />

        {/* Grid displaying the current page's properties */}
        <PropertiesGrid properties={properties} />

        {/* Pagination controls (if there is more than one page of results) */}
        {pagination.totalPages > 1 && (
          <PaginationWrapper pagination={pagination} basePath="/" />
        )}
      </main>
    </div>
  );
}
