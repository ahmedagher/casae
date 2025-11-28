import Link from 'next/link';
import type { Property, PropertyUnit, TenantUnit, TicketStats } from '@/types/properties';

/**
 * Props for the PropertyCard component.
 * @property property - Property data including statistics, address, and units.
 */
interface PropertyCardProps {
  property: Property;
}

/**
 * Unit object (with stats) passed to the units list.
 * Augment if needed for local inline typing.
 */
type UnitWithStats = PropertyUnit & {
  ticketStats: TicketStats;
  tenantUnits: TenantUnit[];
};

/**
 * Renders a single property card with:
 *  - property name/address,
 *  - unique tenant count,
 *  - unresolved ticket stats,
 *  - per-unit links/indicators.
 *
 * Expects `property` to provide percent stats as required.
 */
export function PropertyCard({ property }: PropertyCardProps): JSX.Element {
  // ----------- Calculate unique active tenants count -----------
  // Walk all units' active tenantUnits, pushing tenant IDs in set for uniqueness.
  const uniqueTenantIds: Set<string> = new Set<string>();
  property.units.forEach((unit: PropertyUnit & { tenantUnits?: TenantUnit[] }) => {
    unit.tenantUnits?.forEach((tu: TenantUnit) => {
      if (tu.tenant && tu.tenant.id) uniqueTenantIds.add(tu.tenant.id);
    });
  });
  const uniqueTenantCount: number = uniqueTenantIds.size;

  // ----------- Unresolved portfolio ticket stats (sum all critical levels) -----------
  const totalUnresolved: number =
    (property.ticketStats?.high ?? 0) +
    (property.ticketStats?.medium ?? 0) +
    (property.ticketStats?.low ?? 0);

  // ----------- Parse property address to extract main part and country -----------
  const addressParts: string[] = property.address.split(',');
  const mainAddress: string = addressParts.slice(0, -1).join(',').trim();
  const country: string = addressParts[addressParts.length - 1]?.trim() || '';

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md hover:border-gray-300 transition-all duration-200 overflow-hidden">
      {/* Header Section: property name/address and tenant count */}
      <Link
        href={`/tickets?propertyId=${property.id}`}
        className="bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4 border-b border-gray-200 cursor-pointer hover:from-blue-100 hover:to-indigo-100 transition-colors block"
      >
        <div className="flex items-start justify-between">
          {/* Name and address */}
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-gray-900 truncate" title={property.name}>
              {property.name}
            </h2>
            <div className="text-sm text-gray-600 mt-1">
              <span className="truncate block" title={property.address}>
                {mainAddress}
              </span>
              {country && <span className="block">{country}</span>}
            </div>
          </div>
          {/* Tenant count (unique active tenants) */}
          <div className="ml-4 flex-shrink-0">
            <div className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 shadow-sm border border-gray-200">
              {/* Users icon */}
              <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <div className="text-right">
                <p className="text-lg font-bold text-gray-900 leading-tight">{uniqueTenantCount}</p>
              </div>
            </div>
          </div>
        </div>
      </Link>

      {/* Card content section */}
      <div className="p-6">
        {/* Unresolved ticket statistics for the property as colored pills */}
        {totalUnresolved > 0 && (
          <div className="mb-5 pb-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {/* Clipboard icon */}
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                  Unresolved
                </span>
              </div>
              <div className="flex items-center gap-2">
                {/* High severity unresolved tickets */}
                {property.ticketStats.high > 0 && (
                  <div
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-red-50 rounded-full border border-red-200"
                    title="Critical: High"
                  >
                    <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                    <span className="text-xs font-semibold text-red-700">{property.ticketStats.high}</span>
                  </div>
                )}
                {/* Medium severity unresolved tickets */}
                {property.ticketStats.medium > 0 && (
                  <div
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-orange-50 rounded-full border border-orange-200"
                    title="Critical: Medium"
                  >
                    <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                    <span className="text-xs font-semibold text-orange-700">{property.ticketStats.medium}</span>
                  </div>
                )}
                {/* Low severity unresolved tickets */}
                {property.ticketStats.low > 0 && (
                  <div
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-yellow-50 rounded-full border border-yellow-200"
                    title="Critical: Low"
                  >
                    <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                    <span className="text-xs font-semibold text-yellow-700">{property.ticketStats.low}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Units section: list all units with unresolved ticket coloring */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {/* Building icon */}
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              <h3 className="text-sm font-semibold text-gray-700">Units</h3>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                {property.units.length}
              </span>
            </div>
          </div>
          <div className="space-y-1.5">
            {property.units.map((unit: UnitWithStats) => {
              // --------- Determine visual class for the unit's unresolved tickets ---------
              const hasHighTickets: boolean = (unit.ticketStats?.high ?? 0) > 0;
              const hasMediumTickets: boolean = (unit.ticketStats?.medium ?? 0) > 0;
              const hasLowTickets: boolean = (unit.ticketStats?.low ?? 0) > 0;

              let squareBgClass: string = 'bg-blue-50';
              let squareTextClass: string = 'text-blue-700';
              let squareHoverClass: string = 'group-hover:bg-blue-100';
              let squareTitle: string = 'No unresolved tickets';

              // Choose color/label by unresolved ticket priority (high > medium > low)
              if (hasHighTickets) {
                squareBgClass = 'bg-red-50';
                squareTextClass = 'text-red-700';
                squareHoverClass = 'group-hover:bg-red-100';
                squareTitle = 'Critical: High';
              } else if (hasMediumTickets) {
                squareBgClass = 'bg-orange-50';
                squareTextClass = 'text-orange-700';
                squareHoverClass = 'group-hover:bg-orange-100';
                squareTitle = 'Critical: Medium';
              } else if (hasLowTickets) {
                squareBgClass = 'bg-yellow-50';
                squareTextClass = 'text-yellow-700';
                squareHoverClass = 'group-hover:bg-yellow-100';
                squareTitle = 'Critical: Low';
              }

              // --------- Render a per-unit ticket square with tenant/unit info ---------
              return (
                <Link
                  key={unit.id}
                  href={`/tickets?unitId=${unit.id}`}
                  className="group flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-200"
                >
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    {/* Unit number colored box */}
                    <div
                      className={`flex-shrink-0 w-8 h-8 ${squareBgClass} rounded-md flex items-center justify-center ${squareHoverClass} transition-colors`}
                      title={squareTitle}
                    >
                      <span className={`text-xs font-semibold ${squareTextClass}`}>
                        {unit.unitNumber}
                      </span>
                    </div>
                    {/* Unit label and tenants summary */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-900">
                          Unit {unit.unitNumber}
                        </span>
                        {unit.tenantUnits && unit.tenantUnits.length > 0 && (
                          <span className="text-xs text-gray-500">
                            • {unit.tenantUnits.length} tenant{unit.tenantUnits.length !== 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
