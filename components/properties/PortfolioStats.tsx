import type { PortfolioStats as PortfolioStatsType } from '@/types/properties';
import React from 'react';

/**
 * Props type for the PortfolioStats component.
 * @property stats - The overall statistics for the portfolio, including counts of properties, units, tenants, tickets, and unresolved tickets by level.
 */
interface PortfolioStatsProps {
  stats: PortfolioStatsType;
}

/**
 * Displays portfolio-level statistics cards in a responsive grid layout.
 * This is a pure presentational server component for summarizing property portfolio stats.
 *
 * @param {PortfolioStatsProps} props - The props for the component.
 * @returns {JSX.Element} The portfolio statistics cards component.
 */
export function PortfolioStats({ stats }: PortfolioStatsProps): JSX.Element {
  // Destructure stats with explicit types for clarity
  const {
    totalProperties,
    totalUnits,
    totalTenants,
    totalTickets,
    highUnresolved,
    mediumUnresolved,
    lowUnresolved,
    totalUnresolved,
  }: {
    totalProperties: number;
    totalUnits: number;
    totalTenants: number;
    totalTickets: number;
    highUnresolved: number;
    mediumUnresolved: number;
    lowUnresolved: number;
    totalUnresolved: number;
  } = stats;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
      {/* Total Properties Card */}
      <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Total Properties</p>
            <p className="text-3xl font-bold text-gray-900 mt-1" data-testid="total-properties">{totalProperties}</p>
          </div>
          <div className="bg-blue-100 rounded-full p-3">
            {/* Home Icon */}
            <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
          </div>
        </div>
      </div>

      {/* Total Units Card */}
      <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Total Units</p>
            <p className="text-3xl font-bold text-gray-900 mt-1" data-testid="total-units">{totalUnits}</p>
          </div>
          <div className="bg-green-100 rounded-full p-3">
            {/* Building Icon */}
            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
        </div>
      </div>

      {/* Total Tenants Card */}
      <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-indigo-500">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Total Tenants</p>
            <p className="text-3xl font-bold text-gray-900 mt-1" data-testid="total-tenants">{totalTenants}</p>
          </div>
          <div className="bg-indigo-100 rounded-full p-3">
            {/* Users Icon */}
            <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
        </div>
      </div>

      {/* Unresolved Tickets Card */}
      <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-orange-500">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-600">Unresolved Tickets</p>
            <p className="text-3xl font-bold text-gray-900 mt-1" data-testid="total-unresolved">{totalUnresolved}</p>
            {/* Unresolved tickets breakdown, color-coded for critical level */}
            <p className="text-xs text-gray-500 mt-2">
              {highUnresolved > 0 && (
                <span className="text-red-600 font-semibold" title="Critical: High">
                  {highUnresolved} high
                </span>
              )}
              {highUnresolved > 0 && (mediumUnresolved > 0 || lowUnresolved > 0) && <span> • </span>}
              {mediumUnresolved > 0 && (
                <span className="text-orange-600 font-semibold" title="Critical: Medium">
                  {mediumUnresolved} medium
                </span>
              )}
              {(highUnresolved > 0 || mediumUnresolved > 0) && lowUnresolved > 0 && <span> • </span>}
              {lowUnresolved > 0 && (
                <span className="text-yellow-600 font-semibold" title="Critical: Low">
                  {lowUnresolved} low
                </span>
              )}
              {totalUnresolved === 0 && <span>No unresolved tickets</span>}
            </p>
          </div>
          <div className="bg-orange-100 rounded-full p-3">
            {/* Warning/Alert Icon */}
            <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
        </div>
      </div>

      {/* Total Tickets Card */}
      <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Total Tickets</p>
            <p className="text-3xl font-bold text-gray-900 mt-1" data-testid="total-tickets">{totalTickets}</p>
          </div>
          <div className="bg-purple-100 rounded-full p-3">
            {/* Clipboard/Document Icon */}
            <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
