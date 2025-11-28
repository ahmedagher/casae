import { prisma } from '@/lib/db';
import type { PropertiesPageResult, Property as PropertyType, PropertyUnit as PropertyUnitType, TicketStats, TenantUnit } from '@/types/properties';

/**
 * Type for the row returned by the raw SQL query for property activity.
 */
type PropertyActivityRow = {
  id: string;
  lastActivity: Date;
};

/**
 * Minimal representation of a ticket object used for stats calculation.
 */
type Ticket = {
  status: string;
  criticalLevel: string | null;
};

/**
 * Minimal representation of a unit as returned from Prisma.
 */
interface UnitWithTicketsTenants {
  id: string;
  unitNumber: string;
  tickets: Ticket[];
  tenantUnits: TenantUnit[];
}

/**
 * Minimal representation of a property as returned from Prisma.
 */
interface PropertyWithUnits {
  id: string;
  name: string;
  address: string;
  updatedAt: Date;
  units: UnitWithTicketsTenants[];
}

/**
 * Server-side data fetching function for the properties page.
 * 
 * Fetches properties, their related units, tenant and ticket stats.
 * Orders properties by most recent ticket or own activity.
 * 
 * @param page - Page number (1-indexed) to fetch (default: 1)
 * @param limit - Number of properties per page (default: 12)
 * @returns PropertiesPageResult containing properties, stats, and pagination info
 */
export async function getPropertiesPage(
  page: number = 1,
  limit: number = 12
): Promise<PropertiesPageResult> {
  const skip: number = (page - 1) * limit;

  // Get total count for pagination
  const totalCount: number = await prisma.property.count();

  // Fetch unit & tenant counts in parallel for portfolio stats
  const [totalUnits, totalTenants]: [number, number] = await Promise.all([
    prisma.unit.count(),
    prisma.tenant.count(),
  ]);

  // Optimized: Use single groupBy query instead of multiple findMany/count queries
  // This reduces DB load from 3-4 queries to 1 efficient aggregation query
  const ticketsGrouped = await prisma.ticket.groupBy({
    by: ['status', 'criticalLevel'],
    _count: {
      _all: true,
    },
  });

  // Derive portfolio ticket stats from grouped results
  const resolvedTickets: number =
    ticketsGrouped.find((t) => t.status === 'resolved')?._count._all ?? 0;

  const highUnresolved: number =
    ticketsGrouped.find(
      (t) => t.status !== 'resolved' && t.criticalLevel === 'high'
    )?._count._all ?? 0;

  const mediumUnresolved: number =
    ticketsGrouped.find(
      (t) => t.status !== 'resolved' && t.criticalLevel === 'medium'
    )?._count._all ?? 0;

  const lowUnresolved: number =
    ticketsGrouped.find(
      (t) => t.status !== 'resolved' && t.criticalLevel === 'low'
    )?._count._all ?? 0;

  const totalUnresolved: number = highUnresolved + mediumUnresolved + lowUnresolved;

  const totalTickets: number = ticketsGrouped.reduce(
    (sum, g) => sum + g._count._all,
    0
  );

  // Get property rows sorted by most recent ticket activity or own updatedAt
  const propertyActivityRows: PropertyActivityRow[] = await prisma.$queryRaw<PropertyActivityRow[]>`
    SELECT p.id,
           COALESCE(MAX(t."updatedAt"), p."updatedAt") AS "lastActivity"
    FROM "Property" p
    LEFT JOIN "Unit" u ON u."propertyId" = p.id
    LEFT JOIN "Ticket" t ON t."unitId" = u.id
    GROUP BY p.id
    ORDER BY "lastActivity" DESC
    OFFSET ${skip}
    LIMIT ${limit}
  `;

  // Extract propertyId and a map for each's last activity
  const propertyIds: string[] = propertyActivityRows.map((row) => row.id);
  const lastActivityMap: Map<string, Date> = new Map(
    propertyActivityRows.map((row) => [row.id, row.lastActivity])
  );

  // Fetch the properties, their units, tickets and tenant units
  const properties: PropertyWithUnits[] = propertyIds.length
    ? await prisma.property.findMany({
        where: {
          id: {
            in: propertyIds,
          },
        },
        include: {
          units: {
            select: {
              id: true,
              unitNumber: true,
              tickets: {
                where: {
                  status: {
                    in: ['open', 'in_progress', 'resolved'],
                  },
                },
                select: {
                  status: true,
                  criticalLevel: true,
                },
              },
              tenantUnits: {
                where: {
                  isActive: true,
                  movedOut: null,
                },
                include: {
                  tenant: {
                    select: {
                      id: true,
                      name: true,
                      email: true,
                    },
                  },
                },
              },
              // door_access_code is excluded for security
            },
          },
        },
      })
    : [];

  // Make sure property order is preserved for the UI grid
  const propertyMap: Map<string, PropertyWithUnits> = new Map(properties.map((property) => [property.id, property]));
  const orderedProperties: PropertyWithUnits[] = propertyIds
    .map((id) => propertyMap.get(id))
    .filter((property): property is PropertyWithUnits => Boolean(property));

  // Attach ticket stats to each property and unit for the frontend models
  const propertiesWithStats: PropertyType[] = orderedProperties.map((property) => {
    // Aggregate tickets for the whole property
    const allPropertyTickets: Ticket[] = property.units.flatMap((unit) => unit.tickets);
    const unresolvedPropertyTickets: Ticket[] = allPropertyTickets.filter(
      (t) => t.status === 'open' || t.status === 'in_progress'
    );
    /** Stats for all unresolved or resolved tickets for the property */
    const propertyStats: TicketStats = {
      high: unresolvedPropertyTickets.filter((t) => t.criticalLevel === 'high').length,
      medium: unresolvedPropertyTickets.filter((t) => t.criticalLevel === 'medium').length,
      low: unresolvedPropertyTickets.filter((t) => t.criticalLevel === 'low').length,
      resolved: allPropertyTickets.filter((t) => t.status === 'resolved').length,
      total: allPropertyTickets.length,
    };

    /** Array of units with individual ticket stats, used for nested display */
    const unitsWithStats: PropertyUnitType[] = property.units.map((unit): PropertyUnitType => {
      const unresolvedUnitTickets: Ticket[] = unit.tickets.filter(
        (t) => t.status === 'open' || t.status === 'in_progress'
      );
      /** Stats for unresolved/resolved tickets for this unit */
      const unitStats: TicketStats = {
        high: unresolvedUnitTickets.filter((t) => t.criticalLevel === 'high').length,
        medium: unresolvedUnitTickets.filter((t) => t.criticalLevel === 'medium').length,
        low: unresolvedUnitTickets.filter((t) => t.criticalLevel === 'low').length,
        resolved: unit.tickets.filter((t) => t.status === 'resolved').length,
        total: unit.tickets.length,
      };

      return {
        id: unit.id,
        unitNumber: unit.unitNumber,
        ticketStats: unitStats,
        tenantUnits: unit.tenantUnits || [],
      };
    });

    return {
      id: property.id,
      name: property.name,
      address: property.address,
      ticketStats: propertyStats,
      units: unitsWithStats,
      lastTicketActivity: (
        lastActivityMap.get(property.id) || property.updatedAt
      ).toISOString(),
    };
  });

  // Return the final assembled data for the dashboard and server components
  return {
    properties: propertiesWithStats,
    stats: {
      totalProperties: totalCount,
      totalUnits,
      totalTenants,
      totalTickets,
      highUnresolved,
      mediumUnresolved,
      lowUnresolved,
      totalUnresolved,
      resolvedTickets,
    },
    pagination: {
      page,
      limit,
      total: totalCount,
      totalPages: Math.ceil(totalCount / limit),
      hasNext: page * limit < totalCount,
      hasPrev: page > 1,
    },
  };
}

